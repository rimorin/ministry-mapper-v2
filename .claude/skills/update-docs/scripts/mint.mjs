// Mints a PocketBase auth token straight from the local database, since the
// superuser login needs MFA and demo accounts have no inbox for codes.
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { fileURLToPath } from "node:url";

export const DB =
  process.env.PB_DB ??
  fileURLToPath(
    new URL(
      "../../../../../ministry-mapper-be/pb_data/data.db",
      import.meta.url
    )
  );

export const sql = (query) =>
  execFileSync("sqlite3", [DB, query], { encoding: "utf8" }).trim();

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");

export function mint(collection, email) {
  const [colId, secret] = sql(
    `select id, json_extract(options,'$.authToken.secret') from _collections where name='${collection}'`
  ).split("|");
  const [id, tokenKey] = sql(
    `select id, tokenKey from ${collection} where email='${email}'`
  ).split("|");
  if (!id) throw new Error(`${email} not found in ${collection}`);
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({
    id,
    type: "auth",
    collectionId: colId,
    refreshable: true,
    exp: Math.floor(Date.now() / 1000) + 7 * 86400
  });
  const sig = createHmac("sha256", tokenKey + secret)
    .update(`${head}.${body}`)
    .digest("base64url");
  return `${head}.${body}.${sig}`;
}
