#!/bin/bash
set -e

# Configuration
PROJECT_ID=${GOOGLE_CLOUD_PROJECT:-"cabral-bank-dev"}
REGION=${REGION:-"us-central1"}
FIRESTORE_REGION=${FIRESTORE_REGION:-"us-central1"}

echo "🚀 Setting up infrastructure for project: $PROJECT_ID"

# 1. Enable APIs
echo "Enable APIs..."
gcloud services enable \
    firestore.googleapis.com \
    run.googleapis.com \
    artifactregistry.googleapis.com \
    apigee.googleapis.com \
    cloudbuild.googleapis.com \
    secretmanager.googleapis.com \
    pubsub.googleapis.com \
    --project "$PROJECT_ID"

# 2. Create Firestore (Native Mode)
# Check if database exists
if ! gcloud firestore databases describe --project "$PROJECT_ID" --database="(default)" &>/dev/null; then
    echo "Creating Firestore database..."
    gcloud firestore databases create \
        --project "$PROJECT_ID" \
        --location "$FIRESTORE_REGION" \
        --type "firestore-native"
else
    echo "Firestore database already exists."
fi

# 3. Create GCS Bucket for Media
BUCKET_NAME="${PROJECT_ID}-portal-assets"
if ! gcloud storage buckets describe "gs://${BUCKET_NAME}" --project "$PROJECT_ID" &>/dev/null; then
    echo "Creating GCS bucket: gs://${BUCKET_NAME}"
    gcloud storage buckets create "gs://${BUCKET_NAME}" \
        --project "$PROJECT_ID" \
        --location "$REGION" \
        --uniform-bucket-level-access
else
    echo "GCS bucket already exists."
fi

# 4. Create Pub/Sub Topic for App Events
TOPIC_NAME="portal-app-events"
if ! gcloud pubsub topics describe "$TOPIC_NAME" --project "$PROJECT_ID" &>/dev/null; then
    echo "Creating Pub/Sub topic: $TOPIC_NAME"
    gcloud pubsub topics create "$TOPIC_NAME" --project "$PROJECT_ID"
else
    echo "Pub/Sub topic already exists."
fi

echo "✅ Infrastructure setup complete!"
echo "Make sure to update your .env files with:"
echo "GOOGLE_CLOUD_PROJECT=$PROJECT_ID"
echo "GCS_BUCKET_NAME=$BUCKET_NAME"
