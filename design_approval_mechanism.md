# Approval Mechanism

## How it works
To "allow" a user to login, we must update their **Custom Claims** in Identity Platform (Firebase Auth).

1.  **Current State**: User has `customClaims: { status: 'pending' }`.
2.  **Blocking Function**: `beforeSignIn` sees `pending` and blocks login.
3.  **Approval Action**: We must execute code (Admin SDK) to set `customClaims: { status: 'active' }`.
4.  **Result**: `beforeSignIn` sees `active` and allows login.

## The Missing Piece: `approveUser` Function
Since Application Integration cannot natively "write" to Firebase Auth Custom Claims easily without a connector (and even then, it's complex), the best practice is to expose a **Cloud Function** that App Integration calls.

### `functions/approve-user/index.js`
- **Trigger**: HTTP (Secured).
- **Input**: `{ "uid": "USER_UID" }`.
- **Action**:
    ```javascript
    await admin.auth().setCustomUserClaims(uid, { status: 'active', role: 'developer' });
    ```
- **Output**: `{ "success": true }`.

## Integration Flow
1.  **Pub/Sub** -> **App Integration** (Wait for Approval).
2.  **App Integration** (On Approve) -> **Call HTTP Endpoint** (`approveUser`).
3.  **User** -> Retries Login -> **Success**.
