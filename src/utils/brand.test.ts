import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "fs";
import { BRAND_URL } from "./constants";

// npm run brand keeps these in step; this catches a hand edit that doesn't.
const read = (file: string) => readFileSync(file, "utf-8");
const brand = JSON.parse(read("brand/brand.json"));
const linked = /https:\/\/assets\.ministry-mapper\.com\/brand\/[^/"]+\//g;

describe("logo files", () => {
  it("points index.html only at the current logo folder", () => {
    const html = read("index.html");
    const folders = new Set(html.match(linked));

    expect([...folders]).toEqual([`${BRAND_URL}/`]);
    for (const file of [
      "favicon.ico",
      "favicon.svg",
      "apple-touch-icon-180x180.png",
      "og-image-1200x630.png"
    ]) {
      expect(html).toContain(`${BRAND_URL}/${file}`);
    }
  });

  it("links every iPhone and iPad launch screen, each in one colour scheme", () => {
    const links = [
      ...read("index.html").matchAll(
        /rel="apple-touch-startup-image" media="([^"]+)" href="([^"]+)"/g
      )
    ];
    const screens = readdirSync("brand").filter((name) =>
      name.startsWith("apple-splash-")
    );

    expect(screens.length).toBeGreaterThan(0);
    expect(links.map(([, , href]) => href).sort()).toEqual(
      screens.map((name) => `${BRAND_URL}/${name}`).sort()
    );
    for (const [, media, href] of links)
      expect(media).toContain(
        `(prefers-color-scheme: ${href.includes("-dark-") ? "dark" : "light"})`
      );
  });

  it("gives the manifest its icons from the current logo folder", () => {
    const manifest = JSON.parse(read("public/site.webmanifest"));
    const sources = manifest.icons.map((icon: { src: string }) => icon.src);

    expect(sources.length).toBeGreaterThan(0);
    for (const src of sources)
      expect(src.startsWith(`${BRAND_URL}/`)).toBe(true);
    expect(
      manifest.icons.some(
        (icon: { purpose?: string }) => icon.purpose === "maskable"
      )
    ).toBe(true);
  });

  it("gives notifications their icons from the current logo folder", () => {
    const worker = read("public/push-sw.js");

    expect([...new Set(worker.match(linked))]).toEqual([`${BRAND_URL}/`]);
    expect(worker).toContain(`${BRAND_URL}/badge-96x96.png`);
  });

  it("builds the tab icon from the master logo, in both tile colours", () => {
    const master = read("brand/logo.svg");
    const favicon = read("brand/favicon.svg");
    const firstShape = master.match(
      /<(path|rect|circle|ellipse|polygon)\b[^>]*>/
    );

    expect(firstShape).not.toBeNull();
    expect(favicon).toContain(firstShape![0]);
    expect(favicon).toContain(brand.tile.light);
    expect(favicon).toContain(brand.tile.dark);
  });
});
