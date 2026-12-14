---
name: release
description: Ship staging to production - prepare and open the "Staging -> Master" PR, then after the user merges it, check the release job, the production deploy and the live site, and bring staging level with master. Use when the user says release, ship to production, "prep to merge to master", "raise the master PR", or says they merged a release PR.
---

# Release staging to production

Claude never merges the PR; the user does. Run part A when asked to prepare a release, part B when the user says the release PR is merged.

## A. Prepare and open the PR

1. `git fetch origin`, then `git log --oneline origin/master..origin/staging`. If the list repeats work already on master (an earlier release was rebase-merged), staging needs a reset to master first: ask before that force-push.
2. Backend first: if a front-end change calls a route or field that is not on the backend's `master` (`../ministry-mapper-be`), say the backend release has to merge first.
3. Run the `tidy` skill on `origin/master..origin/staging` and push its fixes to `staging`.
4. Release notes: if the range has user-visible `feat:` or `fix:` commits and `release-notes/` has no entry for them, say so and ask whether one is wanted (`.claude/rules/release-notes.md`).
5. Expected version: `feat:` → minor, `fix:` → patch, only `chore`/`docs`/`style`/`build`/`ci`/`refactor`/`test` → no new version (the release job still deploys).
6. Open the PR with `gh pr create --base master --head staging --title "Staging -> Master"`. Body: `## Summary` with changes grouped by area and their PR numbers, a line on any backend dependency, `Release notes: …`; then `## Testing`. Wait for CI with `gh pr checks --watch`.
7. Tell the user it is ready and to merge with **Create a merge commit** (a squash would hide the commit types from semantic-release; a rebase leaves staging needing a force-push sync).

## B. After the user merges

1. `gh pr view <n> --json state,mergedAt,mergeCommit`.
2. Release job: `gh run list --branch master --limit 1`, then its semantic-release line (new version or "no relevant changes").
3. Production deploy: in the Coolify MCP, the latest deployment of production "Frontend Assets" (`search_resources` finds it). If it failed, read `get_deployment` with the log summary; a timeout to `deb.debian.org` is the host network, so ask before redeploying.
4. Live site: `curl -s https://ministry-mapper.com/version.json` shows the expected version, then open it with the Playwright MCP and read the console for errors. An old installed copy may need one reload to take the update.
5. Sentry: issues in `ministry-mapper-fe` first seen since the deploy (Sentry MCP `search_issues`). Name any new one.
6. Staging: if `git merge-base --is-ancestor origin/staging origin/master`, fast-forward it with `git push origin origin/master:staging` (no force), so staging shows the released version. If staging already has newer work, leave it.
7. Image scan: once Coolify has scanned the new production image (its `checked_at` is after the deploy), run the `image-scan` skill and name any critical or high finding.
8. Docs: if the release changed something users see, offer the `update-docs` skill.
9. Report: merged commit, version, deploy status, live check, image scan.
