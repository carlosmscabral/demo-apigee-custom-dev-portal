#!/bin/bash
set -e

# Configuration
PROJECT_ID=${GOOGLE_CLOUD_PROJECT:-"cabral-apigee"}
REGION=${REGION:-"us-central1"}
SERVICE_NAME="portal-frontend"
BACKEND_URL=${VITE_API_URL:-"https://portal-backend-65w5mflg4a-uc.a.run.app"}

echo "🚀 Deploying Frontend to Cloud Run..."
echo "Project: $PROJECT_ID"
echo "Region: $REGION"
echo "Backend URL: $BACKEND_URL"

# Create a temporary .env.production for the build
echo "VITE_API_URL=$BACKEND_URL" > frontend/.env.production

# Build and Deploy
gcloud run deploy "$SERVICE_NAME" \
    --source frontend \
    --project "$PROJECT_ID" \
    --region "$REGION" \
    --allow-unauthenticated \
    --quiet

# Cleanup
rm frontend/.env.production

echo "✅ Frontend deployed successfully!"
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" --project "$PROJECT_ID" --region "$REGION" --format 'value(status.url)')
echo "Frontend URL: $SERVICE_URL"
