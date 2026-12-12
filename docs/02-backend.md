# 02 — Backend Specification
## 1. Architecture
The backend is a **Modular Monolith** running on Bun.
|Component|Responsibility|
|---|---|
|Hono|HTTP routing and WebSocket handling|
|PostgreSQL|Permanent data: users, conversations, messages|
|Drizzle ORM|Schema definition, migrations, queries|
|Valkey|Sessions, caching, presence, Pub/Sub, rate limiting|
|Better Auth|Authentication and session management|
|Zod|Input validation and environment validation|
|Bun|Runtime|
**Principles**
*   PostgreSQL is the single source of permanent data.
*   Valkey holds temporary data and carries traffic between backend instances.
*   Each module owns its feature area; business logic lives outside route handlers.
---
## 2. Authentication
Authentication uses **Better Auth with session-based authentication**, supporting both Web and Android with one system.
### 2.1 Flow
1.  User submits a phone number.
1.  Backend sends an OTP.
1.  User submits the OTP.
1.  Better Auth verifies the OTP.
1.  A session is created and stored in Valkey.
1.  The client receives its session credential.
### 2.2 Session Storage
*   **Valkey** stores active sessions through Better Auth's secondary storage.
*   **PostgreSQL** stores user accounts and permanent user data.
*   Session records are not persisted in PostgreSQL for the MVP.
### 2.3 Session Capabilities
*   Create a session after successful authentication.
*   Validate the session on every protected request.
*   Extend expiration when appropriate.
*   Log out of the current session.
*   Log out of all sessions.
*   List active sessions.
*   Revoke an individual session.
*   Revoke all other sessions.
### 2.4 Session Lifetime
Sessions are long-lived so regular users are not logged out unnecessarily.
|Setting|Initial value|
|---|---|
|Session expiration|30 days|
|Session update age|1 day|
These are initial values and are configurable.
### 2.5 Client Credential Storage
|Client|Mechanism|Notes|
|---|---|---|
|Web|HttpOnly cookie|Must set `Secure`, `HttpOnly`, and an appropriate `SameSite`|
|Android|Secure device storage|Credential is sent with each authenticated API request|
### 2.6 Security Requirements
*   Validate sessions server-side on every protected request.
*   Never trust client-provided user IDs for authorization.
*   Rate-limit authentication and OTP endpoints.
*   Use secure cookie settings and CSRF protection for cookie-based requests.
*   Revoke the session on logout.
*   Authenticate WebSocket connections.
*   Require recent authentication for sensitive operations where appropriate.
---
## 3. Functional Requirements
### 3.1 Users
*   Register with a phone number.
*   View and update own profile.
*   View other users' profiles.
*   Search users.
### 3.2 Conversations
*   Create a private conversation between two users.
*   List conversations; view conversation details.
*   Delete a conversation **for the current user only**.
*   Prevent duplicate direct conversations between the same two users.
### 3.3 Messaging
*   Send, retrieve, edit, and delete text messages.
*   Cursor-based pagination.
*   Duplicate prevention via idempotency.
*   Reliable message ordering.
### 3.4 Real-Time
*   Instant send and receive.
*   Online / offline presence.
*   Message status: **Sent**, **Delivered**, **Read** (tracked independently).
*   Unread counts.
*   WebSocket reconnection handling.
*   Valkey Pub/Sub for cross-instance communication when multiple backend instances run.
---
## 4. API
All routes use the `/api` prefix. Better Auth owns `/api/auth/*`; exact paths and payloads follow its configuration and official API.
### 4.1 Authentication & Sessions
|Method|Path|Purpose|
|---|---|---|
|POST|`/api/auth/phone-number/send-otp`|Request an OTP|
|POST|`/api/auth/sign-in/phone-number`|Verify OTP and sign in|
|GET|`/api/auth/get-session`|Current session / user|
|GET|`/api/auth/list-sessions`|List active sessions|
|POST|`/api/auth/sign-out`|Log out of current session|
|POST|`/api/auth/revoke-sessions`|Log out of all sessions|
|POST|`/api/auth/revoke-session`|Revoke one session|
|POST|`/api/auth/revoke-other-sessions`|Revoke other sessions|
|POST|`/api/auth/update-user`|Update User|
### 4.2 Users
|Method|Path|Purpose|
|---|---|---|
|GET|`/api/users/me`|Own profile|
|PATCH|`/api/users/me`|Update own profile|
|GET|`/api/users/:userId`|Another user's profile|
|GET|`/api/users/search`|Search users|
### 4.3 Conversations
|Method|Path|Purpose|
|---|---|---|
|GET|`/api/conversations`|List conversations|
|POST|`/api/conversations`|Create a conversation|
|GET|`/api/conversations/:conversationId`|Conversation details|
|DELETE|`/api/conversations/:conversationId`|Delete for current user|
### 4.4 Messages
|Method|Path|Purpose|
|---|---|---|
|GET|`/api/conversations/:conversationId/messages`|Paginated history|
|POST|`/api/conversations/:conversationId/messages`|Send a message|
|PATCH|`/api/messages/:messageId`|Edit a message|
|DELETE|`/api/messages/:messageId`|Delete a message|
|POST|`/api/conversations/:conversationId/read`|Mark conversation read|
|GET|`/api/conversations/unread-count`|Total unread count|
### 4.5 WebSocket
|Method|Path|Purpose|
|---|---|---|
|GET|`/api/ws`|Authenticated WebSocket upgrade|
### 4.6 Conventions _(proposed)_
*   **Response envelope:** every response, including Better Auth's JSON responses, uses `{ "success": boolean, "data": ..., "error": ... }`. On failure `data` is `null` and `error` is `{ "code": "...", "message": "..." }`, with correct HTTP status codes. Internal error messages are hidden in production.
*   **Pagination:** `?cursor=<opaque>&limit=<n>` returning `{ items, nextCursor }`.
*   **Idempotency:** the client supplies a unique `clientMessageId` per send; the server de-duplicates on it.
*   **Operations:** `GET /api/health` (liveness) and `GET /api/ready` (dependencies reachable; proposed).
---
## 5. Real-Time Protocol _(proposed — to be finalized)_
Events are JSON frames of the form `{ "type": "...", "payload": { ... } }`.
|Direction|Event|Purpose|
|---|---|---|
|Server → client|`message.new`|A message arrived|
|Server → client|`message.updated` / `message.deleted`|Edit / delete propagated|
|Server → client|`message.status`|Sent / Delivered / Read change|
|Server → client|`presence.update`|User online / offline|
|Client → server|`message.delivered`|Delivery acknowledgment|
|Client → server|`ping`|Keep-alive|
**Reconnection:** on reconnect the client fetches messages newer than its last known cursor over HTTP, then resumes the live stream. This avoids gaps without a complex replay protocol.
---
## 6. Development Rules
### Architecture
1.  Use a Modular Monolith; no microservices in the MVP.
1.  Each module owns its own feature area.
1.  Keep business logic out of route handlers.
1.  Write maintainable, testable code.
### Database
5.  PostgreSQL is the main database; Valkey never stores permanent messages.
5.  Use Drizzle ORM for all database operations.
5.  Define proper relationships, constraints, and indexes.
5.  Enforce uniqueness of direct conversations at the database level (e.g. a unique constraint on the normalized user pair), not only in application code.
### Authentication & Security
9.  Use Better Auth; support Web and Android from one configuration.
9.  Phone number + OTP is the sign-in method.
9.  Web: secure HttpOnly cookies. Android: Secure Storage.
9.  Use Valkey as Better Auth secondary storage.
9.  Configure expiration and automatic session updates.
9.  Support session listing and revocation.
9.  Enforce authentication and authorization on the backend, always.
9.  Rate-limit sensitive endpoints, especially OTP.
9.  Authenticate WebSocket connections.
### Messaging & Real-Time
18.  Use WebSockets for real-time communication.
18.  Use cursor-based pagination.
18.  Prevent duplicate messages with idempotency.
18.  Guarantee reliable ordering.
18.  Keep Sent, Delivered, and Read statuses separate.
18.  Use Valkey Pub/Sub for multi-instance communication.
18.  Deleting a conversation affects only the current user's list.
### Development
25.  Validate all input with Zod.
25.  Export the route type (`AppType`) for type-safe Hono RPC clients.
25.  Test and document APIs with Yaak (workspace committed in `api/yaak`).
25.  Keep secrets and configuration in environment variables.
25.  Use one consistent error-handling system.
25.  Provide health and readiness endpoints.
25.  Keep the backend self-contained in the `api` project: it must not depend on code from the client projects.

