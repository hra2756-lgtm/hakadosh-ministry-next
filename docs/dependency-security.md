# Release dependency updates

The December 2026 security update uses [Next.js 16.5.2](https://github.com/vercel/next.js/releases/tag/v16.5.2)
and the matching Next.js ESLint configuration. The root lockfile updates the
development dependency [semver to 6.3.2](https://github.com/advisories/GHSA-rfgr-cjwv-66j6).
Check upstream release notes as well as npm audit when reviewing updates.

The website uses the standard Next.js Core Web Vitals rules with ESLint 10.
The Next.js configuration handles the older React and import plugin APIs.
Keep the diagnostic checks in `scripts/eslint-compat.test.mjs` while the plugins'
peer dependency ranges lag behind ESLint. TypeScript ESLint 8.76.0 accepts
minimatch 11 directly, so the website no longer overrides that dependency.
Studio maintains its own lockfile and overrides.

Both GitHub jobs use Node.js 24. Verify a clean install, lint, production builds,
feature tests and `npm run security:audit` in the relevant project. The editor
tests use simulated model responses and require no access to a local AI server.
