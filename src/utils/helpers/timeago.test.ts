import { describe, it, expect } from "vitest";
import { timeAgo } from "./timeago";

describe("timeAgo", () => {
  const now = Date.UTC(2026, 11, 9, 12);
  const ago = (seconds: number, locale = "en") =>
    timeAgo(now - seconds * 1000, locale, now);

  it("says the largest whole unit that has passed", () => {
    expect(ago(20)).toBe("now");
    expect(ago(3 * 60 + 30)).toBe("3 minutes ago");
    expect(ago(2 * 3600)).toBe("2 hours ago");
    expect(ago(26 * 3600)).toBe("1 day ago");
    expect(ago(15 * 24 * 3600)).toBe("2 weeks ago");
  });

  it("speaks the reader's language", () => {
    expect(ago(3 * 60, "es")).toBe("hace 3 minutos");
  });
});
