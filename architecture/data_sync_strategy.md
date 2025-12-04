# Data Model & Synchronization Strategy

## 1. Core Philosophy
-   **Apigee X** is the **Operational Source of Truth** for:
    -   API Products (Configuration, Quotas, Scopes, Proxies).
    -   Developer Apps (Credentials, Status, Product Association).
    -   Developers (Identity mapping for Apigee runtime).
-   **Identity Platform** is the **Authentication Source of Truth** for:
    -   User Credentials (Email/Password).
    -   User Identity (UID).
-   **Portal (Firestore)** is the **Enrichment & Experience Source of Truth** for:
    -   Catalog Metadata (Markdown docs, Categories, Visibility).
    -   User Profile Data (Bio, Preferences).
    -   App Metadata (Workflow status, UI-specific flags).

    -   App Metadata (Workflow status, UI-specific flags).

## 2. Configuration & Scope
**Assumption**: The Portal serves a **Single Apigee Organization**.

| Config | Source | Usage |
| :--- | :--- | :--- |
| `APIGEE_ORG` | **Environment Variable** (`.env`) | Backend (API Calls), Scripts (Deployment) |
| `APIGEE_ENV` | **Environment Variable** (`.env`) | Backend (Product Filtering) |

*   **Backend**: Loads `APIGEE_ORG` at startup. All calls to Apigee Management API use this value.
*   **App Integration**: Configured via **Integration Variables** (`apigee_org_id`).
*   **Frontend**: Does not need to know the Org ID directly; it interacts via the Backend API.

## 3. Entity Synchronization

### A. Users (Developers)
| Field | Source of Truth | Sync Direction | Trigger |
| :--- | :--- | :--- | :--- |
| `uid`, `email` | Identity Platform | IP -> Apigee | **Event-Driven** (Pub/Sub `USER_SIGNUP`) |
| `firstName`, `lastName` | Identity Platform | IP -> Apigee | **Event-Driven** (Pub/Sub `USER_SIGNUP`) |
| `organization` | Identity Platform (Custom Claim) | IP -> Apigee (Attribute) | **Event-Driven** (Pub/Sub `USER_SIGNUP`) |
| `status` | Identity Platform | IP -> Apigee | **Event-Driven** (Approval Workflow) |
| `client_cert` | CAS (GCP) | CAS -> Portal/Apigee | **Event-Driven** (Approval Workflow) |

**Sync Logic**:
1.  **Signup**: User signs up -> `beforeCreate` (Status: Pending).
2.  **Trigger**: Pub/Sub Event `USER_SIGNUP` -> Application Integration.
3.  **Approval**: Admin approves request.
4.  **Provisioning (Post-Approval)**:
    *   **CAS**: Issue Client Certificate & Private Key.
    *   **Identity Platform**: Update Status to `active`.
    *   **Apigee**: Create Developer.
        *   Map `organization` and other profile fields.
        *   **Attribute**: Store `cert_fingerprint` in Developer Custom Attribute.
    *   **Portal**: Store reference to Cert/Key (e.g., in Secret Manager or secure Firestore field) for user retrieval.

### B. API Products
| Field | Source of Truth | Sync Direction | Trigger |
| :--- | :--- | :--- | :--- |
| `name`, `proxies`, `scopes` | Apigee X | Apigee -> Firestore | **Scheduled / Admin Trigger** |
| `quota`, `environments` | Apigee X | Apigee -> Firestore | **Scheduled / Admin Trigger** |
| `displayName`, `description` | Firestore (Enriched) | Firestore (Primary) | **Manual (Portal Admin)** |
| `openApiSpec` | Firestore (Enriched) | Firestore (Primary) | **Manual (Portal Admin)** |
| `categories`, `visibility` | Firestore (Enriched) | Firestore (Primary) | **Manual (Portal Admin)** |

**Sync Logic**:
1.  **"Sync Products" Job** (Cloud Scheduler/Admin Button):
    -   Fetches all Products from Apigee.
    -   Upserts into Firestore `products` collection.
    -   *Does not overwrite* enriched fields (description, spec) if they exist.
    -   Marks deleted Apigee products as `archived` in Firestore.

### C. Developer Apps
| Field | Source of Truth | Sync Direction | Trigger |
| :--- | :--- | :--- | :--- |
| `name`, `callbackUrl` | Portal (User Input) | Portal -> Apigee | **Direct API Call** |
| `apiProducts` | Portal (User Input) | Portal -> Apigee | **Direct API Call** |
| `consumerKey`, `secret` | Apigee X | Apigee -> Portal | **Read-on-Demand** (Proxy) |
| `status` | Apigee X | Apigee -> Portal | **Read-on-Demand** (Proxy) |

