# Approval Orchestration Design

## 1. Overview
We will implement a **Stateless Approval Flow** using Google Cloud Application Integration. This avoids long-running executions and provides a secure, link-based approval mechanism for Administrators.

## 2. Architecture

### Flow A: "New User Request"
- **Trigger**: Pub/Sub (`user-events` topic).
- **Logic**:
    1.  Parse `USER_SIGNUP` event.
    2.  Generate a secure **Approval Token** (HMAC or JWT).
    3.  Construct **Approval Link**: `https://<region>-<project>.cloudfunctions.net/approveUser?uid=<uid>&token=<token>` (or pointing to an Integration Webhook).
    4.  **Action**: Send Email to `admin@cabralbank.com` with the link.
        - *Note: For MVP, we can log this link to Cloud Logging if no Email Connector is configured.*

### Flow B: "Execute Approval"
- **Trigger**: HTTP Webhook (The "Approval Link").
- **Logic**:
    1.  **Validate**: Check token signature.
    2.  **Step 1: Apigee Provisioning**:
        - Call Apigee API to create a Developer entity.
        - Map `email`, `firstName`, `lastName`.
    3.  **Step 2: Identity Activation**:
        - Call Identity Platform API (or Firebase Admin SDK wrapper).
        - Set `customClaims: { status: 'active', apigee_developer_id: <id> }`.
    4.  **Step 3: Notification**:
        - Send "Welcome" email to the user.

## 3. Implementation Strategy

### Option 1: Pure App Integration (Complex)
- Requires configuring "API Trigger" for the Approval Link.
- Requires complex JSON manipulation for Token generation/validation within the Integration editor.
- **Pros**: "No Code".
- **Cons**: Hard to debug, hard to secure (token validation logic in UI).

### Option 2: Hybrid (Recommended)
- **Cloud Function (`approve-user`)**: Handles the "Approval Link" click.
    - Validates Token.
    - Calls **App Integration** (or executes logic directly).
- **App Integration**: Orchestrates the "Request" side (Pub/Sub -> Email).

**Decision**: We will use **Option 2 (Hybrid)** but shift as much logic as possible to App Integration if desired. However, for *security* (Token Validation) and *simplicity*, a Node.js Cloud Function is superior for the "Approval Endpoint".

### Refined Hybrid Flow
1.  **Pub/Sub** triggers **App Integration**.
2.  **App Integration** calls **Cloud Function (`generate-approval-link`)**.
3.  **App Integration** sends Email.
4.  **Admin** clicks link -> **Cloud Function (`approve-user`)**.
5.  **Cloud Function** performs the updates (GCIP + Apigee).

*Wait, if the Cloud Function does everything, why use App Integration?*
User asked to use App Integration.
**Alternative**:
1.  **Pub/Sub** triggers **App Integration**.
2.  **App Integration** sends Email with a link to a **Webhook Trigger** of a **Second Integration**.
3.  **Second Integration (Approve)**:
    - Trigger: API Trigger.
    - Step 1: Create Apigee Developer (Apigee Connector).
    - Step 2: Update GCIP (REST Connector).

This is the "Pure" approach the user likely wants. We will proceed with this **Pure App Integration** approach where possible, using a simple "API Key" or "Secret" for the approval link security for now.

## 4. Work Plan
1.  **Enable Application Integration** (if not enabled).
2.  **Create Integration: `user-onboarding-request`**:
    - Trigger: Pub/Sub.
    - Task: Log Approval Link (Simulate Email).
3.  **Create Integration: `user-onboarding-approve`**:
    - Trigger: API (Webhook).
    - Task: Create Apigee Developer.
    - Task: Update GCIP User Status.

## 5. Prerequisites
- `connectors.googleapis.com` enabled.
- `integrations.googleapis.com` enabled.
- Service Account for Integration with permissions:
    - `apigee.developers.create`
    - `firebaseauth.users.update`
