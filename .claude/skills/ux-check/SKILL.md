---
name: ux-check
description: Review a UI change in a real browser - screenshot each affected screen on phone and desktop, light and dark, and in a long-text language, then judge layout, colour, copy and interaction against the app's UI rules. Use after changing anything a user sees (components, layout, styles, dialogs, copy), from verify's browser step, or when the user asks for a UI, UX, design or visual check.
---

# UX check

Setup is verify's browser step (`.claude/skills/verify/SKILL.md` §2, items 1–4): local backend up, `npm start` in the background, signed in as a Riverside account, files saved under `.playwright-mcp/`.

## 1. Pick the screens

From the diff, list each screen and state the change shows up in: the page, the open dialog or sheet, the empty, loading and error states, and the longest real content (a long territory or map name, many addresses). Skip states the change can't reach.

## 2. Screenshot matrix

For each screen and state, with `mcp__playwright__*`:

| Run | Viewport | Theme | Language |
|---|---|---|---|
| a | 390×844 | light | en |
| b | 390×844 | dark | en |
| c | 1280×800 | light | en |
| d | 390×844 | light | ta |

- Viewport: `browser_resize`. Phone width decides `ListPanel` (sheet vs dialog) and `ResponsiveDialog` (drawer vs dialog), so reopen the dialog after resizing.
- Theme: `browser_emulate_media` with `colorScheme`. This works while the stored `mm-theme` is `"system"` (the default); if the app was switched to light or dark, set `localStorage.setItem("mm-theme", JSON.stringify("system"))` and reload. When the change touches theme tokens, repeat run b with another colour theme (`mm-color-theme`, e.g. `"mocha"`).
- Language: `localStorage.setItem("i18nextLng", "ta")` and reload; set it back to `"en"` when done. Tamil runs longest, so it shows clipped buttons and wrapped labels first.
- After each run, read `browser_console_messages` for errors and warnings.

## 3. Review

Look at every screenshot, then check:

1. **Broken**: content cut off or overlapping, horizontal scroll on the phone, a control hidden behind the keyboard area or the bottom sheet, text unreadable in dark mode, a console error.
2. **Colour**: theme tokens only (`src/index.css`); statuses use `status-*`; feedback colours tinted `/10` with `/30` borders. A hardcoded palette class shows up as a colour that does not flip in dark mode.
3. **Touch and layout**: targets about 44 px on the phone, the main action within thumb reach, spacing that matches the neighbouring screens, no layout shift when data loads.
4. **Patterns**: the same panel, dialog and motion choices the neighbouring screens use (`ListPanel` or `Drawer`, variants from `src/lib/motion.ts`, NiceModal for modals).
5. **Copy**: every string translated (no raw key or English fallback in `ta`), short, and consistent with the words the app already uses for the same thing.
6. **Flow**: the change does what the user expects in as few taps as before, keyboard focus lands in the right field, Escape and back close what they should.

## 4. Report

Show the screenshots that carry a finding. List findings numbered, broken ones first, each with the screen, the run (a–d) and the fix. Leave out taste-only points unless the user asked for a design review. Fix what is clearly a bug in the change; ask before redesigning. Say which runs were skipped and why.
