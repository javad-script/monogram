# Naming Convention

File naming by section, with the contents and typical exports for each suffix.

| Sect | File example | Contains | Export examples |
|---|---|---|---|
| route | `auth.route.ts` | Hono routes | `authRoute` |
| controller | `auth.controller.ts` | Request handlers | `loginController` |
| service | `users.service.ts` | Business logic | `createUser`, `findUserById` |
| middleware | `auth.middleware.ts` | Hono middleware | `requireAuth` |
| schema | `users.schema.ts` | Drizzle tables and relations | `users`, `usersRelations`, `User`, `NewUser` |
| validator | `users.validator.ts` | Zod schemas and input types | `createUserSchema`, `CreateUserInput` |
| constant | `auth.constant.ts` | Constants | `AUTH_COOKIE_NAME` |
| type | `chat.type.ts` | Shared types | `Message`, `ChatPreview` |
| util | `date.util.ts` | Pure helpers | `formatDate` |
| config | `db.config.ts` | Configuration | `dbConfig` |
| client | `api.client.ts` | API, DB or SDK clients | `apiClient` |
| hook | `auth.hook.ts` | React hooks | `useAuth`, `useLogin` |
| store | `chat.store.ts` | Client state | `useChatStore` |
| component | `user-card.component.tsx` | React / React Native UI | `UserCard` |
| provider | `theme.provider.tsx` | Context providers | `ThemeProvider` |
| test | `users.service.test.ts` | Tests (extra suffix) | `describe("createUser")` |

Notes:
- `test` is an extra suffix appended to the file being tested (e.g. `users.service.test.ts`).
- Multi-word component names use kebab-case before `.component.tsx` and PascalCase for the exported component.
