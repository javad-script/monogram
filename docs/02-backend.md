# 02 — Backend Specification
## Real-Time Messaging Platform

## 1. Architecture

The backend follows a **Modular Monolith** architecture and runs on Bun.

| Component | Responsibility |
|---|---|
| Hono | HTTP routing and WebSocket handling |
| Bun | JavaScript runtime |
| PostgreSQL | Permanent data storage |
| Drizzle ORM | Database schemas, migrations, and queries |
| Valkey | Sessions, caching, Pub/Sub, and rate limiting |
| Better Auth | Authentication and session management |
| Zod | Input and environment validation |

### Architecture Principles

- PostgreSQL is the single source of permanent data.
- Valkey stores temporary data and supports communication between backend instances.
- Each module owns its own features.
- Business logic must stay outside route handlers.
- The backend must remain independent of the Web and Android projects.
- Microservices are not needed for the MVP.

---

## 2. Authentication

Authentication uses **Better Auth with session-based authentication**.

The same authentication system must support both Web and Android clients.

### 2.1 Authentication Flow

1. The user submits a phone number.
2. The backend sends an OTP.
3. The user submits the OTP.
4. Better Auth verifies the OTP.
5. A new session is created.
6. The client receives its session credential.

### 2.2 Session Storage

| Storage | Responsibility |
|---|---|
| PostgreSQL | User accounts and permanent user data |
| Valkey | Active sessions through Better Auth secondary storage |

Session records will not be stored in PostgreSQL for the MVP.

### 2.3 Session Capabilities

- Create a session after successful authentication.
- Validate sessions on protected requests.
- Extend session expiration when appropriate.
- Log out from the current session.
- Log out from all sessions.
- List active sessions.
- Revoke an individual session.
- Revoke all other sessions.

### 2.4 Session Lifetime

| Setting | Initial Value |
|---|---|
| Session expiration | 30 days |
| Session update age | 1 day |

These values are configurable.

### 2.5 Client Credential Storage

| Client | Storage |
|---|---|
| Web | Secure, HttpOnly cookie |
| Android | Secure device storage |

Web cookies must use appropriate `Secure`, `HttpOnly`, and `SameSite` settings.

Android must securely store its session credential and send it with authenticated requests.

### 2.6 Security Requirements

- Validate sessions on every protected request.
- Never trust client-provided user IDs for authorization.
- Rate-limit authentication and OTP endpoints.
- Use CSRF protection for cookie-based requests.
- Revoke sessions on logout.
- Authenticate WebSocket connections.
- Require recent authentication for sensitive operations when necessary.

---

## 3. Functional Requirements

### 3.1 Users

- Register using a phone number.
- View own profile.
- Update own profile.
- View other users' profiles.

User search is not included in the MVP.

### 3.2 Conversations

A conversation represents a private chat between two users.

- Create a conversation automatically when the first message is sent.
- Reuse an existing conversation when the same users communicate again.
- List the current user's conversations.
- View conversation details.
- Keep conversations private to their participants.
- Allow users to delete a conversation from their own conversation list only.
- Prevent duplicate direct conversations between the same two users.

There is no separate conversation creation flow in the MVP.

**First message = Create conversation + Send message.**

### 3.3 Messaging

- Send text messages through WebSocket.
- Receive messages in real time.
- Store messages permanently in PostgreSQL.
- Retrieve message history through HTTP.
- Use cursor-based pagination.
- Prevent duplicate messages using idempotency.
- Maintain reliable message ordering.

Message editing and deletion are planned for future versions.

### 3.4 Real-Time Communication

- Send messages through WebSocket.
- Receive messages through WebSocket.
- Authenticate WebSocket connections.
- Handle connection interruptions and reconnections.
- Use Valkey Pub/Sub for communication between multiple backend instances when needed.

Online/offline presence and message delivery statuses are not included in the MVP.

---

## 4. Database Design

The initial database will contain the following main entities.

### 4.1 Users

Stores user account and profile information.

### 4.2 Conversations

Stores private conversations between two users.

Each conversation has two participants.

A unique constraint must prevent duplicate conversations between the same pair of users.

### 4.3 Messages

Stores messages belonging to conversations.

Each message contains at least:

- Message ID
- Conversation ID
- Sender ID
- Message content
- Client message ID
- Creation timestamp

The exact database schema and additional fields will be defined during implementation.

---

## 5. API Specification

All application API routes use the `/api` prefix.

