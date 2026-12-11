import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import { fixupConfigRules } from "@eslint/compat";

const eslintConfig = defineConfig([
  // Bridge older plugin APIs while preserving the Next.js rule configuration.
  ...fixupConfigRules(nextVitals),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "studio/node_modules/**",
    "studio/dist/**",
    "studio/.sanity/**",
    "backups/**",
  ]),
]);

export default eslintConfig;