**Sync Logic**:
1.  **Creation**: Portal UI -> Backend API -> Apigee Management API (Create App).
    -   Backend stores a "shadow" record in Firestore `apps` for fast listing/searching, but **credentials are NOT stored in Firestore** (security best practice). We fetch them live from Apigee when the user clicks "Show Key".
2.  **Listing**:
    -   Option A: List from Firestore (Fast, includes metadata).
    -   Option B: List from Apigee (Accurate, slower).
    -   *Recommendation*: Hybrid. List from Firestore, but async refresh status from Apigee.

## 3. Data Storage (Firestore Schema Refinement)

### `products` (Enriched)
```json
{
  "id": "apigee-product-name",
  "apigee_config": { ... }, // Raw sync from Apigee
  "portal_config": {
    "title": "Payment API",
    "description": "Markdown content...",
    "spec_url": "gs://...",
    "category": "Finance",
    "image_url": "..."
  },
  "last_synced": "TIMESTAMP"
}
```

### `apps` (Shadow Record)
```json
{
  "id": "apigee-app-id",
  "developer_email": "user@example.com",
  "name": "My App",
  "products": ["product-1"],
  "status": "approved", // Cached status
  "credentials_ref": "apigee" // Pointer only
}
```

## 4. Implementation Plan
1.  **Backend**: Implement `SyncService` to handle Apigee <-> Firestore sync.
2.  **Admin UI**: Add "Sync Apigee Products" button.
3.  **App Creation**: Update `AppRouter` to call Apigee API directly, then save shadow record.

## 5. Certificate Management (CAS)
**Objective**: Issue and manage mTLS certificates for developers to access APIs.

### A. Prerequisites (Infrastructure)
1.  **Enable API**: `privateca.googleapis.com`
2.  **CA Pool**: Create a CA Pool (e.g., `tier1-dev-pool`).
3.  **Certificate Authority**: Create and activate a Root or Subordinate CA in the pool.
4.  **IAM**: Grant `roles/privateca.certificateRequester` to the **App Integration Service Account**.

### B. APIs & SDKs
-   **Generation**: Node.js `crypto` or Python `cryptography` (to generate Key Pair & CSR). *CAS does not generate private keys.*
-   **Issuance**: GCP CAS API `projects.locations.caPools.certificates.create`.
-   **Storage**: GCP Secret Manager API (to temporarily hold the Private Key).

### C. Detailed Workflow (Provisioning)
1.  **Trigger**: User Approval (App Integration).
2.  **Step 1: Generate Key Pair** (Cloud Function/Script):
    -   Generate RSA-2048 or ECC P-256 Key Pair.
    -   Generate CSR (Certificate Signing Request) with Common Name = `User Email`.
3.  **Step 2: Issue Certificate** (CAS API):
    -   Call `CreateCertificate` with the CSR.
    -   Receive `pemCertificate` and `pemCertificateChain`.
4.  **Step 3: Associate with Apigee**:
    -   Calculate SHA-256 Fingerprint of the Certificate.
    -   Update Apigee Developer attributes: `cert_fingerprint = <SHA256>`.
    -   Update Apigee Developer attributes: `cert_fingerprint = <SHA256>`.
5.  **Step 4: Secure Delivery (Portal)**:
    -   Create a Secret in **Secret Manager**: `projects/{id}/secrets/cert-{uid}/versions/1`.
    -   Payload: JSON `{ "privateKey": "...", "certificate": "..." }`.
6.  **Step 5: Feedback Loop (Portal Sync)**:
    -   **Action**: App Integration updates **Firestore** `users/{uid}` document.
    -   **Fields**:
        -   `status`: "active"
        -   `apigee_developer_id`: "{dev_id}"
        -   `cert_secret_ref`: "projects/.../versions/1"
        -   `cert_public_pem`: "{pem_content}" (for easy display)
7.  **Step 6: User Retrieval**:
    -   User clicks "Download Certificate" in Portal.
    -   Backend checks `cert_secret_ref`.
    -   Backend fetches Secret payload.
    -   Backend returns `.zip` or `.p12` bundle to user.
    -   *(Optional)* Backend deletes Secret Version to enforce one-time download.
