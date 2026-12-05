// Prints the `pocketbase_auth` localStorage value that signs a demo account in.
// Usage: node auth.mjs daniel.lim@example.com
import { mint } from "./mint.mjs";

const email = process.argv[2];
const token = mint("users", email);
const res = await fetch(
  "http://localhost:8090/api/collections/users/auth-refresh",
  {
    method: "POST",
    headers: { Authorization: token }
  }
);
if (!res.ok) throw new Error(`auth-refresh ${res.status}`);
const { token: fresh, record } = await res.json();
console.log(JSON.stringify({ token: fresh, record }));
