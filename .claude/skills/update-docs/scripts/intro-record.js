// Records the docs home page intro. intro-prep.mjs fills in CONFIG and writes
// the runnable copy to .playwright-mcp/intro/run.js for browser_run_code_unsafe,
// which takes a bare function expression.
// oxlint-disable-next-line no-unused-expressions
async (page) => {
  const C = CONFIG;
  // Headless Chrome captures at 1x unless the scale factor is forced. The
  // 127.0.0.1 phones need the local-network check off to load, and site
  // isolation off so clicks land inside their scaled frames.
  const browser = await page
    .context()
    .browser()
    .browserType()
    .launch({
      channel: "chrome",
      args: [
        "--force-device-scale-factor=2",
        "--disable-site-isolation-trials",
        "--disable-features=LocalNetworkAccessChecks,site-per-process"
      ]
    });
  const ctx = await browser.newContext({
    viewport: { width: 540, height: 960 },
    deviceScaleFactor: 2,
    hasTouch: true,
    geolocation: { latitude: 1.3482, longitude: 103.8462 },
    permissions: ["geolocation"]
  });
  // Two origins keep two sign-ins apart: the administrator on localhost, the
  // publisher Joshua on 127.0.0.1.
  await ctx.addInitScript(
    ({ daniel, joshua }) => {
      if (location.pathname.startsWith("/__intro")) return;
      localStorage.setItem(
        "pocketbase_auth",
        location.hostname === "localhost" ? daniel : joshua
      );
      addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent =
          '[aria-label="dev environment"]{display:none!important}::-webkit-scrollbar{display:none}';
        document.head.append(style);
      });
    },
    { daniel: C.daniel, joshua: C.joshua }
  );
  await ctx.route("http://localhost:3001/__intro/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    route.fulfill({ path: path.endsWith(".svg") ? C.logo : C.stage });
  });

  const stage = await ctx.newPage();
  const phone = (id) => stage.frameLocator(`#${id} iframe`);
  const wait = (ms) => stage.waitForTimeout(ms);
  const run = (fn, arg) => stage.evaluate(fn, arg);
  async function tap(locator) {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    await run(
      ([x, y]) => ripple(x, y),
      [box.x + box.width / 2, box.y + box.height / 2]
    );
    await wait(250);
    await locator.click();
  }

  await stage.goto("http://localhost:3001/__intro/");
  await run((urls) => load(urls), {
    pa: "http://localhost:3001/",
    pb: `http://127.0.0.1:3001${C.link}`,
    pc: `http://127.0.0.1:3001${C.link}`,
    pj: "http://127.0.0.1:3001/"
  });
  await run(() =>
    card(
      "<ul><li>No more paper records</li><li>Addresses update in real time</li><li>Your territory records, organised</li></ul>"
    )
  );
  const pa = phone("pa");
  const pb = phone("pb");
  await pa.getByRole("button", { name: "Toggle sidebar" }).waitFor();
  await pb.getByRole("button", { name: "Directions" }).waitFor();
  await phone("pc").getByRole("button", { name: "Directions" }).waitFor();
  await phone("pj").getByText("My Maps").first().waitFor();
  await wait(1500);

  await stage.screencast.start({
    path: C.out,
    size: { width: 1080, height: 1920 },
    quality: 90
  });
  await wait(900);
  for (const n of [0, 1, 2]) {
    await run((i) => reveal(i), n);
    await wait(1300);
  }
  await wait(1200);

  await run(() => {
    hideCard();
    cap("Congregation", "Settings, people and reports in one place");
    show({ pa: "single" });
  });
  await wait(1000);
  await tap(pa.getByRole("button", { name: "Toggle sidebar" }));
  await wait(700);
  await tap(pa.getByRole("button", { name: "Congregation" }));
  await wait(2000);

  await run(() => cap("Territories", "Each with its progress"));
  await tap(pa.getByRole("button", { name: "Select Territory" }));
  await wait(2200);

  await run(() => cap("Territory boundaries", "Every territory on one map"));
  await tap(pa.getByRole("button", { name: "Map", exact: true }));
  await wait(1200);
  const t01 = await pa.getByText("T01", { exact: true }).boundingBox();
  await stage.mouse.move(t01.x + t01.width / 2, t01.y + t01.height);
  for (let i = 0; i < 2; i++) {
    await stage.mouse.wheel(0, -60);
    await wait(600);
  }
  await wait(2000);

  await run(() =>
    cap("Maps in each territory", "Blocks of flats and streets of houses")
  );
  await tap(pa.getByRole("button", { name: "List", exact: true }));
  await wait(700);
  await tap(pa.getByRole("button", { name: /T01/ }));
  await wait(1500);
  const box = await stage.locator("#pa").boundingBox();
  await stage.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 24; i++) {
    await stage.mouse.wheel(0, 40);
    await wait(50);
  }
  await wait(1500);

  await run(() => {
    cap("Map and directions", "See each house and the way there");
    show({ pb: "single" });
  });
  await wait(1200);
  await tap(pb.getByRole("button", { name: "Map View" }));
  await wait(2500);
  await tap(pb.getByRole("button", { name: "Directions" }));
  await wait(3500);
  await tap(pb.getByRole("button", { name: "Close" }).last());
  await wait(600);

  await run(() => cap("Addresses", "Every home on the map, with its status"));
  await tap(pb.getByRole("button", { name: "List View" }));
  await wait(2500);

  await run(() => {
    cap("Update an address", "Everyone on the map sees it at once");
    show({ pb: "left", pc: "right" });
  });
  await wait(1400);
  await tap(pb.getByText("18", { exact: true }));
  await wait(900);
  await tap(pb.getByRole("button", { name: "Done", exact: true }));
  await wait(600);
  await tap(pb.getByRole("button", { name: "Save" }));
  await wait(3000);

  await run(() => {
    cap("Share a map by link", "No account needed");
    show({ pa: "single" });
  });
  await wait(1000);
  const assign = pa.getByRole("button", { name: "Assign", exact: true });
  await tap(assign.nth(1));
  await wait(900);
  await tap(pa.getByPlaceholder("Names, separated by commas"));
  await pa
    .getByPlaceholder("Names, separated by commas")
    .pressSequentially("Mary", { delay: 120 });
  await wait(500);
  await tap(pa.getByRole("button", { name: "Confirm" }));
  await wait(3000);
  await tap(pa.getByRole("button", { name: "Cancel" }));
  await wait(500);

  await run(() => {
    cap("Or give it to an account", "It shows up under My Maps");
    show({ pa: "left", pj: "right" });
  });
  await wait(1200);
  await tap(assign.first());
  await wait(900);
  await tap(pa.getByRole("button", { name: "Search members" }));
  await wait(900);
  await tap(pa.getByText("Joshua Tan", { exact: true }));
  await wait(600);
  await tap(pa.getByRole("button", { name: "Continue" }));
  await wait(700);
  await tap(pa.getByRole("button", { name: "Confirm" }));
  await wait(3500);

  await run(() => {
    card("<p>Free and open source</p><p>ministry-mapper.com</p>");
    reveal(0);
    reveal(1);
  });
  await wait(3000);

  await stage.screencast.stop();
  await browser.close();
  return C.out;
};
