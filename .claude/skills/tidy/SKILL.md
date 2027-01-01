---
name: tidy
description: Clean up finished work before it ships - simplify, strip AI slop and needless comments, remove dead code and redundancy, then review. Use when the user asks to clean up, tidy, polish, simplify, "remove AI slop" or "remove dead code", and before a staging to master PR.
---

# Tidy finished work

Scope: the user's target if they named one (a feature, files, a PR); otherwise the current branch against its base (`git diff origin/staging...HEAD` plus uncommitted changes), or `origin/master..origin/staging` when preparing a release. Only touch code in that scope; mention pre-existing problems outside it instead of fixing them.

## 1. Simplify
Run the `simplify` skill on the scope and keep what it applies.

## 2. Remove AI slop
Read every changed hunk and remove:
- Comments that restate the code, narrate the change ("now we…", "added for…", "fixed…"), or explain what a name already says. Keep only the constraint the code cannot show (CLAUDE.md's comment rule).
- Defensive code for impossible states: null checks on values the types guarantee, `try/catch` that only rethrows or logs, fallbacks no caller can reach. Errors already go through `runAction`, `isAbortError` and `ignoreAbort`.
- Speculative shape: options, params, flags or helpers with one caller and no request behind them; wrappers that only rename; constants used once.
- Re-implemented helpers: use `callFunction`, `resolveLocalized`, `cn`, `PB_FIELDS`, the motion variants in `src/lib/motion.ts`, existing hooks.
- `useMemo`, `useCallback`, `React.memo` without a measured reason (the React Compiler handles it).
- Leftovers: `console.log`, TODOs, commented-out code, test scaffolding, unused test helpers.
- Wordy UI text: shorten the English string and its seven translations together.

## 3. Remove dead code and redundancy
- Exports, props, types, hooks, CSS classes and i18n keys the scope made unused. An i18n key leaves all eight locale files (`src/i18n/locales.test.ts` checks they match).
- Two code paths doing the same job: keep one.
- Tests that only covered removed code.
Check each removal with a search (`grep -rn`) before deleting.

## 4. Check
Run `npm run typecheck`, `npm run lint` and the tests for the touched folders, then the `code-review` skill at medium on the scope, and fix what it confirms.

## 5. Report
A short list by file: what was removed or simplified, and lines saved. Commit as `refactor:` (or fold into the work's own commit when it isn't pushed yet). During `/release`, commit but don't push: its fold step takes the clean-up in. Rewriting pushed history needs a force-push: ask first.
