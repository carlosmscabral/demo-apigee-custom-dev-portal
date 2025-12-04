# Data Model & Infrastructure Plan

## 1. Data Model (Firestore)

We will use Firestore in Native mode. The data model is designed to support the Portal's specific needs while linking to Apigee entities.

### Collections

#### `users`
Portal users. Linked to Firebase Auth (via UID) and Apigee Developers (via email/ID).
```json
{
  "uid": "string (Firebase UID)",
  "email": "string",
  "display_name": "string",
  "photo_url": "string",
  "role": "string (developer | admin)",
  "apigee_developer_id": "string",
  "organization": "string",
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

#### `apps`
Developer Apps. Mirrors Apigee Apps but adds portal-specific metadata (like approval status for workflows).
```json
{
  "id": "string (UUID or Apigee App ID)",
  "name": "string",
  "display_name": "string",
  "description": "string",
  "owner_id": "string (ref to users)",
  "apigee_app_id": "string",
  "status": "string (draft | pending_approval | active | revoked)",
  "api_products": ["string"],
  "callback_urls": ["string"],
  "credentials": {
    "consumer_key": "string",
    "consumer_secret": "string (optional/masked)",
    "issued_at": "timestamp",
    "expires_at": "timestamp"
  },
  "mtls_info": {
    "cert_serial": "string",
    "issuer": "string",
    "valid_until": "timestamp"
  },
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

#### `products` (Cache)
Cached API Products from Apigee for faster display and rich content (images).
```json
{
  "id": "string (Apigee Product Name)",
  "display_name": "string",
  "description": "string",
  "icon_url": "string (GCS URL)",
  "environments": ["string"],
  "access": "string (public | private | internal)",
  "proxies": ["string"],
  "last_synced_at": "timestamp"
}
```

#### `audit_logs`
For compliance and tracking.
```json
{
  "id": "string (UUID)",
  "actor_id": "string",
  "action": "string (APP_CREATE | KEY_ROTATE | etc)",
  "target_resource": "string",
  "details": "map",
  "timestamp": "timestamp",
  "ip_address": "string"
}
```

## 2. Infrastructure Configuration

### Environment Variables (`.env`)
We will use `pydantic-settings` to manage configuration.

**Backend (`backend/.env`)**:
```bash
# GCP Project
GOOGLE_CLOUD_PROJECT=cabral-bank-dev
GOOGLE_APPLICATION_CREDENTIALS=... (optional if using default)

# Firestore
FIRESTORE_DATABASE=(default)

# Apigee
APIGEE_ORG=cabral-bank-dev
APIGEE_ENV=eval

# Integration
PUB_SUB_TOPIC_APP_EVENTS=portal-app-events

# Security
SECRET_KEY=...
ALLOWED_ORIGINS=["http://localhost:5173"]
```

### Infrastructure Script (`scripts/setup_infra.sh`)
A Bash script to:
1. Enable required APIs (firestore, run, artifactregistry, apigee, secretmanager).
2. Create Firestore Database (if not exists).
3. Create GCS Bucket for assets.
4. Create Pub/Sub topics.
5. Create Service Accounts (if needed, though we try to use default compute SA for Cloud Run).

## 3. Implementation Steps
1. Create `backend/app/config.py` using Pydantic Settings.
2. Create `backend/app/models/` with Pydantic models for the collections above.
3. Create `scripts/setup_infra.sh`.
4. Update `backend/app/main.py` to initialize Firestore.
