import { describe, it, expect } from "vitest";
import normalizeEmail from "./normalizeemail";

describe("normalizeEmail", () => {
  it("trims and lowercases the email", () => {
    expect(normalizeEmail(" Jane.Tan@iCloud.com ")).toBe("jane.tan@icloud.com");
  });
});
