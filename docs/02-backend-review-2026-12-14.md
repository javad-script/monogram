# Backend spec simplification review - 2026-12-14

Reviewed `docs/02-backend.md` (563 lines, commit `ee3ffb9`) against the code in `api/src` at commit `47f679f` plus the current working tree. The plan was not changed. No earlier review documents exist, so nothing is being re-proposed from a previous round.

## Summary

| ID | Name | What goes away | Priority |
|---|---|---|---|
| S1 | Two profile-update endpoints | 1 route row, 1 future handler | Owner decision |
| S2 | Alternate `message.send` payload | 1 request shape, 1 server branch and its tests | High |
| S3 | Envelope carve-out that the code does not honor | 1 contradictory sentence | High |
| S4 | Session storage asserted twice | 1 duplicated rule | Low |

## Findings

### S1 - Two profile-update endpoints

**In the plan:** [§5.1 Authentication & Sessions](#51-authentication--sessions) lists `POST /api/auth/update-user`, and [§5.2 Users](#52-users) lists `PATCH /api/users/me`. [§3.1 Users](#31-users) asks for "Update own profile" once.

**Why it is redundant:** Both rows describe the same operation for the same caller. The committed Yaak request `api/yaak/yaak.rq_sTWCEdZJFS.yaml` already updates the profile through `/api/auth/update-user`, so a second application route would need its own handler, validation and tests for behavior Better Auth already provides.

**Proposal:** Keep `POST /api/auth/update-user` as the single profile-update path; remove the `PATCH /api/users/me` row from §5.2 and keep only `GET /api/users/me` and `GET /api/users/:userId`.

**What goes away:** 1 endpoint row, 1 planned handler, 1 validation schema, its tests.

**Price:** A future profile update that needs app-specific rules (approval, uniqueness checks beyond the schema) would have to add a route then. No protection is lost today. This is the owner's call because it fixes a public contract.

### S2 - Alternate `message.send` payload

**In the plan:** [§6.3 Sending a Message](#63-sending-a-message): "For subsequent messages, the client can use the existing `conversationId` instead of `recipientId`."

**Why it is redundant:** Steps 3-4 of the same section already make the server resolve or create the conversation from `recipientId`, and [§3.2 Conversations](#32-conversations) says existing conversations are reused automatically. The second shape asks the client to reproduce a decision the server already makes, so every send needs a branch and two validation paths for one outcome.

**Proposal:** Send `recipientId` on every `message.send`. Keep `conversationId` only in the server-to-client `message.new` payload defined in [§6.4 Receiving a Message](#64-receiving-a-message).

**What goes away:** 1 request shape, 1 server branch, 1 validation variant, the tests for that variant.

**Price:** None functionally. Clients that want to display a conversation id already get it from the history endpoint and from `message.new`.

### S3 - Envelope carve-out that the code does not honor

**In the plan:** [§7.1 Response Format](#71-response-format): "Better Auth endpoints follow their native response format unless explicitly adapted."

**Why it is redundant:** `api/src/modules/auth/auth.route.ts` sends every `/api/auth/*` response through `wrapAuthResponse`, which converts JSON bodies to `{ success, data, error }` while preserving cookies. The carve-out describes a state the code never had, so it invites clients to parse two formats.

**Proposal:** Replace the sentence with "Better Auth responses are wrapped in the same envelope; `wrapAuthResponse` preserves `Set-Cookie` headers." Keep the "internal errors are hidden in production" sentence that follows it.

**What goes away:** 1 misleading sentence, 1 client-side parsing branch that the sentence would otherwise justify.

**Price:** None if the spec follows the code. If the team actually wants native Better Auth responses, that is a code change and belongs in a separate decision.

### S4 - Session storage asserted twice

**In the plan:** [§2.2 Session Storage](#22-session-storage) says Valkey holds active sessions through secondary storage and that session records will not be stored in PostgreSQL. [§8 Development Rules](#8-development-rules) rule 18 says "Use Valkey as Better Auth secondary storage."

**Why it is redundant:** Rule 18 restates §2.2 without adding a check, a constraint or a test. The code already removes the `session` table and passes `storeSessionInDatabase: false`.

**Proposal:** Delete rule 18. Renumber rules 19-41, or replace it with a pointer to §2.2 if the numbered list must be read standalone.

**What goes away:** 1 rule, 1 duplicated assertion.

**Price:** Slightly less discoverability for readers who open only §8; a pointer covers that.

## Minor items

- Pub/Sub is stated in both [§3.4 Real-Time Communication](#34-real-time-communication) and rule 31 of [§8 Development Rules](#8-development-rules); one sentence would do.
- [§10 Phase 1](#phase-1--backend) step 12 ("Add validation, error handling, and security") repeats [§2.6 Security Requirements](#26-security-requirements) and rules 13-23, 33-34 of §8. The phase list could say "apply §2.6 and §8 rules 13-23, 33-34".
- [§4 Database Design](#4-database-design) says the exact schema "will be defined during implementation" while rules 11-12 already fix two constraints. Worth one sentence naming those constraints so the reader knows they are decided.
- "These values are configurable" in [§2.4 Session Lifetime](#24-session-lifetime) has no config location. Name `session.expiresIn` and `session.updateAge` in `api/src/lib/auth.ts`.

## Contradictions

- [§7.1 Response Format](#71-response-format) says Better Auth keeps its native format; `wrapAuthResponse` wraps every auth response. Covered by S3.
- [§5.2 Users](#52-users) offers `PATCH /api/users/me` while the committed Yaak workspace uses `POST /api/auth/update-user`; both are described as updating the profile. Covered by S1.

## Net effect

Across S1-S4: 1 endpoint row, 1 request shape, 1 server branch, 1 rule and 2 contradictory sentences can disappear without removing a stated capability. No persisted format, session token shape, field name or public wire contract is touched by S2-S4; S1 is the one finding that fixes a public contract and needs the owner's decision.
