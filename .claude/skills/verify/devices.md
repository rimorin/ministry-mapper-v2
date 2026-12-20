# Device check: Android emulator and iOS simulator

Desktop Chromium has no software keyboard, no IME and no real viewport shrink, so it cannot show bugs in those areas. In December 2026, Gboard typed text in reverse inside a Notes box squeezed to 0px, and only the emulator reproduced it. Reproduce the bug on the old code first, then confirm the fix on the same setup.

Both run headless from the shell, so neither app needs to be opened. Stop what you started and reset what you changed when done.

## Android (Chrome + Gboard)

Tools: `~/Library/Android/sdk/platform-tools/adb` and `~/Library/Android/sdk/emulator/emulator` (not on `PATH`). The AVD is `Medium_Phone_API_37.0` (Play Store image, so it has real Chrome and Gboard).

1. Boot: run `emulator -avd Medium_Phone_API_37.0 -no-boot-anim -no-audio` in the background, then `adb wait-for-device` and poll `adb shell getprop sys.boot_completed` until it prints `1`.
2. Match the reported phone: `adb shell wm size <w>x<h>` and `adb shell wm density <dpi>`. CSS px = pixels × 160 / dpi; for example 720x1604 at 320 gives 360x802, an OPPO A5x. Run `adb shell settings put secure show_ime_with_hard_keyboard 1` so Gboard shows.
3. Reach the local app: `adb reverse tcp:3000 tcp:3000` and `adb reverse tcp:8090 tcp:8090`. Then the phone's `localhost` is the Mac's dev server and backend.
4. Open Chrome without its first-run screens: `adb shell 'echo "_ --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'`, `adb shell am set-debug-app --persistent com.android.chrome`, then `adb shell am start -a android.intent.action.VIEW -d <url> com.android.chrome`. A `wm size` change can close Chrome; reopen it the same way. On a fresh boot, Android may show "System UI isn't responding": tap Wait.
5. Look and act: `adb exec-out screencap -p > .playwright-mcp/<name>.png`, then read it. `adb shell input tap <x> <y>` takes screenshot pixels.
6. Type the way a person does: tap Gboard's keys at coordinates read off a screenshot, with a short pause between taps (Python with a key-to-coordinate map; macOS bash 3 has no associative arrays). `adb shell input text` sends key events that skip Gboard's composing path, so it can miss IME bugs.
7. Read page state: `adb forward tcp:9222 localabstract:chrome_devtools_remote`, then `node .claude/skills/verify/scripts/cdp-eval.mjs "<expression>"` (for example the textarea's `value`, `selectionStart` and its scroll area's `clientHeight`).
8. Clean up: `adb shell wm size reset`, `adb shell wm density reset`, `adb shell settings put secure show_ime_with_hard_keyboard 0`, `adb shell rm -f /data/local/tmp/chrome-command-line`, `adb shell am clear-debug-app`, `adb reverse --remove-all`, `adb forward --remove-all`, `adb emu kill`.

## iOS (Safari)

Tools: prefix `xcrun` with `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer` (Xcode is installed but not selected). Taps and reads go through `axe` (every command needs `--udid`). For the smallest screen (375×667 points), use the `MM test iPhone SE` simulator, or create it with `xcrun simctl create "MM test iPhone SE" com.apple.CoreSimulator.SimDeviceType.iPhone-SE-3rd-generation com.apple.CoreSimulator.SimRuntime.iOS-27-2`. `iPhone 17e` is 390×844, a typical size, not a small one.

1. Boot and open: `xcrun simctl boot <udid>`, then `xcrun simctl openurl <udid> http://localhost:3000/...`. The simulator shares the Mac's network, so no port forwarding is needed.
2. Look and act: `xcrun simctl io <udid> screenshot .playwright-mcp/<name>.png`. `axe tap --label <name> --udid <udid>` taps by accessibility label, and `axe tap -x <x> -y <y>` taps by points (screenshot pixels ÷ the display scale that `axe displays --udid <udid>` reports: 3 on current iPhones, 2 on the SE). Right after boot, `axe` can time out reading the display; wait about 20 seconds and retry. `axe describe-ui --udid <udid>` prints the tree, including a field's current value.
3. Type on the software keyboard by tapping its keys with `axe tap --label <letter>`. Key labels follow the shift state ("R" at the start of a sentence, "r" after it), so try both cases. A single tap inside a word snaps the cursor to the word's nearest edge; that is native iOS, not a bug. `axe type` sends hardware key presses, which hide the software keyboard and so skip the case under test.
4. Clean up: `xcrun simctl shutdown <udid>`.
