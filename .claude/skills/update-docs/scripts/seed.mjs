// Seeds the made-up "Riverside" congregation (code `demo`) the docs screenshots
// use. Skips the seed when it already exists; always prints fresh share links.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DB, mint, sql } from "./mint.mjs";

const PB = "http://localhost:8090";
const BOT = "docs-bot@example.com";

if (!sql(`select id from _superusers where email='${BOT}'`)) {
  const be = fileURLToPath(
    new URL("../../../../../ministry-mapper-be", import.meta.url)
  );
  const pw = crypto.randomUUID() + "Aa1";
  execFileSync(
    "go",
    [
      "run",
      "main.go",
      "superuser",
      "upsert",
      BOT,
      pw,
      "--dir",
      DB.replace(/\/data\.db$/, "")
    ],
    { cwd: be, stdio: "ignore" }
  );
}
const su = mint("_superusers", BOT);

async function api(path, { method = "GET", body, token = su } = {}) {
  const res = await fetch(PB + path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: token },
    body: body && JSON.stringify(body)
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}
const q = (filter) => encodeURIComponent(filter);
const create = (col, body) =>
  api(`/api/collections/${col}/records`, { method: "POST", body });
const patch = (col, id, body) =>
  api(`/api/collections/${col}/records/${id}`, { method: "PATCH", body });
const list = async (col, filter, extra = "") =>
  (
    await api(
      `/api/collections/${col}/records?perPage=500&filter=${q(filter)}${extra}`
    )
  ).items;

let cong = (await list("congregations", `code="demo"`))[0];

