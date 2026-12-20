// Resets the Riverside data the intro video changes, signs in its two accounts
// and writes the runnable recorder to .playwright-mcp/intro/run.js.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { mint } from "./mint.mjs";

const PB = "http://localhost:8090";
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = here("../../../../.playwright-mcp/intro/");

const seed = () =>
  execFileSync("node", [here("seed.mjs")], { encoding: "utf8" });
seed();
const su = mint("_superusers", "docs-bot@example.com");
async function api(path, method = "GET", body) {
  const res = await fetch(PB + path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: su },
    body: body && JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`${method} ${path} ${res.status}`);
  return res.status === 204 ? null : res.json();
}
const list = async (col, filter) =>
  (
    await api(
      `/api/collections/${col}/records?perPage=500&filter=${encodeURIComponent(filter)}`
    )
  ).items;

const [cong] = await list("congregations", `code="demo"`);
const maps = Object.fromEntries(
  (await list("maps", `congregation="${cong.id}"`)).map((m) => [
    m.description,
    m
  ])
);
const unassign = async (filter) => {
  for (const a of await list("assignments", filter))
    await api(`/api/collections/assignments/records/${a.id}`, "DELETE");
};
// Seed adds two links each run; start from just the 2-40 one, so 101 and 103
// are free for the two share scenes.
await unassign(`congregation="${cong.id}"`);
const link = seed().match(/Garden Avenue 2-40 \(even\): (\S+)/)[1];
await unassign(`map="${maps["101 Garden Avenue"].id}"`);
const [house] = await list(
  "addresses",
  `map="${maps["Garden Avenue 2-40 (even)"].id}" && code="18"`
);
await api(`/api/collections/addresses/records/${house.id}`, "PATCH", {
  status: "not_done",
  not_home_tries: 0
});

async function auth(email) {
  const res = await fetch(`${PB}/api/collections/users/auth-refresh`, {
    method: "POST",
    headers: { Authorization: mint("users", email) }
  });
  const { token, record } = await res.json();
  return JSON.stringify({ token, record });
}

const config = {
  link,
  daniel: await auth("daniel.lim@example.com"),
  joshua: await auth("joshua.tan@example.com"),
  stage: here("intro-stage.html"),
  logo: here("../../../../brand/logo.svg"),
  out: out + "raw.webm"
};
mkdirSync(out, { recursive: true });
rmSync(config.out, { force: true });
writeFileSync(
  out + "run.js",
  readFileSync(here("intro-record.js"), "utf8")
    .replace("const C = CONFIG;", `const C = ${JSON.stringify(config)};`)
    .replace(/;\s*$/, "")
);
console.log(out + "run.js");
