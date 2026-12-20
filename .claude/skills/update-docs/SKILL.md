---
name: update-docs
description: Bring the docs site (../ministry-mapper-doc, doc.ministry-mapper.com) up to date with production - check every page against the code, retake screenshots with Playwright on a made-up congregation, build strictly and push. Use when the user asks to update, refresh or review the docs or their screenshots, and after a release that changed something users see.
---

# Update the docs site

The docs repo is `../ministry-mapper-doc` (MkDocs Material; pages in `docs/`, screenshots in `docs/assets/screenshots/`, styling in `docs/stylesheets/extra.css`). Pushing to its `main` publishes at once: the `ci` workflow runs `mkdocs gh-deploy`. The site is **doc.ministry-mapper.com**; `docs.` is a dead name.

## 1. Scope

- Document **production**: frontend and backend `origin/master`. Staging-only work waits for its release. Ask if the user wants otherwise.
- Find what changed: `git log --no-merges <last docs version tag>..origin/master` (the version the docs name is in the README) and `release-notes/RELEASE_NOTES.md`.

## 2. Production checkout

The dev server on 3000 is the user's; leave it. In the scratchpad:

```bash
git worktree add --detach $S/fe-master origin/master && cp .env $S/fe-master/ && (cd $S/fe-master && npm ci)
git -C ../ministry-mapper-be worktree add --detach $S/be-master origin/master   # read-only source for page checks
(cd $S/fe-master && npx vite --port 3001 --strictPort)                           # background
```

The local backend (`curl -sf localhost:8090/api/health`) holds a copy of real data. **Never screenshot a real congregation.** Use only "Riverside" (code `demo`):

- `node .claude/skills/update-docs/scripts/seed.mjs` creates it if missing (7 members, groups, 3 territories, 6 maps with mixed statuses, one block past 90%) and prints two fresh share links.
- Sign-in: `node .claude/skills/update-docs/scripts/auth.mjs daniel.lim@example.com` prints the `pocketbase_auth` value. Set it in `localStorage` on `localhost:3001` and reload. Accounts: `daniel.lim` (admin), `sarah.wong` (conductor), `joshua.tan` (publisher with My Maps), `ruth.ng` (read only), all `@example.com`. The scripts mint tokens from the local database because the superuser login needs MFA and the demo emails have no inbox.

## 3. Screenshots

Playwright MCP, mostly through `browser_run_code_unsafe`:

