// Drives an iOS simulator (Safari) for a device check. Usage in ../SKILL.md.
import { execFileSync } from "node:child_process";

const DEFAULT = "MM test iPhone SE";
const env = {
  ...process.env,
  DEVELOPER_DIR: "/Applications/Xcode.app/Contents/Developer"
};
const run = (cmd, args) =>
  execFileSync(cmd, args, {
    encoding: "utf8",
    env,
    stdio: ["ignore", "pipe", "pipe"]
  }).trim();
const simctl = (...args) => run("xcrun", ["simctl", ...args]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const name = process.env.SIM ?? DEFAULT;
const devices = Object.values(
  JSON.parse(simctl("list", "devices", "-j")).devices
).flat();
let udid = devices.find((d) => d.name === name && d.isAvailable)?.udid;
// AXe sometimes times out opening its automation session; a second try works.
const axe = (...args) => {
  for (let tries = 1; ; tries++) {
    try {
      return run("axe", [...args, "--udid", udid]);
    } catch (error) {
      if (tries === 3 || !error.stderr?.includes("Timed out")) throw error;
    }
  }
};

const commands = {
  async up() {
    if (!udid && name === DEFAULT) {
      const runtime = JSON.parse(simctl("list", "runtimes", "-j"))
        .runtimes.filter((r) => r.isAvailable && r.platform === "iOS")
        .at(-1).identifier;
      udid = simctl(
        "create",
        DEFAULT,
        "com.apple.CoreSimulator.SimDeviceType.iPhone-SE-3rd-generation",
        runtime
      );
    }
    if (!udid) throw new Error(`No simulator named "${name}"`);
    simctl("bootstatus", udid, "-b");
    for (let tries = 0; ; tries++) {
      try {
        console.log(axe("displays"));
        break;
      } catch (error) {
        if (tries === 10) throw error;
        await sleep(5000);
      }
    }
  },

  open(url) {
    simctl("openurl", udid, url);
  },

  screenshot(file) {
    simctl("io", udid, "screenshot", file);
    console.log(file);
  },

  tap(labelOrX, y) {
    console.log(
      axe("tap", ...(y ? ["-x", labelOrX, "-y", y] : ["--label", labelOrX]))
    );
  },

  // Taps the software keyboard's keys; their labels follow the shift state, so try both cases.
  async type(text) {
    for (const char of text) {
      const labels = { " ": ["space"], "\n": ["return"] }[char] ?? [
        char,
        char.toLowerCase() === char ? char.toUpperCase() : char.toLowerCase()
      ];
      const pressed = labels.some((label) => {
        try {
          axe("tap", "--label", label, "--element-type", "Button");
          return true;
        } catch {
          return false;
        }
      });
      if (!pressed)
        throw new Error(
          `No keyboard key for "${char}": is the keyboard showing?`
        );
      await sleep(150);
    }
  },

  ui() {
    console.log(axe("describe-ui"));
  },

  down() {
    simctl("shutdown", udid);
  }
};

const [command, ...args] = process.argv.slice(2);
if (!commands[command]) {
  console.error(
    `Usage: [SIM="<simulator name>"] ios.mjs ${Object.keys(commands).join("|")} [args]`
  );
  process.exit(1);
}
await commands[command](...args);