if (!cong) {
  cong = await create("congregations", {
    name: "Riverside",
    code: "demo",
    expiry_hours: 24,
    max_tries: 2,
    origin: "sg",
    timezone: "Asia/Singapore",
    completion_threshold: 90
  });
  for (const [i, [code, description]] of [
    ["en", "English"],
    ["cn", "Chinese"],
    ["ml", "Malay"],
    ["tm", "Tamil"],
    ["ot", "Others"]
  ].entries()) {
    await create("options", {
      congregation: cong.id,
      code,
      description,
      is_countable: true,
      is_default: i === 0,
      sequence: i
    });
  }

  const pw = "DocsDemo2026!";
  const users = {};
  for (const [name, role] of [
    ["Daniel Lim", "administrator"],
    ["Sarah Wong", "conductor"],
    ["Peter Goh", "conductor"],
    ["Joshua Tan", "publisher"],
    ["Grace Lee", "publisher"],
    ["Mark Chen", "publisher"],
    ["Ruth Ng", "read_only"]
  ]) {
    const email = `${name.toLowerCase().replace(" ", ".")}@example.com`;
    users[name] = await create("users", {
      name,
      email,
      password: pw,
      passwordConfirm: pw,
      verified: true
    });
    await create("roles", {
      user: users[name].id,
      congregation: cong.id,
      role
    });
  }
  await create("groups", {
    congregation: cong.id,
    name: "Group 1",
    members: ["Joshua Tan", "Grace Lee", "Sarah Wong"].map((n) => users[n].id)
  });
  await create("groups", {
    congregation: cong.id,
    name: "Group 2",
    members: ["Mark Chen", "Peter Goh"].map((n) => users[n].id)
  });

  const box = (lat, lng, d = 0.0025) => [
    { lat: lat + d, lng: lng - d },
    { lat: lat + d, lng: lng + d },
    { lat: lat - d, lng: lng + d },
    { lat: lat - d, lng: lng - d }
  ];
  const territories = {};
  for (const [code, description, lat, lng] of [
    ["T01", "Garden Avenue", 1.3505, 103.848],
    ["T02", "Lakeside Road", 1.3555, 103.8445],
    ["T03", "Hillview Crescent", 1.3455, 103.8525]
  ]) {
    territories[code] = await create("territories", {
      congregation: cong.id,
      code,
      description,
      coordinates: box(lat, lng)
    });
  }

  const admin = mint("users", "daniel.lim@example.com");
  const units = (n) =>
    Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, "0")).join(
      ","
    );
  const evens = Array.from({ length: 20 }, (_, i) => String(2 + i * 2)).join(
    ","
  );
  const odds = Array.from({ length: 30 }, (_, i) => String(i + 1)).join(",");
  for (const [t, name, type, floors, sequence, lat, lng] of [
    ["T01", "101 Garden Avenue", "multi", 8, units(6), 1.3508, 103.8476],
    ["T01", "103 Garden Avenue", "multi", 10, units(4), 1.3502, 103.8486],
    ["T01", "Garden Avenue 2-40 (even)", "single", 1, evens, 1.3497, 103.8472],
    ["T02", "12 Lakeside Road", "multi", 12, units(8), 1.3558, 103.8441],
    ["T02", "Lakeside Road 1-30", "single", 1, odds, 1.3551, 103.845],
    ["T03", "5 Hillview Crescent", "multi", 6, units(5), 1.3458, 103.8522]
  ]) {
    await api("/map/add", {
      method: "POST",
      token: admin,
      body: {
        territory: territories[t].id,
        congregation: cong.id,
        type,
        floors,
        name,
        sequence,
        coordinates: JSON.stringify({ lat, lng })
      }
    });
  }

  const maps = Object.fromEntries(
    (await list("maps", `congregation="${cong.id}"`)).map((m) => [
      m.description,
      m
    ])
  );
  let n = 0;
  for (const a of await list(
    "addresses",
    `congregation="${cong.id}"`,
    "&sort=map,floor,sequence"
  )) {
    const r = ((++n * 9301 + 49297) % 233280) / 233280;
    let body;
    if (a.map === maps["101 Garden Avenue"].id)
      body =
        n % 16 === 0
          ? { status: "not_done" }
          : n % 23 === 0
            ? { status: "do_not_call", dnc_time: new Date().toISOString() }
            : { status: "done" };
    else if (r < 0.42) body = { status: "done" };
    else if (r < 0.55)
      body = { status: "not_home", not_home_tries: 1 + (n % 2) };
    else if (r < 0.58)
      body = { status: "do_not_call", dnc_time: new Date().toISOString() };
    else if (r < 0.6) body = { status: "invalid" };
    if (a.map === maps["Garden Avenue 2-40 (even)"].id) {
      const i = Number(a.code) / 2 - 1;
      await patch("addresses", a.id, {
        coordinates: {
          lat: 1.3521 - Math.floor(i / 4) * 0.00055,
          lng: 103.8456 + (i % 4) * 0.0007
        }
      });
    }
    if (!body) continue;
    if (n % 11 === 0) body.notes = "Gate locked. Try the side door.";
    await patch("addresses", a.id, { ...body, updated_by: "Joshua Tan" });
  }
  const alt = await list(
    "options",
    `congregation="${cong.id}" && is_default=false`
  );
  let k = 0;
  for (const ao of await list("address_options", `congregation="${cong.id}"`)) {
    if (++k % 5 === 0)
      await patch("address_options", ao.id, { option: alt[k % 3].id });
  }
}

const maps = Object.fromEntries(
  (await list("maps", `congregation="${cong.id}"`)).map((m) => [
    m.description,
    m
  ])
);
const admin = (await list("users", `email="daniel.lim@example.com"`))[0];
const joshua = (await list("users", `email="joshua.tan@example.com"`))[0];
const grace = (await list("users", `email="grace.lee@example.com"`))[0];
const expiry = new Date(Date.now() + 20 * 3600e3)
  .toISOString()
  .replace("T", " ");
for (const [name, assignees, publisher] of [
  ["101 Garden Avenue", [joshua.id], "Joshua Tan"],
  [
    "Garden Avenue 2-40 (even)",
    [joshua.id, grace.id],
    "Joshua Tan, Grace Lee, Anna"
  ]
]) {
  const link = await create("assignments", {
    map: maps[name].id,
    congregation: cong.id,
    type: "normal",
    expiry_date: expiry,
    publisher,
    user: admin.id,
    assignees
  });
  console.log(`${name}: /map/${link.id}`);
}
