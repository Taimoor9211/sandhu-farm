import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";

export default defineConfig([
  globalIgnores(["dist/**"]),
  {
    files: ["**/*.{js,jsx}"],
    extends: [js.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      "no-unused-vars": ["error", { ignoreRestSiblings: true, argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" }],
      "no-empty": ["error", { allowEmptyCatch: true }],
      // a few helpers set a starting value on purpose before branching
      "no-useless-assignment": "off",
      // dialogs reset their form when they open, and data hooks start a load when their inputs change
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    files: ["vite.config.js", "eslint.config.js", "api/**/*.js"],
    languageOptions: { globals: globals.node },
  },
]);
