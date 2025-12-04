#!/bin/bash
set -e

# Configuration
PROJECT_ID=${GOOGLE_CLOUD_PROJECT:-"cabral-apigee"}
REGION=${REGION:-"us-central1"}
SERVICE_NAME="portal-backend"

echo "🚀 Deploying Backend to Cloud Run..."
echo "Project: $PROJECT_ID"
echo "Region: $REGION"

# Build and Deploy
gcloud run deploy "$SERVICE_NAME" \
    --source backend \
    --project "$PROJECT_ID" \
    --region "$REGION" \
    --allow-unauthenticated \
    --set-env-vars "GOOGLE_CLOUD_PROJECT=$PROJECT_ID,FIRESTORE_DATABASE=(default),ALLOWED_ORIGINS=[\"*\"]" \
    --quiet

echo "✅ Backend deployed successfully!"
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" --project "$PROJECT_ID" --region "$REGION" --format 'value(status.url)')
echo "Service URL: $SERVICE_URL"

echo "⚠️  Update your frontend .env with:"
echo "VITE_API_URL=$SERVICE_URL"