- Files must save under this repo's `.playwright-mcp/` (the only allowed root, gitignored); copy finished ones into the docs repo.
- Nothing persists between `run_code` calls (`globalThis`, contexts), and `require`/`import` are unavailable: do each flow in one call.
- Desktop admin screens: 1280×800. Phone screens: a new context `{ viewport: 390×844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }`; open share links (`/map/<id>`) in a fresh context so they load signed out. Dark mode: `colorScheme: "dark"` on the context.
- Before each shot hide the `[aria-label="dev environment"]` badge. Crop dialogs to their `[role="dialog"]` box plus 16 px so they are not mostly blurred backdrop.
- Keep the existing file names when a screen still exists; every image in the folder is referenced by a page and nothing else is. Review each shot (contact sheets with PIL save time) before using it.
- Numbered markers: `admin_dashboard.png` (1 sidebar, 2 header, 3 map name) and `map_row_buttons.png` (1–6 on Personal to Address, cropped from the same screen) match the numbered lists in `give-out-maps.md`. Before the shot, add 24 px `position: fixed` circles to the page: fill `#e5484d`, white bold number, 2 px white ring, on empty space or a button's top-left corner (never the app's own black count badges). Take both at `deviceScaleFactor: 2` and scale `admin_dashboard.png` down to 1280×800.
- Place a marker on a heading by measuring its text with a DOM `Range`: the heading's own box spans the full width.
- Sign-in and sign-up shots must show **Continue with Apple**. The local backend lists only Google, so add Apple to the `/api/collections/users/auth-methods` reply with `context.route` before loading the page.
- `assistant_answer.png` and `assistant_card.png` are real replies from the local assistant (it needs the backend's OpenAI key): on T01 open the panel from the sidebar, ask "Which maps in T01 have the most homes not done?" and "Pin on 101 Garden Avenue: use the side gate", wait until the text stops changing, and crop the panel from the question down. Never confirm the card.
- Retake a shot only when its screen changed. The **Next** button shows past 90% or with a filter on; Map View pins need address coordinates.

## 3a. Intro video

The home page plays `docs/assets/intro.mp4` (poster `intro-poster.jpg`): a one-minute phone tour of Riverside, from the sidebar's **Congregation** menu through territories, Map View, Directions, an address update seen on two phones, and sharing by link and to Joshua's My Maps. Record it again when any of those screens changed; the scenes and captions are in `scripts/intro-record.js`.

1. With the production checkout on 3001, run `node .claude/skills/update-docs/scripts/intro-prep.mjs`. It resets Riverside's links and house 18 on Garden Avenue 2-40, signs in Daniel and Joshua, and writes `.playwright-mcp/intro/run.js`.
2. Run `browser_run_code_unsafe` with `filename: ".playwright-mcp/intro/run.js"` (about 90 s). It writes `.playwright-mcp/intro/raw.webm`.
3. Encode and copy:
   ```bash
   cd .playwright-mcp/intro
   ffmpeg -y -i raw.webm -vf "scale=720:1280:flags=lanczos,fps=30" -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart -an intro.mp4
   ffmpeg -y -ss 5.6 -i raw.webm -frames:v 1 -vf scale=720:-1:flags=lanczos -q:v 3 intro.jpg
   cp intro.mp4 ../../../ministry-mapper-doc/docs/assets/intro.mp4
   cp intro.jpg ../../../ministry-mapper-doc/docs/assets/intro-poster.jpg
   ```
4. Review a contact sheet of frames every 2 s: every tap lands, each caption matches its screen, and the poster shows the three opening lines.

## 4. Pages

Check the Mapper Assistant page against the backend's `internal/assistant/guide.go` and `policy.go` on `origin/master` (the docs CLAUDE.md says how). Diagrams come from `tools/diagrams.py` in the docs repo; change a diagram there and run it. The requirements live in `../ministry-mapper-doc/CLAUDE.md`. Read it first; it holds the quality bar, the look and the safety rules. Agents run from this repo and do not load that file, so give every agent its **Requirements** section word for word.

Splitting the work across agents in parallel works: technical (architecture, data models), deployment (deployment, backend setup, self-hosting), setup and reference (frontend setup, getting started, FAQ, legal), and the user guide pages (`docs/user-guide/`) with features and home. Give each the scope, the Requirements section and the screenshot list.

## 5. Check and publish

1. `cd ../ministry-mapper-doc && NO_MKDOCS_2_WARNING=1 mkdocs/bin/mkdocs build --strict -d $S/site-out` (the repo's `mkdocs/` folder is a venv; `site/` is not committed).
2. Read every changed page top to bottom as a newcomer would, and fix it until every requirement holds: cut anything a reader would skip, split any step that holds two actions, and check `wc -l docs/*.md docs/user-guide/*.md` against the limits.
3. Serve `$S/site-out` and look at the home page, a user guide page and a technical page in light, dark and at phone width: nothing cramped, cut off or misaligned, and screenshots sharp and framed.
4. Commit straight to `main` with a `docs:` message, push, `gh run watch` the `ci` run, wait for the "pages build and deployment" run it starts, and check the live page with `curl "<url>?v=$RANDOM"`: the site caches for 10 minutes, so a plain request or a browser can show the old version. If the user still sees the old version, it is their cache: tell them to hard refresh.
5. Clean up: stop the servers, `git worktree remove` both checkouts. Leave the Riverside data for next time.
