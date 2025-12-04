# Cabral Bank API Developer Portal - Architecture Design

## 1. Executive Summary
This document outlines the architecture for the "Cabral Bank" API Developer Portal. The portal is designed to be a premium, high-performance, and secure entry point for developers to discover and consume Cabral Bank's APIs. It leverages Google Cloud Platform (GCP) native services for scalability and ease of management, with deep integration into Apigee X for API management and Application Integration for business process orchestration.

## 2. Core Architecture Components

### 2.1 Frontend (The "Wow" Experience)
- **Technology**: React.js (via Vite) + Tailwind CSS.
- **Hosting**: Google Cloud Run (Containerized Nginx or Node.js serving static assets) or Firebase Hosting.
    - *Recommendation*: **Cloud Run** for consistent governance and potential server-side rendering (SSR) needs if SEO becomes critical, though SPA is fine for a portal.
- **Key Features**:
    - "Premium" aesthetic with dark mode, glassmorphism, and smooth animations (Framer Motion).
    - Responsive design for all devices.
    - Dynamic API Catalog with "Try it out" capabilities.

### 2.2 Backend (The Logic Layer)
- **Technology**: Python (FastAPI).
- **Hosting**: Google Cloud Run.
- **Responsibility**:
    - Acts as a Backend-for-Frontend (BFF).
    - Orchestrates calls to Apigee Management APIs.
    - Manages local persistence for portal-specific data.
    - Triggers Application Integration workflows.

### 2.3 Persistence & Storage
- **Database**: **Firestore** (Native Mode).
    - Stores: User profiles (extended attributes), Portal content (CMS-lite features), Application metadata extensions not supported natively by Apigee.
- **Media Storage**: **Google Cloud Storage (GCS)**.
    - Stores: API icons, documentation images, user avatars.
    - Served via signed URLs or a public CDN prefix.

### 2.4 Identity & Access Management (IdP)
- **Service**: **Google Cloud Identity Platform (GCIP)** / Firebase Authentication.
- **Integration**:
    - Users sign up/login via the Portal.
    - Backend validates Firebase tokens.
    - Backend maps Firebase Users to Apigee Developers.

### 2.5 Integrations & Orchestration

#### Apigee X Integration
- The Portal Backend interacts with Apigee X Management APIs to:
    - Sync/Display API Products.
    - Register Developers.
    - Create/Manage Developer Apps.
    - Rotate Keys/Secrets.

#### Application Integration & Workflows
- **Triggering**:
    - **Synchronous**: Direct API calls from Backend to Application Integration (via API Trigger).
    - **Asynchronous**: Backend publishes events to **Pub/Sub** (e.g., `topic: app-created`), which triggers an Application Integration workflow.
- **Use Cases**:
    - **App Approval**: When a developer requests "Production" access, a workflow is triggered to notify admins (Slack/Email) and wait for approval before enabling the key in Apigee.
    - **mTLS Issuance**: A workflow interacts with **Certificate Authority Service (CAS)** to generate a client certificate/key pair and securely deliver it to the developer (or store it in a secure vault).

## 3. High-Level Diagram

```mermaid
graph TD
    User[Developer] -->|HTTPS| CDN[Load Balancer / CDN]
    CDN -->|Traffic| FE[Frontend (Cloud Run)]
    FE -->|API Calls| BE[Backend API (Cloud Run)]
    
    subgraph "Google Cloud Platform"
        BE -->|Read/Write| DB[(Firestore)]
        BE -->|Store/Fetch| GCS[Cloud Storage]
        BE -->|Auth| IDP[Identity Platform]
        
        BE -->|Manage| APIGEE[Apigee X Mgmt API]
        
        BE -->|Publish Events| PS[Pub/Sub]
        PS -->|Trigger| AI[Application Integration]
        
        AI -->|Orchestrate| CAS[Certificate Authority Service]
        AI -->|Notify| APPROVAL[Approval System]
        AI -->|Update| APIGEE
    end
```

## 4. Implementation Strategy (Phase 1)
1.  **Scaffold**: Setup Monorepo with `frontend` (React) and `backend` (FastAPI).
2.  **Infrastructure**: Provision Firestore, GCS bucket, and Identity Platform tenant.
3.  **Backend Core**: Implement Auth middleware and basic User/App CRUD wrapping Apigee APIs.
4.  **Frontend Core**: Build the "Landing Page" and "Dashboard" with mock data, then integrate APIs.
5.  **Orchestration**: Deploy a simple Application Integration flow for "New App Notification".

## 5. Technology Stack Summary
| Component | Technology |
|-----------|------------|
| **Frontend** | React, Vite, Tailwind CSS, Framer Motion |
| **Backend** | Python, FastAPI, Pydantic |
| **Database** | Firestore |
| **Storage** | Google Cloud Storage |
| **Hosting** | Cloud Run |
| **Auth** | Firebase Auth / GCIP |
| **Orchestration** | Application Integration, Pub/Sub |
| **Security** | Cloud Armor (optional), IAM |

