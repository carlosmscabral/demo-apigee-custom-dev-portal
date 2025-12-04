# Authentication & Approval Workflow Design

## 1. Executive Summary
This document details the architecture for the **User Onboarding Flow** at Cabral Bank. The goal is to ensure strict governance: users can sign up, but cannot access the portal or APIs until explicitly approved by an administrator. We leverage **Google Cloud Identity Platform (GCIP)** native capabilities (Blocking Functions) and **Application Integration** for orchestration.

## 2. Architecture Components

- **Frontend**: React App using Firebase Client SDK.
- **Identity Provider**: Google Cloud Identity Platform (GCIP).
- **Gatekeeper**: Cloud Functions (2nd Gen) acting as **Blocking Functions** for GCIP.
- **Orchestrator**: Application Integration.
- **Messaging**: Pub/Sub (`topic: user-events`).
- **API Management**: Apigee X (Developer Registry).

## 3. Detailed Flows

### 3.1 Sign Up (The "Request Access" Phase)
1.  **User Action**: User fills out the Sign Up form (Email, Password, Name, Organization) on the Portal.
2.  **Frontend**: Calls `firebase.auth().createUserWithEmailAndPassword()`.
3.  **GCIP Intercept**: Triggers the **`beforeCreate`** Blocking Function.
4.  **Blocking Function**:
    *   Validates the request.
    *   Sets initial custom claims: `{ "status": "pending", "organization": "..." }`.
    *   **CRITICAL**: Publishes a message to Pub/Sub `user-events` with event type `USER_SIGNUP`.
    *   Returns `OK` (User is created, but marked as pending).
5.  **GCIP Intercept**: Triggers the **`beforeSignIn`** Blocking Function (immediately after creation).
6.  **Blocking Function**:
    *   Checks `customClaims.status`.
    *   If `status == 'pending'`, throws a `PermissionDenied` error: *"Your account is awaiting approval."*
7.  **Frontend**: Catches the error and shows a "Registration Successful. Please wait for approval email." message.

### 3.2 Approval Orchestration (The "Governance" Phase)
1.  **Trigger**: Application Integration triggers on Pub/Sub message from `user-events`.
2.  **Application Integration Workflow**:
    *   **Step 1: Notify Admin**: Sends an email to `admin@cabralbank.com` with user details and an **Approve Link** (pointing to a Webhook trigger).
    *   *(Wait for Admin Action)*
3.  **Admin Action**: Admin clicks "Approve".
4.  **Approval Webhook Workflow**:
    *   **Step 1: Create Apigee Developer**: Calls Apigee Management API to register the developer.
    *   **Step 2: Update GCIP User**:
        *   Sets `status: 'active'`.
        *   Sets `apigee_developer_id: <id_from_step_1>`.
        *   Sets `role: 'developer'`.
    *   **Step 3: Notify User**: Sends "Welcome" email to the user.

### 3.3 Login (The "Access" Phase)
1.  **User Action**: User enters credentials on Login page.
2.  **GCIP Intercept**: Triggers **`beforeSignIn`** Blocking Function.
3.  **Blocking Function**:
    *   Checks `customClaims.status`.
    *   If `active`, returns `OK`.
4.  **Frontend**: Receives ID Token.
5.  **Backend (BFF)**:
    *   Validates ID Token on every request.
    *   Reads `apigee_developer_id` from claims to scope data access (e.g., "My Apps").

## 4. Implementation Plan

### Phase 1: Foundation (Current)
- [ ] Enable Identity Platform (Email/Password provider).
- [ ] Create Pub/Sub topic `user-events`.

### Phase 2: The Gatekeeper (Cloud Functions)
- [ ] Implement `auth-blocking-function` (Node.js or Python).
- [ ] Configure GCIP to use this function for `beforeCreate` and `beforeSignIn`.

### Phase 3: The Orchestrator (Application Integration)
- [ ] Create Integration `user-onboarding-flow`.
- [ ] Configure Pub/Sub Trigger.
- [ ] Configure Email Connectors (or SendGrid/Mailgun).
- [ ] Configure Apigee Connectors.

### Phase 4: Frontend Integration
- [ ] Implement Login/Signup Forms.
- [ ] Handle "Account Pending" error states gracefully.

## 5. Security Considerations
- **No Auto-Login**: The `beforeSignIn` check ensures that even if a user bypasses the UI, they cannot get a valid token without approval.
- **Least Privilege**: The Blocking Function runs with a Service Account that has `Firebase Auth Admin` and `Pub/Sub Publisher` roles only.
