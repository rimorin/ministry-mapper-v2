---
name: release
description: Ship staging to production - prepare and open the "Staging -> Master" PR, then after the user merges it, check the release job, the production deploy and the live site, and bring staging level with master. Use when the user says release, ship to production, "prep to merge to master", "raise the master PR", says they merged a release PR, or asks to clean up, fold, combine or consolidate the commits on staging or in a release PR.
---

# Release staging to production

Claude never merges the PR; the user does. Run part A when asked to prepare a release, part B when the user says the release PR is merged.

## A. Prepare and open the PR

1. `git fetch origin`, then `git log --oneline origin/master..origin/staging`. If the list repeats work already on master (an earlier release was rebase-merged), staging needs a reset to master first: ask before that force-push.
2. Backend first: if a front-end change calls a route or field that is not on the backend's `master` (`../ministry-mapper-be`), say the backend release has to merge first.
3. Run the `tidy` skill on `origin/master..origin/staging` and commit its fixes without pushing; step 5 pushes them.
4. Release notes: if the range has user-visible `feat:` or `fix:` commits and `release-notes/` has no entry for them, say so and ask whether one is wanted (`.claude/rules/release-notes.md`).
5. Fold the commits (section below), so the PR lists finished work, not the steps to it.
6. Expected version: `feat:` → minor, `fix:` → patch, only `chore`/`docs`/`style`/`build`/`ci`/`refactor`/`test` → no new version (the release job still deploys).
7. Open the PR with `gh pr create --base master --head staging --title "Staging -> Master"`. Body: `## Summary` with changes grouped by area and their PR numbers, a line on any backend dependency, `Release notes: …`; then `## Testing`. Wait for CI with `gh pr checks --watch`.
8. Tell the user it is ready and to merge with **Create a merge commit** (a squash would hide the commit types from semantic-release; a rebase leaves staging needing a force-push sync).

## Fold the commits

Also used on its own when the user asks to clean up, fold or consolidate the commits, with or without an open PR.

Aim for one commit per feature or fix a user would name, not one per step. The 2027-01-01 release went from 10 commits to 2: `feat: invite a member by email and sign in with an emailed code` and `chore: release notes for codes and invites, and make older apps update`.

- Fold together: a feature with its follow-up fixes, refactors, tests and wording, and small fixes to the same screen or area. A fix for something not yet on `master` always folds into the commit that introduced it, or the changelog lists a bug nobody had.
- Keep apart: unrelated fixes, dependency upgrades, one `chore:` for the release notes and `minVersion`, and one `chore:` for Claude config.
- Type: the strongest in the group (`feat` over `fix` over the rest, keeping any `!`), so the version stays right. Subject: what the user gets, in plain words. Body: a few short bullets for a feature, nothing when the subject says it all.

1. Start on `staging` with a clean tree and `origin/staging` merged in. Note three hashes: `<tip>` (`git rev-parse staging`), `<pushed>` (`git rev-parse origin/staging`) and `<base>` (`git merge-base origin/master staging`). Note merged PR numbers for the PR body, as their merge commits go.
2. List the work with `git log --reverse --no-merges --oneline <base>..<tip>` and group it. If nothing folds, push any local commits and stop here.
3. `git switch -c fold <base>`, then for each group `git cherry-pick -n <hashes, oldest first>` and `git commit`. If a pick conflicts, the order is wrong: regroup rather than resolving by hand.
4. `git diff --stat <tip> fold` must print nothing.
5. Show the user the new commits with the old ones each replaces, and ask once for the force-push. If they say no, go back to `staging`, delete `fold` and push as normal.
6. `git switch -C staging`, `git branch -d fold`, `git push --force-with-lease=staging:<pushed> origin staging`. The old commits stay in the reflog, so no backup branch. Never fold anything already on `master`.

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
