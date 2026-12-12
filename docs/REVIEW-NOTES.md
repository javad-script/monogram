# Review Notes

## A. Changes in v0.3 (no-monorepo revision)
| Change | Files |
|--------|-------|
| Removed the monorepo: no Bun workspaces, no `apps/` or `packages/`. Structure is now `api/`, `web/`, `mobile/` as independent projects | 01 §2.4, §2.5, §3 |
| Removed shared packages (`api-client`, `validators`, `shared`, `config`). Clients define their own form schemas; the API exports `AppType` for Hono RPC | 01 §2.5, 03, 04 |
| Roadmap step "Set up monorepo and workspaces" replaced with per-project setup steps | 01 §3 |
| Aligned the stack with the code: Zod (was Valibot), Yaak (was Bruno) | 01, 02, 03, 04, 05 |
| Aligned conventions with the code: `{ success, data, error }` response envelope; health at `/api/health` | 02 §4.6, 05 |
| Added tooling and git workflow (Biome/Ultracite, lefthook, commitlint, `type: subject` commits) | 01 §2.5, 05 §6 |
| Added rule: each project is self-contained and imports nothing from the others | 02, 03, 04 |

## A2. Fixed in v0.2
| Issue in original | Fix |
|-------------------|-----|
| Numbered lists all rendered as `1. 1. 1.` and rules numbering restarted/jumped (6, 11, 22, 29) | Proper sequential numbering |
| Section numbers skipped 5 (jumped 4 → 6); headings used numbers inconsistently across files | Files renumbered 01–06; new file 05 fills the gap |
| Roadmap said "Redis-based session storage" while the rest used Valkey | Changed to Valkey-backed |
| MVP and post-MVP lists lived in separate files with no link | Merged into 06-scope |
| Tests, documentation, and deployment were goals with no definition | Added 05-testing-and-deployment (proposed) |
| No error format, pagination shape, or WebSocket event definitions | Added as *proposed* conventions in 02-backend |
| "Prevent duplicate conversations" was only a rule | Now requires a database-level constraint |
| Acceptance criteria were plain bullets | Converted to a checklist, grouped |

## B. Open decisions (please confirm)
1. **`GET /api/auth/me` vs `GET /api/users/me`** overlap. Better Auth already exposes a get-session endpoint; consider dropping `/auth/me` and keeping `/users/me` for profile data.
2. **Custom auth routes vs Better Auth defaults.** `sign-out-all`, `revoke-session`, and `sessions` may map to Better Auth built-ins (`list-sessions`, `revoke-session`, `revoke-other-sessions`). Align the table with the real endpoint names after configuring the plugin.
3. **Android credential transport.** Better Auth is cookie-oriented; Android typically needs the bearer-token approach. Decide how the credential is sent (header vs. cookie handling) and document it in 02 §2.5.
4. **Route ordering conflict.** `GET /api/conversations/unread-count` can collide with `/api/conversations/:conversationId`. Either register the static route first or move it to `/api/unread-count`.
5. **Web ↔ API origin.** If Next.js and the API are on different origins, HttpOnly cookies need correct `SameSite`, CORS, and CSRF handling. Same-site subdomains or a Next.js proxy simplify this.
6. **WebSocket authentication per client.** Cookies authenticate the web socket automatically; Android needs a header or a short-lived ticket. Decide one approach.
7. **Delivered semantics.** Define precisely: "Delivered" = recipient's client acknowledged receipt over WebSocket? Who sends the acknowledgment?
8. **Edit/delete rules.** Time limit for editing? Is delete "for me" or "for everyone"? Soft-delete or hard-delete in PostgreSQL?
9. **Presence model.** Multiple devices per user: online if any session is connected? Define the heartbeat TTL in Valkey.
10. **OTP specifics.** Code length, validity period, resend cooldown, attempt limits, and the SMS provider (or a mock for the demo).
11. **Phone number format.** Normalize to E.164; decide on supported countries.
12. **Data model.** No schema is specified yet. Recommended next deliverable: an ERD (users, conversations, conversation_participants, messages, message_receipts).
13. **Hono RPC in React Native.** Marked "where compatible"; verify early with a spike.

14. **How `AppType` reaches the clients (new).** Without a workspace, `web` and `mobile` need the API's route type some other way. Options: generate and copy `.d.ts` files from `api`, publish a private type-only package, or use a git dependency. Pick one before building the clients. Hono RPC in `mobile` still needs the spike from B13.
15. **Session storage vs the current code (new).** The spec says sessions live in Valkey (secondary storage) and not in PostgreSQL, but the current `api` code defines a `session` table in PostgreSQL and has no Valkey yet. Either update the code to use Valkey or change the spec.
16. **OTP values now exist in code (new).** The code uses 6-digit codes, 3 attempts, a 120 s resend limit, and accepts only Iranian mobile numbers in `09XXXXXXXXX` form, and it delivers codes through an SMS webhook. This partly answers B10 and B11. Confirm these values, then move them into 02. B11 (E.164) conflicts with the current local format.
17. **One git repository or three? (new).** The projects are independent, but they currently sit in one folder with one `.git`. Decide whether to keep one repository (hooks and CI at the root) or split them.

## C. Suggested next steps
1. Resolve items B1–B6 and B14–B15 (they affect the first code written).
2. Draft the database schema and ERD.
3. Finalize the WebSocket event contract.
