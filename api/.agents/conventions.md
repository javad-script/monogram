## General Rules

- All project-owned files must follow this naming convention.
- Use lowercase kebab-case for file names.
- Use the format `feature.section.extension`.
- The `section` identifies the file's responsibility and must be singular (e.g. `service`, `route`, `store`).
- Use PascalCase for classes, components, and types.
- Use camelCase for variables, functions, and instances.
- Use UPPER_SNAKE_CASE for constants.
## File Sections

- `route`: Hono routes. Example: `auth.route.ts` → `authRoute`
- `controller`: Request handlers. Example: `auth.controller.ts` → `loginController`
- `service`: Business logic. Example: `users.service.ts` → `createUser`, `findUserById`
- `middleware`: Hono middleware. Example: `auth.middleware.ts` → `requireAuth`
- `schema`: Drizzle tables and relations. Example: `users.schema.ts` → `usersTable`, `usersRelations`, `User`, `NewUser`
- `validator`: Zod schemas and input types. Example: `users.validator.ts` → `createUserSchema`, `CreateUserInput`
- `constant`: Constants. Example: `auth.constant.ts` → `AUTH_COOKIE_NAME`
- `type`: Shared types. Example: `chat.type.ts` → `Message`, `ChatPreview`
- `util`: Pure utility functions. Example: `date.util.ts` → `formatDate`
- `config`: Configuration. Example: `db.config.ts` → `dbConfig`
- `client`: API, database, or SDK clients. Example: `api.client.ts` → `apiClient`
- `hook`: React hooks. Example: `auth.hook.ts` → `useAuth`, `useLogin`
- `store`: Client-side state. Example: `chat.store.ts` → `useChatStore`
- `component`: React and React Native components. Example: `user-card.component.tsx` → `UserCard`
- `provider`: Context providers. Example: `theme.provider.tsx` → `ThemeProvider`
- `test`: unit, integration, and E2E tests: `users.service.test.ts`
## Agent Instructions

1. Follow this convention when creating new files.
1. If an existing file violates the convention, do not rename or modify it automatically. Report the inconsistency and continue with the requested task.
1. Rename existing files only when explicitly instructed by the user.
1. Some frameworks and libraries require specific file names. Preserve those names when required by the tooling.
