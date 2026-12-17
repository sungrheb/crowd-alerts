import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Agent skills are vendored copies managed by skills-lock.json, and
    // .claude/worktrees holds duplicate checkouts of this app.
    ".claude/**",
    ".agents/**",
    // Deno 런타임으로 배포되는 Edge Function 진입점은 Next 설정으로 검사하지 않는다.
    "supabase/functions/collect/**",
    "supabase/functions/sync-holidays/**",
    "supabase/functions/notify/**",
  ]),
]);

export default eslintConfig;
