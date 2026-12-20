// Evaluates an expression in the Android emulator's Chrome tab for localhost:3000
// and prints the result as JSON. Needs: adb forward tcp:9222 localabstract:chrome_devtools_remote
const expression = process.argv[2];
const targets = await (await fetch("http://localhost:9222/json/list")).json();
const page = targets.find(
  (t) => t.type === "page" && t.url.includes("localhost:3000")
);
if (!page) throw new Error("No Chrome tab open on localhost:3000");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener("open", resolve));
ws.send(
  JSON.stringify({
    id: 1,
    method: "Runtime.evaluate",
    params: { expression, returnByValue: true, awaitPromise: true }
  })
);
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id !== 1) return;
  console.log(JSON.stringify(message.result.result.value ?? message.result));
  ws.close();
});
