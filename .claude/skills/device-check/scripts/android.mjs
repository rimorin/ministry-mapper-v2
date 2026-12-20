// Drives the Android emulator (Chrome + Gboard) for a device check. Usage in ../SKILL.md.
import { execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { homedir } from "node:os";

const SDK = `${homedir()}/Library/Android/sdk`;
const AVD = "Medium_Phone_API_37.0";
const CHROME = "com.android.chrome";

const adb = (...args) =>
  execFileSync(`${SDK}/platform-tools/adb`, args, { encoding: "utf8" }).trim();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const bounds = (node) =>
  node
    .match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/)
    .slice(1)
    .map(Number);

function uiNodes(windows) {
  adb(
    "shell",
    "uiautomator",
    "dump",
    ...(windows ? ["--windows"] : []),
    "/sdcard/ui.xml"
  );
  return adb("shell", "cat", "/sdcard/ui.xml").match(/<node [^>]*>/g) ?? [];
}

async function evaluate(expression) {
  const targets = await (await fetch("http://localhost:9222/json/list")).json();
  const page = targets.find(
    (t) => t.type === "page" && t.url.includes("localhost:")
  );
  if (!page) throw new Error("No Chrome tab open on localhost");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener("open", resolve));
  ws.send(
    JSON.stringify({
      id: 1,
      method: "Runtime.evaluate",
      params: { expression, returnByValue: true, awaitPromise: true }
    })
  );
  const { result } = await new Promise((resolve) =>
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id === 1) resolve(message);
    })
  );
  ws.close();
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception.description);
  return result.result.value;
}

const commands = {
  async up(size = "reset", density = "reset") {
    if (!adb("devices").includes("emulator-")) {
      spawn(
        `${SDK}/emulator/emulator`,
        ["-avd", AVD, "-no-boot-anim", "-no-audio", "-no-snapshot-save"],
        {
          detached: true,
          stdio: "ignore"
        }
      ).unref();
    }
    adb("wait-for-device");
    while (adb("shell", "getprop", "sys.boot_completed") !== "1")
      await sleep(2000);
    adb("shell", "wm", "size", size);
    adb("shell", "wm", "density", density);
    adb(
      "shell",
      "settings",
      "put",
      "secure",
      "show_ime_with_hard_keyboard",
      "1"
    );
    adb(
      "shell",
      "echo '_ --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line"
    );
    adb("shell", "am", "set-debug-app", "--persistent", CHROME);
    adb("reverse", "tcp:8090", "tcp:8090");
    adb("forward", "tcp:9222", "localabstract:chrome_devtools_remote");
    console.log(
      adb("shell", "wm", "size"),
      "\n" + adb("shell", "wm", "density")
    );
  },

  open(url) {
    adb("reverse", `tcp:${new URL(url).port}`, `tcp:${new URL(url).port}`);
    adb(
      "shell",
      "am",
      "start",
      "-a",
      "android.intent.action.VIEW",
      "-d",
      url,
      CHROME
    );
  },

  screenshot(file) {
    writeFileSync(
      file,
      execFileSync(`${SDK}/platform-tools/adb`, ["exec-out", "screencap", "-p"])
    );
    console.log(file);
  },

  async eval(expression) {
    console.log(JSON.stringify(await evaluate(expression)));
  },

  // Taps the centre of the first element matching a CSS selector, the way a finger would.
  async tap(selector) {
    const point = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return "missing";
      const r = el.getBoundingClientRect(), v = visualViewport, k = v.scale * devicePixelRatio;
      const y = r.y + r.height / 2;
      if (y < v.offsetTop || y > v.offsetTop + v.height) return "hidden";
      return { x: (r.x + r.width / 2 - v.offsetLeft) * k, fromBottom: (v.offsetTop + v.height - y) * k };
    })()`);
    if (typeof point === "string")
      throw new Error(`${selector} is ${point} on screen`);
    const page = uiNodes(false).find((n) =>
      n.includes(`${CHROME}:id/compositor_view_holder`)
    );
    const x = Math.round(point.x);
    const y = Math.round(bounds(page)[3] - point.fromBottom);
    adb("shell", "input", "tap", String(x), String(y));
    console.log(`tapped ${x},${y}`);
  },

  // Taps Gboard's keys one by one, so text goes through the keyboard's composing path.
  async type(text) {
    const keys = {};
    for (const node of uiNodes(true)) {
      const label = node.match(/content-desc="([^"]+)"/)?.[1].toLowerCase();
      if (
        label &&
        node.includes('package="com.google.android.inputmethod.latin"')
      ) {
        const [x1, y1, x2, y2] = bounds(node);
        keys[label] ??= [Math.round((x1 + x2) / 2), Math.round((y1 + y2) / 2)];
      }
    }
    if (!keys.space)
      throw new Error("Gboard isn't showing: tap the field first");
    for (const char of text) {
      const key = { " ": "space", "\n": "enter" }[char] ?? char.toLowerCase();
      if (!keys[key])
        throw new Error(`No Gboard key for "${char}" on the letters layout`);
      adb("shell", "input", "tap", ...keys[key].map(String));
      await sleep(250);
    }
  },

  down() {
    adb("shell", "wm", "size", "reset");
    adb("shell", "wm", "density", "reset");
    adb("shell", "settings", "put", "system", "user_rotation", "0");
    adb("shell", "settings", "put", "system", "accelerometer_rotation", "1");
    adb(
      "shell",
      "settings",
      "put",
      "secure",
      "show_ime_with_hard_keyboard",
      "0"
    );
    adb("shell", "rm", "-f", "/data/local/tmp/chrome-command-line");
    adb("shell", "am", "clear-debug-app");
    adb("reverse", "--remove-all");
    adb("forward", "--remove-all");
    adb("emu", "kill");
  }
};

const [command, ...args] = process.argv.slice(2);
if (!commands[command]) {
  console.error(`Usage: android.mjs ${Object.keys(commands).join("|")} [args]`);
  process.exit(1);
}
await commands[command](...args);
