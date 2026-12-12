# Monogram — Project Specification

| | |
|---|---|
| **Document** | 01 — Overview |
| **Status** | Draft v0.3 |
| **Scope** | MVP |

## Document Map

| # | Document | Purpose |
|---|----------|---------|
| 01 | Overview (this file) | Goals, architecture, stack, roadmap, acceptance criteria |
| 02 | Backend | API, authentication, data, real-time |
| 03 | Web Client | Next.js application |
| 04 | Android Client | React Native + Expo application |
| 05 | Testing & Deployment | Quality strategy, environments, delivery |
| 06 | Scope | MVP features and post-MVP backlog |
| — | REVIEW-NOTES | Inconsistencies found and open decisions |

---

## 1. Project Overview

### 1.1 Summary
Monogram is a modern messaging application for private, one-to-one conversations. It provides real-time messaging, phone-number authentication, message status tracking, and online presence.

### 1.2 Clients
- Web application (Next.js)
- Android application (React Native + Expo)

Both clients use a single shared backend and a single authentication system.

### 1.3 Goals
1. Build a complete, maintainable backend as the primary deliverable.
2. Deliver real-time communication over WebSockets.
3. Implement secure, session-based authentication for both clients.
4. Track message delivery state reliably.
5. Follow a clean, scalable architecture.
6. Provide automated tests and API documentation.
7. Demonstrate practical software engineering skills.

### 1.4 Non-Goals (MVP)
Group chats, media sharing, calls, push notifications, end-to-end encryption, and iOS/desktop clients. See [06 — Scope](06-scope.md).

---

## 2. Architecture

### 2.1 Style
**Modular Monolith.** The backend runs as one deployable application whose code is divided into modules with clear responsibilities and explicit boundaries. Microservices are out of scope for the MVP.

### 2.2 High-Level View

```
 Web (Next.js)      Android (Expo)
        \               /
         HTTPS + WebSocket
                |
        Hono API (Bun)
        /      |       \
 PostgreSQL  Valkey   Better Auth
 (durable)  (sessions, presence,
             pub/sub, rate limits)
```

### 2.3 Data Responsibilities

| Store | Responsibility |
|-------|----------------|
| PostgreSQL | Source of truth: users, conversations, messages, statuses |
| Valkey | Ephemeral data: sessions, presence, cache, pub/sub, rate limiting |

> Valkey is never used for permanent message storage.

### 2.4 Technology Stack

| Area | Technology |
|------|------------|
| Backend framework | Hono |
| Runtime | Bun |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Cache / real-time infrastructure | Valkey |
| Authentication | Better Auth |
| Validation | Zod |
| Web client | Next.js |
| Android client | React Native + Expo |
| HTTP communication | Hono RPC |
| Real-time | WebSockets |
| API testing | Yaak |
| Containers | Docker Compose |

### 2.5 Project Structure

Monogram is **not** a monorepo. The backend and each client are independent projects: each has its own `package.json`, lockfile, `tsconfig.json`, and tooling configuration. There are no workspaces and no shared `packages/`.

```
api/          Hono backend (Bun)
web/          Next.js web application
mobile/       React Native + Expo application
```

**Sharing between projects**
- The API exports its route type (`AppType`); clients consume it as a **type-only** dependency for Hono RPC. How that type reaches each client is an open decision (see REVIEW-NOTES B14).
- No runtime code is shared. Each client defines its own form-validation schemas and small utility types.
- The API is the source of truth for contracts. When a contract changes, the clients are updated to match.

**Tooling** (configured per project): TypeScript, Biome via Ultracite for linting and formatting, lefthook for git hooks (Ultracite on staged files, commitlint on commit messages). Commit messages follow `type: subject` with no scope, e.g. `feat: implement auth`.

---

## 3. Development Roadmap

### Phase 1 — Backend
1. Set up the `api` project (Bun, TypeScript, Biome/Ultracite, lefthook, commitlint).
2. Configure Docker Compose.
3. Set up Hono and Bun.
4. Connect PostgreSQL and Valkey.
5. Configure Drizzle ORM.
6. Design schemas and migrations.
7. Configure Better Auth.
8. Implement phone number + OTP authentication.
9. Configure Valkey-backed session storage.
10. Implement user APIs.
11. Implement conversation APIs.
12. Implement messaging APIs.
13. Implement WebSockets and real-time features.
14. Add tests, security measures, and API documentation.

### Phase 2 — Web Application
1. Set up the `web` project (Next.js, tooling).
2. Connect to the backend via Hono RPC.
3. Implement authentication.
4. Build user profile and search.
5. Build the conversation interface.
6. Integrate WebSockets.
7. Handle messages and application state.
8. Implement session management.

### Phase 3 — Android Application
1. Set up the `mobile` project (React Native, Expo, tooling).
2. Connect to the backend.
3. Implement authentication.
4. Configure secure session storage.
5. Build the conversation interface.
6. Integrate WebSockets.
7. Handle messages and application state.
8. Implement session management.

---

## 4. MVP Acceptance Criteria

The MVP is complete when **all** of the following hold:

**Authentication & security**
- [ ] Users can register and log in with a phone number and OTP.
- [ ] Sessions are managed securely; active sessions can be viewed and revoked.
- [ ] Both clients authenticate against the same backend.
- [ ] Users cannot access conversations or data they are not authorized to see.

**Core functionality**
- [ ] Users can search for other users and start private conversations.
- [ ] Messages are sent and received in real time.
- [ ] Sent / Delivered / Read statuses are correct.
- [ ] Online / offline presence is correct.
- [ ] Reconnection after a network interruption causes no duplicate, lost, or misordered messages.

**Quality & delivery**
- [ ] APIs are tested and documented.
- [ ] Both clients work end-to-end against the backend.
- [ ] The project can be deployed and demonstrated.

---

## 5. Final Goal

Deliver a complete software product — not just a chat interface — with a well-structured backend, reliable session-based authentication, real-time communication, two clients, sound database design, tests and documentation, and a maintainable, scalable architecture.
