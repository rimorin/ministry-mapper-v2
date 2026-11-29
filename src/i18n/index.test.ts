import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";

describe("page language", () => {
  it("keeps browser translation off the page", () => {
    expect(readFileSync("index.html", "utf-8")).toMatch(
      /<html[^>]*\btranslate="no"/
    );
  });
});
