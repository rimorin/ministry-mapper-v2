---
name: image-scan
description: Read Coolify's image vulnerability scans for every Ministry Mapper app, work out where each critical or high finding lives and whether it can be fixed or reached, and recommend what to do. Use when the user asks about image scans, vulnerability scans, CVEs in the containers, "are my images secure", or after a release or base-image change.
---

# Check and analyse Coolify image scans

Read-only. Coolify changes (redeploys, scan settings, ignores) ask first.

## 1. Overview

`get_vulnerabilities` with `action: list`. Each resource has a `security.status`: `update_now`, `update_available`, `no_fix`, `check_needed`, `ok` or `not_checked`, plus counts and `checked_at`.

- `checked_at` older than the app's last deploy, or `not_checked` on an app that was just deployed: the scan of the new image is still running. Say so rather than report the old result.
- Litestream and Umami are Docker Compose apps and the scanner has so far left them `not_checked`. For them, compare the pinned image tag (`docker-compose.base.yml` in `ministry-mapper-litestream`, `docker-compose.yml` in `ministry-mapper-analytics`, which also pins `postgres`) with the upstream release and its advisories instead.

## 2. Findings

For each resource not `ok`: `get_vulnerabilities` with `action: resource`, `resource: application`, its `uuid` and `data: {"severity": "critical,high"}`. Add `medium` only when the user asks. The same CVE is listed once per affected package (`busybox`, `busybox-binsh` and `ssl_client` are one BusyBox issue); count it once.

Place each finding before judging it:

| `package_type` | Where it comes from | Fix lives in |
|---|---|---|
| `go-module` in our module graph (`grep <module> ../ministry-mapper-be/go.sum` matches) | the backend binary | `../ministry-mapper-be`: `scripts/update.sh` (never a bare `go get`; it pins `modernc.org/libc` and `memory`), or one `go get <module>@<fixed>` then `go mod tidy` |
| `go-module` not in our `go.sum`, or `stdlib` from another Go version | the Litestream binary the backend `Dockerfile` copies in | upstream Litestream; bump `litestream/litestream:<tag>` in the backend `Dockerfile` and the sidecar repo together, and re-test a restore (see `docker-entrypoint.sh`) |
| `stdlib` at our Go version | the backend binary's Go toolchain | the `go` line in `go.mod` and `FROM golang:<ver>-alpine<ver>` |
| `apk` | the Alpine base image | `FROM alpine:<ver>` and the builder's `-alpine<ver>` in the backend `Dockerfile`, kept equal |
| anything in Frontend Assets | the nginx image Railpack builds | Railpack's base image; usually only a redeploy picks up a fix |

Then judge it:
- `state: fixed` with `fixed_in`: a fix exists. Check that the fixed version is actually released where we take it from (an upstream Litestream or Alpine release, not just the library).
- `state: no_fix`: nothing to upgrade to. Note it and move on.
- `kev: true` (known exploited) or a high `epss`: lead with it whatever the severity.
- Reachability: is the vulnerable code reachable by someone outside the container? The backend exposes only PocketBase on :8080 behind Cloudflare. BusyBox (`ash`, `awk`) runs only from the entrypoint script, and Litestream only restores at startup from our own R2 bucket, so their findings need someone already inside the container.

## 3. Report

Numbered, worst first, one line each: CVE and package, where it lives, fix available or not, reachable or not, and the action (fix now, wait for upstream, accept). Count each CVE once. Give one pick for what to do next. A fix in code follows that repo's own CLAUDE.md (branch `staging`, its checks, `code-review`), and the user releases it.