Better Auth manages authentication routes under `/api/auth/*`. Exact paths and request formats follow the Better Auth configuration and official documentation.

### 5.1 Authentication & Sessions

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/phone-number/send-otp` | Request an OTP |
| POST | `/api/auth/sign-in/phone-number` | Verify OTP and sign in |
| GET | `/api/auth/get-session` | Get current session and user |
| GET | `/api/auth/list-sessions` | List active sessions |
| POST | `/api/auth/sign-out` | Log out from current session |
| POST | `/api/auth/revoke-sessions` | Revoke all sessions |
| POST | `/api/auth/revoke-session` | Revoke one session |
| POST | `/api/auth/revoke-other-sessions` | Revoke other sessions |
| POST | `/api/auth/update-user` | Update user information |

### 5.2 Users

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/users/me` | Get own profile |
| PATCH | `/api/users/me` | Update own profile |
| GET | `/api/users/:userId` | Get another user's profile |

### 5.3 Conversations

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/conversations` | List user's conversations |
| GET | `/api/conversations/:conversationId` | Get conversation details |
| DELETE | `/api/conversations/:conversationId` | Hide conversation for current user |

Conversations are created automatically when the first message is sent. There is no separate POST conversation endpoint.

### 5.4 Messages

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/conversations/:conversationId/messages` | Retrieve paginated message history |

Sending messages is handled through WebSocket, not HTTP.

Message editing and deletion endpoints are planned for future versions.

### 5.5 WebSocket

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/ws` | Authenticated WebSocket connection |

### 5.6 Health Checks

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Check if the backend is running |
| GET | `/api/ready` | Check if required dependencies are available |

---

## 6. WebSocket Protocol

WebSocket is the primary communication method for sending and receiving messages.

Events use JSON frames with the following structure:

```json
{
  "type": "event.name",
  "payload": {}
}
```

### 6.1 Client → Server

| Event | Purpose |
|---|---|
| `message.send` | Send a new message |

### 6.2 Server → Client

| Event | Purpose |
|---|---|
| `message.new` | Deliver a new message |

### 6.3 Sending a Message

The client sends:

```json
{
  "type": "message.send",
  "payload": {
    "recipientId": "user_B",
    "clientMessageId": "unique-id",
    "content": "Hello!"
  }
}
```

The server performs the following operations:

1. Authenticate the sender.
2. Validate the message.
3. Check whether a conversation already exists between the sender and recipient.
4. Create a conversation if one does not exist.
5. Check the idempotency key.
6. Store the message in PostgreSQL.
7. Deliver the new message to the recipient.
8. Return the accepted message to the sender.

For subsequent messages, the client can use the existing `conversationId` instead of `recipientId`.

The server must verify that the sender belongs to the conversation.

### 6.4 Receiving a Message

The server sends:

```json
{
  "type": "message.new",
  "payload": {
    "id": "message_123",
    "conversationId": "conversation_123",
    "senderId": "user_A",
    "content": "Hello!",
    "createdAt": "2026-12-14T12:00:00.000Z"
  }
}
```

### 6.5 Reconnection

When a client reconnects:

1. Re-establish the authenticated WebSocket connection.
2. Fetch messages newer than its last known cursor using HTTP.
3. Resume real-time communication.

This approach keeps message history synchronized without requiring a complex replay system.

---

## 7. API Conventions

### 7.1 Response Format

Application HTTP endpoints should use a consistent response structure.

Successful response:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

Error response:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Resource not found"
  }
}
```

Use appropriate HTTP status codes.

Better Auth endpoints follow their native response format unless explicitly adapted.

Internal error details must never be exposed in production.

### 7.2 Pagination

Message history uses cursor-based pagination.

Example:

```http
GET /api/conversations/:conversationId/messages?cursor=opaque-value&limit=20
```

Response:

```json
{
  "success": true,
  "data": {
    "items": [],
    "nextCursor": "opaque-value"
  },
  "error": null
}
```

### 7.3 Idempotency

Each outgoing message must include a unique `clientMessageId`.

The backend uses this ID to prevent duplicate messages when a client retries a request after a connection problem.

The uniqueness constraint must be enforced at the database level.

---

## 8. Development Rules

These rules must be followed throughout backend development.

### Architecture

1. Use Modular Monolith architecture.
2. Do not introduce microservices in the MVP.
3. Each module owns its own feature area.
4. Keep business logic outside route handlers.
5. Keep the backend independent of client projects.
6. Write maintainable and testable code.

### Database

