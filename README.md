# cavalry-sso-saml-operations

A Microsoft Entra ID SAML 2.0 demo app themed around a Project Management / Operations portal. Part of the Cavalry SSO demo suite.

**Port:** `3005` · **Protocol:** SAML 2.0 · **Library:** `@node-saml/passport-saml`

---

## Teaching Focus

This app teaches **SSO session metadata and continuity** across SAML applications.

Students will see:
- The `nameID` — the persistent identifier Entra ID uses to identify the user across all SP sessions
- The `sessionIndex` — ties this SP session back to the IdP session
- The issuer URI — how the SP knows which IdP authenticated the user
- That one Entra ID session can serve multiple independent SAML SPs simultaneously

---

## Prerequisites

- Node.js 18+
- A Microsoft Entra ID tenant
- An Entra ID user assigned to the `cavalry-sso-saml-operations` Enterprise Application

---

## Overview

| Property | Value |
|---|---|
| Port | `3005` |
| Protocol | SAML 2.0 |
| Identity Provider | Microsoft Entra ID (Cavalry tenant) |
| ACS URL | `http://localhost:3005/auth/saml/callback` |
| Theme | Purple — project management and operations |

---

## Setup

```bash
npm install
cp .env.example .env
```

Assign your user in Entra ID:
- Go to **Entra ID → Enterprise Applications → cavalry-sso-saml-operations → Users and groups**
- Click **Add user/group** and assign yourself

---

## Run

```bash
npm start
```

Navigate to `http://localhost:3005` and click **Sign in with Microsoft Entra ID**.

---

## Endpoints

| Endpoint | Description |
|---|---|
| `GET /` | Operations portal landing page |
| `GET /auth/saml` | Initiates SAML login — redirects to Entra ID |
| `POST /auth/saml/callback` | ACS URL — receives signed SAML assertion |
| `GET /auth/saml/metadata` | SP metadata XML |
| `GET /dashboard` | Authenticated view — SSO session detail + mock project cards |
| `GET /logout` | Destroys local session |

---

## Entra ID Registration

| Setting | Value |
|---|---|
| Enterprise App | `cavalry-sso-saml-operations` |
| App Registration ID | `9ea12468-4a1b-4f94-96d0-544a9df859f6` |
| Service Principal ID | `1c3ba29c-c4ca-456d-bfe2-f584c5b8efc1` |
| SSO Mode | SAML |
| Tenant | Cavalry (`61afc170-5fe3-4cd5-adaf-95fcfe0b6897`) |

---

## Part of the Cavalry Demo Suite

| App | Port | Protocol | Focus |
|---|---|---|---|
| `cavalry-sso-saml-hr` | 3001 | SAML | SAML claims table |
| `cavalry-sso-saml-devtools` | 3002 | SAML | Raw SAML assertion payload |
| `cavalry-sso-saml-finance` | 3003 | SAML | User assignment access control |
| `cavalry-sso-saml-portal` | 3004 | SAML | SP-initiated SAML flow walkthrough |
| `cavalry-sso-saml-operations` | 3005 | SAML | Session metadata & continuity |
| `cavalry-sso-oidc-finance` | 4001 | OIDC | ID Token claims & JWT structure |
| `cavalry-sso-oidc-hr` | 4002 | OIDC | SSO session reuse & `sid` claim |
| `cavalry-sso-oidc-marketing` | 4003 | OIDC | Scopes, access token vs ID token |
