#!/bin/bash
set -e

PROJECT_ID=${GOOGLE_CLOUD_PROJECT:-"cabral-apigee"}
REGION=${REGION:-"us-central1"}

echo "🔧 Configuring Identity Platform for Project: $PROJECT_ID"

# 1. Get Function URIs
echo "Getting Blocking Function URIs..."
# For Gen 1 functions
BEFORE_CREATE_URI=$(gcloud functions describe beforeCreate --region="$REGION" --project="$PROJECT_ID" --format='value(httpsTrigger.url)')
BEFORE_SIGNIN_URI=$(gcloud functions describe beforeSignIn --region="$REGION" --project="$PROJECT_ID" --format='value(httpsTrigger.url)')

if [ -z "$BEFORE_CREATE_URI" ] || [ -z "$BEFORE_SIGNIN_URI" ]; then
  echo "❌ Error: Could not find deployed functions. Please run deploy_auth_function.sh first."
  exit 1
fi

echo "  - beforeCreate: $BEFORE_CREATE_URI"
echo "  - beforeSignIn: $BEFORE_SIGNIN_URI"

# 2. Enable Email/Password Provider & Link Blocking Functions
echo "Updating Identity Platform Config..."

# We use the Identity Toolkit Admin API
# Docs: https://cloud.google.com/identity-platform/docs/reference/rest/v2/projects.config/update

ACCESS_TOKEN=$(gcloud auth print-access-token)

curl -X PATCH \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -H "X-Goog-User-Project: $PROJECT_ID" \
  "https://identitytoolkit.googleapis.com/admin/v2/projects/$PROJECT_ID/config?updateMask=signIn.email.enabled,blockingFunctions.triggers.beforeCreate.functionUri,blockingFunctions.triggers.beforeSignIn.functionUri" \
  -d "{
    \"signIn\": {
      \"email\": {
        \"enabled\": true
      }
    },
    \"blockingFunctions\": {
      \"triggers\": {
        \"beforeCreate\": {
          \"functionUri\": \"$BEFORE_CREATE_URI\"
        },
        \"beforeSignIn\": {
          \"functionUri\": \"$BEFORE_SIGNIN_URI\"
        }
      }
    }
  }"

echo ""
echo "✅ Identity Platform Configured Successfully!"
echo "  - Email/Password Provider: Enabled"
echo "  - Blocking Functions: Linked"