7. PostgreSQL is the main source of permanent data.
8. Valkey must not store permanent messages.
9. Use Drizzle ORM for database operations.
10. Define proper relationships, constraints, and indexes.
11. Enforce conversation uniqueness at the database level.
12. Store messages in PostgreSQL before delivering them to recipients.

### Authentication & Security

13. Use Better Auth for authentication and session management.
14. Use phone number and OTP authentication.
15. Support Web and Android through one authentication system.
16. Use secure HttpOnly cookies for Web.
17. Use secure device storage for Android.
18. Use Valkey as Better Auth secondary storage.
19. Configure session expiration and automatic updates.
20. Support session listing and revocation.
21. Always enforce authentication and authorization on the backend.
22. Rate-limit sensitive endpoints, especially OTP.
23. Authenticate WebSocket connections.

### Messaging & Real-Time

24. Use WebSockets for sending and receiving messages.
25. Use HTTP for retrieving message history.
26. Use cursor-based pagination.
27. Prevent duplicate messages using idempotency.
28. Maintain reliable message ordering.
29. Create conversations automatically when the first message is sent.
30. Reuse existing conversations between the same participants.
31. Use Valkey Pub/Sub for multi-instance communication when needed.
32. Deleting a conversation must only affect the current user's conversation list.

### Development

33. Use Zod for input validation.
34. Validate environment variables.
35. Export the Hono route type (`AppType`) for type-safe Hono RPC clients.
36. Test and document APIs using Yaak.
37. Keep the Yaak workspace committed in `api/yaak`.
38. Store secrets and configuration in environment variables.
39. Use one consistent error-handling system.
40. Provide health and readiness endpoints.
41. Keep the backend self-contained in the `api` project.

---

## 9. Future Features

The following features are intentionally excluded from the MVP.

| Feature | Status |
|---|---|
| User Search | Future |
| Message Editing | Future |
| Message Deletion | Future |
| Online / Offline Presence | Future |
| Sent Message Status | Future |
| Delivered Message Status | Future |
| Read Message Status | Future |
| Unread Message Count | Future |
| Group Chats | Future |
| Channels | Future |
| Image and File Sharing | Future |
| Voice Messages | Future |
| Voice and Video Calls | Future |
| Push Notifications | Future |
| End-to-End Encryption | Future |
| Multiple Languages | Future |
| Custom Themes | Future |

These features must not increase the scope of the initial MVP.

---

## 10. Development Roadmap

Development will be completed in three main phases.

### Phase 1 — Backend

1. Set up the Bun project.
2. Configure Docker Compose.
3. Set up Hono.
4. Connect PostgreSQL and Valkey.
5. Configure Drizzle ORM.
6. Design database schemas and migrations.
7. Integrate Better Auth.
8. Implement user APIs.
9. Implement conversation management.
10. Implement WebSocket messaging.
11. Implement message history and pagination.
12. Add validation, error handling, and security.
13. Test and document the APIs.

### Phase 2 — Web Application

1. Set up Next.js.
2. Connect to the backend using Hono RPC.
3. Implement authentication.
4. Build user profiles.
5. Build the conversation list.
6. Build the messaging interface.
7. Integrate WebSockets.
8. Handle connection and reconnection.

### Phase 3 — Android Application

1. Set up React Native and Expo.
2. Connect to the backend.
3. Implement authentication.
4. Build the messaging interface.
5. Integrate WebSockets.
6. Implement secure session storage.
7. Handle connection and reconnection.

---

## 11. Project Completion Criteria

The MVP will be considered complete when:

- Users can register and log in using phone number and OTP.
- Users can view and update their profiles.
- Users can start private conversations by sending their first message.
- Existing conversations are reused automatically.
- Messages are stored permanently in PostgreSQL.
- Messages can be sent and received in real time.
- Message history can be retrieved through HTTP.
- Message pagination works correctly.
- Duplicate messages are prevented.
- Users cannot access conversations they do not belong to.
- WebSocket authentication and reconnection work correctly.
- APIs are tested and documented.
- The backend can be deployed and demonstrated.

---

## 12. Final Goal

The goal is to build a complete private messaging platform with a reliable backend, real-time communication, and Web and Android clients.

The project is intended for a software engineering portfolio and should demonstrate practical skills in:

- Backend development
- Database design
- Authentication and security
- System architecture
- WebSocket communication
- API design
- Testing and documentation
- Deployment

The priority is a clean, working, and well-documented product rather than implementing a large number of features.
