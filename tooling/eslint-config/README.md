# @repo/eslint-config

Shared ESLint flat configs, built with ESLint's `defineConfig`:

| Export                        | For                                     |
| ----------------------------- | --------------------------------------- |
| `@repo/eslint-config/base`    | TypeScript packages without React       |
| `@repo/eslint-config/react`   | React packages (`ui`, `storage`, email) |
| `@repo/eslint-config/next-js` | Next.js apps                            |

Each package has a one-line `eslint.config.js` that exports the matching `config` (`nextJsConfig` for apps). Add package-specific overrides there, after the shared config — see `packages/ui/eslint.config.js`.

typescript-eslint needs the classic TypeScript compiler API (its `typescript` peer is `<6.1.0`), so this package depends on the TypeScript 6 compatibility package (`catalog:ts-eslint` in `pnpm-workspace.yaml`). Workspace `typescript` stays on 7 for `tsc`. typescript-eslint's experimental tsgo backend still needs TypeScript 6 alongside 7.1, so the TS 6 pin goes away only once typescript-eslint's `typescript` peer accepts 7.
