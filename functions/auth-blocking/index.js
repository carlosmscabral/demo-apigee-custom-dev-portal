const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { PubSub } = require('@google-cloud/pubsub');

admin.initializeApp();
const pubsub = new PubSub();

const TOPIC_NAME = 'user-events';

/**
 * Blocking Function: beforeCreate
 * Triggered before a new user is saved to the database.
 */
exports.beforeCreate = functions.auth.user().beforeCreate(async (user, context) => {
  console.log(`[beforeCreate] Processing user: ${user.email}`);

  // 1. Set initial status to 'pending'
  const customClaims = {
    status: 'pending',
    role: 'developer', // Default role
    organization: '',   // To be filled later
    apigee_developer_id: null
  };

  // 2. Publish event to Pub/Sub for orchestration
  try {
    const messageBuffer = Buffer.from(JSON.stringify({
      eventType: 'USER_SIGNUP',
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || '',
      },
      timestamp: new Date().toISOString()
    }));

    await pubsub.topic(TOPIC_NAME).publishMessage({ data: messageBuffer });
    console.log(`[beforeCreate] Published USER_SIGNUP event for ${user.email}`);
  } catch (error) {
    console.error('[beforeCreate] Failed to publish Pub/Sub message:', error);
    // We don't block creation on Pub/Sub failure, but we log it strictly.
    // In a strict mode, we might want to throw HttpsError to prevent creation.
  }

  return {
    customClaims: customClaims,
    // We can also enforce email verification here if needed
    // emailVerified: false 
  };
});

/**
 * Blocking Function: beforeSignIn
 * Triggered before a user signs in.
 */
exports.beforeSignIn = functions.auth.user().beforeSignIn((user, context) => {
  console.log(`[beforeSignIn] Checking access for: ${user.email}`);

  const status = user.customClaims && user.customClaims.status;

  if (status === 'pending') {
    console.warn(`[beforeSignIn] Blocked pending user: ${user.email}`);
    throw new functions.auth.HttpsError(
      'permission-denied',
      'Your account is currently pending approval. You will receive an email once approved.'
    );
  }

  if (status === 'revoked') {
    console.warn(`[beforeSignIn] Blocked revoked user: ${user.email}`);
    throw new functions.auth.HttpsError(
      'permission-denied',
      'Your account has been revoked.'
    );
  }

  console.log(`[beforeSignIn] Access granted for: ${user.email} (Status: ${status})`);
  return {};
});

/**
 * Callable Function: registerUser
 * Creates a user with custom claims (Organization, Name) and publishes a rich event.
 */
exports.registerUser = functions.https.onCall(async (data, context) => {
  const { email, password, displayName, organization } = data;

  if (!email || !password || !displayName) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing required fields: email, password, displayName');
  }

  try {
    // 1. Create User via Admin SDK
    // Note: This will trigger beforeCreate, which sets initial status='pending'
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName,
    });

    console.log(`[registerUser] User created: ${userRecord.uid}`);

    // 2. Set Custom Claims (including Organization)
    // We merge with existing claims just in case, but usually it's fresh.
    const customClaims = {
      status: 'pending',
      role: 'developer',
      organization: organization || '',
      apigee_developer_id: null
    };

    await admin.auth().setCustomUserClaims(userRecord.uid, customClaims);
    console.log(`[registerUser] Custom claims set for ${userRecord.email}`);

    // 3. Publish RICH Event to Pub/Sub
    const messageBuffer = Buffer.from(JSON.stringify({
      eventType: 'USER_SIGNUP',
      source: 'registerUser', // Flag to indicate rich event
      user: {
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName,
        organization: organization || ''
      },
      timestamp: new Date().toISOString()
    }));

    await pubsub.topic(TOPIC_NAME).publishMessage({ data: messageBuffer });
    console.log(`[registerUser] Published RICH USER_SIGNUP event for ${userRecord.email}`);

    return { success: true, uid: userRecord.uid };

  } catch (error) {
    console.error('[registerUser] Error:', error);
    // Map Firebase Auth errors to HttpsError if possible
    if (error.code === 'auth/email-already-exists') {
      throw new functions.https.HttpsError('already-exists', 'The email address is already in use.');
    }
    throw new functions.https.HttpsError('internal', 'Failed to create user.');
  }
});

