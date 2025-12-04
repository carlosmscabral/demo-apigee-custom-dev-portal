const admin = require('firebase-admin');

// Initialize Firebase Admin
// Note: This requires GOOGLE_APPLICATION_CREDENTIALS to be set
// or running in an environment with default credentials (like Cloud Shell or local with gcloud auth application-default login)
admin.initializeApp({
  projectId: process.env.GOOGLE_CLOUD_PROJECT || 'cabral-apigee'
});

async function approveUser(emailOrUid) {
  try {
    let userRecord;

    // Determine if input is email or uid
    if (emailOrUid.includes('@')) {
      userRecord = await admin.auth().getUserByEmail(emailOrUid);
    } else {
      userRecord = await admin.auth().getUser(emailOrUid);
    }

    console.log(`Found user: ${userRecord.email} (${userRecord.uid})`);
    console.log(`Current claims:`, userRecord.customClaims);

    // Set custom claims
    const newClaims = {
      ...userRecord.customClaims,
      status: 'active', // <--- THIS IS THE KEY CHANGE
      role: 'developer',
      approvedAt: new Date().toISOString()
    };

    await admin.auth().setCustomUserClaims(userRecord.uid, newClaims);

    console.log(`✅ User ${userRecord.email} approved successfully!`);
    console.log(`New claims:`, newClaims);
    console.log(`\nThe user can now sign in.`);

  } catch (error) {
    console.error('Error approving user:', error);
    process.exit(1);
  }
}

const target = process.argv[2];
if (!target) {
  console.log('Usage: node scripts/approve_user.js <email_or_uid>');
  process.exit(1);
}

approveUser(target);
