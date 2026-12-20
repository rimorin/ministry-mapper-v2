---
name: verify
description: Prove a front-end change works before calling it done. Runs the type check, lint, tests and build, then opens the changed screen in a real browser. Use after finishing a feature or fix, before committing or pushing, or when the user asks to verify, check or prove that a change works.
---

# Verify a change

Run from the repo root. Stop at the first failure, fix the cause (never weaken a test or a rule to get a pass), and rerun that step.

## 1. Static checks

1. `npm run typecheck`: `vite build` doesn't type-check, so run it before pushing rather than waiting for CI (about 1 s).
2. `npm run lint`
3. `npx vitest run <changed files or their folders>`, then the full `npm test` before a push.
4. `npm run build` only when the change touches `vite.config.js`, imports or lazy chunks, the PWA, env vars or `scripts/`.

## 2. Browser check (any change a user can see)

1. In a fresh worktree, run `npm ci` first if `node_modules` is missing.
2. The dev server talks to the local backend (`VITE_POCKETBASE_URL=http://localhost:8090`). If `curl -sf http://localhost:8090/api/health` fails, start `../ministry-mapper-be/scripts/start.sh` in the background from that folder. Don't repoint `.env` at staging or production.
3. Start `npm start` in the background, unless this session already has one running: reuse it. Vite serves on port 3000, or the next free port if another worktree holds it. Read the URL from its output.
4. Use the Playwright MCP tools (`mcp__playwright__*`) to open the screen the change affects, perform the interaction, take a screenshot and read the console for errors.
   - The MCP runs `--isolated`: every session starts signed out. Sign in as a made-up "Riverside" account, never a real congregation: `node .claude/skills/update-docs/scripts/seed.mjs` creates it if missing and prints two share links for publisher map pages; `node .claude/skills/update-docs/scripts/auth.mjs daniel.lim@example.com` prints the `pocketbase_auth` value to set in `localStorage` before a reload. Other roles: `sarah.wong` (conductor), `joshua.tan` (publisher with My Maps), `ruth.ng` (read only).
   - Save screenshots and `browser_run_code_unsafe` scripts under `.playwright-mcp/` (gitignored), the MCP's only writable folder; the scratchpad is refused.
   - Changes to layout, styles, dialogs or copy: run the `ux-check` skill for the phone, desktop, dark-mode and long-language screenshots and the UI review.
5. Device check, on top of Playwright: when the change touches the software keyboard, text input, sheets and dialogs with fields, viewport height, safe areas, touch or the PWA, or fixes a bug reported on a phone, run it on the Android emulator and the iOS simulator as `devices.md` describes. Size the device like the reporter's phone, reproduce the bug on the old code first, then confirm the fix.
6. Stop the dev server and any backend you started once the session's work is done, not after each check.

## 3. Report

Say what ran and its result, show the screenshot or console evidence, and name anything you could not verify and why. Never report a change as verified when a step was skipped.
