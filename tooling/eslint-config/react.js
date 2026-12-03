import eslintReact from "@eslint-react/eslint-plugin"
import pluginReactHooks from "eslint-plugin-react-hooks"
import { defineConfig } from "eslint/config"
import globals from "globals"

import { baseConfig, prettierConfig } from "./base.js"

/**
 * `eslint-plugin-react-hooks` is the React Compiler's own linter, so it owns
 * the hook rules. These are `@eslint-react`'s copies of the same rules.
 */
const reactHooksRules = [
  "error-boundaries",
  "exhaustive-deps",
  "purity",
  "rules-of-hooks",
  "set-state-in-effect",
  "set-state-in-render",
  "static-components",
  "unsupported-syntax",
  "use-memo",
]

export const reactConfig = defineConfig(
  eslintReact.configs["recommended-typescript"],
  {
    name: "repo/react-overrides",
    languageOptions: { globals: globals.browser },
    rules: Object.fromEntries(
      reactHooksRules.map((rule) => [`@eslint-react/${rule}`, "off"])
    ),
  },
  pluginReactHooks.configs.flat.recommended,
  {
    name: "repo/node-scripts",
    files: ["scripts/**/*.{js,mjs,cjs}"],
    languageOptions: { globals: globals.node },
  }
)

export const config = defineConfig(baseConfig, reactConfig, prettierConfig)
