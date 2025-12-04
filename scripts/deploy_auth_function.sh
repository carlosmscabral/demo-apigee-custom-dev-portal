#!/bin/bash
set -e

# Configuration
PROJECT_ID=${GOOGLE_CLOUD_PROJECT:-"cabral-apigee"}
REGION=${REGION:-"us-central1"}
TOPIC_NAME="user-events"

echo "🚀 Deploying Auth Blocking Functions..."
echo "Project: $PROJECT_ID"
echo "Region: $REGION"

echo "Enable APIs..."
gcloud services enable \
  cloudfunctions.googleapis.com \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  eventarc.googleapis.com \
  --project "$PROJECT_ID"

# 1. Create Pub/Sub Topic if not exists
echo "Ensuring Pub/Sub topic '$TOPIC_NAME' exists..."
if ! gcloud pubsub topics describe "$TOPIC_NAME" --project "$PROJECT_ID" > /dev/null 2>&1; then
  gcloud pubsub topics create "$TOPIC_NAME" --project "$PROJECT_ID"
  echo "✅ Topic created."
else
  echo "✅ Topic already exists."
fi

# 2. Deploy Functions
# We use gcloud functions deploy (2nd gen)
# Note: Blocking functions must be deployed to the same region as GCIP (usually global or specific, but functions are regional).
# For blocking functions, we often use --trigger-http but configured via GCIP.
# Actually, for Firebase Auth Blocking, it's best to use the Firebase CLI, but we can use gcloud.
# However, gcloud doesn't natively support "auth blocking" triggers easily without Eventarc or manual config.
# The standard way for "Blocking Functions" is to deploy as HTTP functions and then register them in GCIP settings.

echo "Deploying 'beforeCreate' (1st Gen)..."
# Delete existing function to ensure we switch from Gen 2 to Gen 1
gcloud functions delete beforeCreate --region="$REGION" --project="$PROJECT_ID" --quiet || true

gcloud functions deploy beforeCreate \
    --no-gen2 \
    --runtime=nodejs20 \
    --region="$REGION" \
    --source=functions/auth-blocking \
    --entry-point=beforeCreate \
    --trigger-http \
    --allow-unauthenticated \
    --ingress-settings=all \
    --project="$PROJECT_ID" \
    --quiet

echo "Deploying 'beforeSignIn' (1st Gen)..."
# Delete existing function to ensure we switch from Gen 2 to Gen 1
gcloud functions delete beforeSignIn --region="$REGION" --project="$PROJECT_ID" --quiet || true

gcloud functions deploy beforeSignIn \
    --no-gen2 \
    --runtime=nodejs20 \
    --region="$REGION" \
    --source=functions/auth-blocking \
    --entry-point=beforeSignIn \
    --trigger-http \
    --allow-unauthenticated \
    --ingress-settings=all \
    --project="$PROJECT_ID" \
    --quiet

echo "Deploying 'registerUser' (1st Gen Callable)..."
# Delete existing function to ensure we switch from Gen 2 to Gen 1 (if needed)
gcloud functions delete registerUser --region="$REGION" --project="$PROJECT_ID" --quiet || true

gcloud functions deploy registerUser \
    --no-gen2 \
    --runtime=nodejs20 \
    --region="$REGION" \
    --source=functions/auth-blocking \
    --entry-point=registerUser \
    --trigger-http \
    --allow-unauthenticated \
    --ingress-settings=all \
    --project="$PROJECT_ID" \
    --quiet

echo "✅ Functions deployed."

# 2.1 Grant Pub/Sub Publisher Role to Function Service Account
echo "Granting Pub/Sub Publisher role to Function Service Account..."
# Get the service account email (default App Engine SA)
SERVICE_ACCOUNT=$(gcloud functions describe beforeCreate --region="$REGION" --project="$PROJECT_ID" --format="value(serviceAccountEmail)")

  echo "Service Account: $SERVICE_ACCOUNT"
  
  # Grant Pub/Sub Publisher
  gcloud pubsub topics add-iam-policy-binding "$TOPIC_NAME" \
    --member="serviceAccount:$SERVICE_ACCOUNT" \
    --role="roles/pubsub.publisher" \
    --project="$PROJECT_ID" \
    --quiet
    
  # Grant Firebase Auth Admin (needed for registerUser to create users)
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:$SERVICE_ACCOUNT" \
    --role="roles/firebaseauth.admin" \
    --condition=None \
    --quiet

  echo "✅ IAM permissions granted."
else
  echo "⚠️ Could not determine Service Account. Please grant roles/pubsub.publisher and roles/firebaseauth.admin manually."
fi

# 3. Configure Identity Platform
echo "Running Identity Platform Configuration..."
./scripts/configure_identity_platform.sh
