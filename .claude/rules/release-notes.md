---
paths:
  - "release-notes/**"
  - "scripts/prebuild.js"
---

# Release notes

- `release-notes/RELEASE_NOTES.md` plus `RELEASE_NOTES.<lang>.md` for `es`, `id`, `ja`, `ko`, `ms`, `ta`, `zh` are parsed by `scripts/prebuild.js` into `public/changelog.json` on `prestart` and `prebuild`. An entry added to one language must be added to all eight.
- `useReleaseNotes` shows first-time viewers every entry from the same day together, so keep same-release entries on one date.

## Writing an entry

- Settle the audience first and say it: `:ADMIN` (admins and conductors), `:PUBLISHER`, or no suffix for everyone.
- Lead with what the change lets people do and why it helps. Leave out how to open it, shortcuts and stats nobody asked for.
- Check every claim against the code before writing it: what the feature can actually do, which file types it takes, which roles see it. Name file types in plain words ("photo", not "JPEG, PNG or WebP").
- Short headline, a few plain bullets, nothing a reader would skip. Read it back once for AI slop before showing it.
- Screenshot: upload to R2 with `npx wrangler r2 object put ministry-mapper-assets/release-notes/<date>/<name>.png --file <png> --content-type image/png --remote` and link `https://assets.ministry-mapper.com/release-notes/<date>/<name>.png`. Never GET that URL before the upload (Cloudflare caches the 404); check a key exists with `wrangler r2 object get --remote`, and after uploading check with a real GET compared to the file, not `curl -I`. Never overwrite or delete a published file; use a new name.
