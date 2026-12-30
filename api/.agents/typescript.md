# TypeScript Rules

All TypeScript code must prioritize strict type safety, explicit domain boundaries, and zero silent `any` leaks.

## General Rules

- Keep `strict: true` enabled in `tsconfig.json`.
- Use Biome as the default linter and formatter; avoid adopting the Ultracite preset unless explicitly requested by the project.
- Prefer `type` for unions, intersections, mapped/conditional types, and function signatures; use `interface` only for extendable public contracts or declaration merging.
- Use `unknown` instead of `any` at external/untrusted boundaries, then narrow explicitly.
- Prefer `satisfies` to validate object literals against a contract without widening inferred types.
- Use `import type` for type-only imports so bundler/transpiler output stays clean.
- Avoid non-null assertions (`!`) unless guarded by a prior invariant check or comment explaining why.
- Prefer `as const` and discriminated unions over enums for runtime-safe state modeling.

## Naming & Symbols

- Types, interfaces, and type aliases: `PascalCase` (e.g., `Result`, `AuthSession`, `CreateUserInput`).
- Generic type parameters: descriptive `PascalCase` names when non-trivial (e.g., `TData`, `TError`), or single uppercase letters only in compact utility helpers.
- Type guards and assertion predicates: `is*` / `assert*` (e.g., `isApiError`, `assertNonEmpty`).
- Branded/nominal IDs: `PascalCase` with semantic suffix (e.g., `UserId`, `RoomId`).

## Patterns & Examples

- **biome**: Keep formatting and lint rules aligned with `biome.json` -> `biome check`
- **zod**: Infer input/output types from schemas instead of duplicating them -> `z.infer<typeof createUserSchema>`
- **drizzle**: Derive row/insert types from schema definitions -> `typeof usersTable.$inferSelect`, `typeof usersTable.$inferInsert`
- **hono**: Share RPC/context types cleanly across boundaries -> `AppType`, `hc<AppType>`
- **discriminated union**: Model async/domain states explicitly -> `{ status: 'idle' } | { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; error: E }`
- **narrowing**: Exhaustive checks with `never` -> `const _exhaustive: never = value`
- **utility types**: Compose rather than hand-roll -> `Pick`, `Omit`, `Record`, `Extract`, `NonNullable`

## Agent Instructions

- Do not silence compiler or Biome errors with `@ts-ignore`, `@ts-expect-error`, or `biome-ignore` without an explicit reason and scope.
- Do not reintroduce Ultracite rules or rewrite `biome.json` presets unless explicitly instructed.
- Preserve existing generics and public signatures unless a refactor is requested.
- Prefer narrowing and schema validation over blind type assertions (`as`).
