---
name: device-check
description: Test a front-end change on the Android emulator (Chrome + Gboard) and the iOS simulator (Safari), sized like a real phone. Use when the user asks to test on Android, iOS, a phone, an emulator or a simulator; from verify's device step; and for changes to the software keyboard, text input, sheets or dialogs with fields, viewport height, safe areas or touch, or a bug reported on a phone.
---

# Device check: Android emulator and iOS simulator

Desktop Chromium, Playwright included, has no software keyboard, no IME and no real viewport shrink, so it can't show bugs in those areas. In December 2026, Gboard typed text in reverse inside a Notes box squeezed to 0px, and only the emulator reproduced it.

## Plan

1. Start the backend and the dev server as in `verify` step 2. Seed the made-up Riverside congregation with `node .claude/skills/update-docs/scripts/seed.mjs`: it prints two share links that open a map page with no sign-in.
2. Pick the devices:
   - If someone reported the bug, match their phone: look up its screen and work out the CSS size (pixels × 160 ÷ dpi on Android).
   - With no reporter, use a small Android (`up 720x1604 320`: 360×802 CSS, like an OPPO A5x) and the iPhone SE (375×667). Add `SIM="iPhone 17e"` (390×844) to check a typical iPhone.
   - Big display-size settings: raise the Android density (`up 720x1604 360` gives 320×712 CSS). Chrome ignored the system font-size setting in testing, so density is the setting to change.
   - Landscape, Android only: `adb shell settings put system accelerometer_rotation 0` then `adb shell settings put system user_rotation 1` (802×259 CSS with the keyboard up). `down` resets both. AXe can't rotate a simulator.
3. For a bug fix, reproduce the bug on the old code first (`git stash` or check out the commit before the fix), then confirm the fix on the same device and size.
4. Run the checks the way a person would: tap the field, type on the software keyboard, then read what landed.
5. Clean up with `down` on both, and stop the servers you started.

## Android

`node .claude/skills/device-check/scripts/android.mjs <command>`. adb is at `~/Library/Android/sdk/platform-tools/adb`, not on `PATH`. The AVD `Medium_Phone_API_37.0` is a Play Store image, so it has real Chrome and Gboard.

| Command | What it does |
|---|---|
| `up [WxH] [dpi]` | Boots the emulator if needed (headless, about 30 s, no snapshot saved), sets the screen size and density (default: reset), keeps Gboard visible, skips Chrome's first-run screens, forwards port 8090 and DevTools. |
| `open <url>` | Forwards the URL's port, then opens it in Chrome. |
| `tap "<css selector>"` | Taps the centre of the element like a finger, with the position worked out from the page. Fails if the element is missing or scrolled out of view. |
| `type "<text>"` | Taps Gboard's keys one by one; it finds them in the keyboard's accessibility tree, so any screen size works. Letters, space, `,` `.` and `\n`. Case follows Gboard's shift state. |
| `eval "<js>"` | Runs JavaScript in the tab and prints JSON, for example `document.activeElement.value`, `selectionStart`, or a scroll area's `clientHeight`. |
| `screenshot <file>` | Saves a PNG; read it. Raw taps take screenshot pixels: `adb shell input tap <x> <y>`. |
| `down` | Resets size, density, rotation, Chrome flags and port forwards, then stops the emulator (it takes up to 40 s). |

- `adb shell input text` sends key events that skip Gboard's composing path, so it can miss IME bugs. Use `type`.
- A `wm size` change can close Chrome; run `open` again. On a fresh boot, Android may show "System UI isn't responding": tap Wait.
- The emulator sometimes misses painting an element just after the keyboard opens. Before you call it a bug, take a second screenshot and check the element with `eval` (`getBoundingClientRect`, `document.elementFromPoint`).

## iOS

`node .claude/skills/device-check/scripts/ios.mjs <command>` drives the `MM test iPhone SE` simulator, and creates it the first time. `SIM="<name>"` picks another; `xcrun simctl list devices` lists them (prefix `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`, since Xcode isn't selected). The simulator shares the Mac's network, so `localhost` works with no forwarding.

| Command | What it does |
|---|---|
| `up` | Boots the simulator headless and waits until AXe can read it (30 s or more on a first boot). |
| `open <url>` | Opens the URL in Safari. The first load from the dev server can take 15 s. |
| `tap <label>` or `tap <x> <y>` | Taps an element by accessibility label, or a point. Points = screenshot pixels ÷ the display scale (2 on the SE, 3 on newer iPhones). |
| `type "<text>"` | Taps the software keyboard's keys by label, trying both cases because labels follow the shift state. |
| `ui` | Prints the accessibility tree: Safari's toolbar and the keyboard only, not the page. Read the page from screenshots. |
| `screenshot <file>` | Saves a PNG; read it. |
| `down` | Shuts the simulator down. Keep `MM test iPhone SE` for next time. |

- `axe type` sends hardware key presses, which hide the software keyboard and skip the case under test. Use `type`.
- A single tap inside a word puts the cursor at the word's nearest edge. That is native iOS, not a bug.

## Not covered

Say so in the report when it matters: the installed Home Screen app (standalone mode), other keyboards (Samsung Keyboard, SwiftKey), Samsung Internet, iOS landscape, and makers' own Android changes. A friend's real phone is the final check for those.
