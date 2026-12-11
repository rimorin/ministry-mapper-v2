import { afterEach, describe, expect, it, vi } from "vitest";
import { geocodeAddress } from "./geocode";

describe("geocodeAddress", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps every card's lookups within a few at a time", async () => {
    let running = 0;
    let most = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        running++;
        most = Math.max(most, running);
        await new Promise((resolve) => setTimeout(resolve, 5));
        running--;
        return new Response(
          JSON.stringify({
            features: [
              { properties: { formatted: "Blk 1", lat: 1.3, lon: 103.8 } }
            ]
          })
        );
      })
    );
    // Two cards of new maps, each looking up all of its maps at once.
    const cardOne = Array.from({ length: 6 }, (_, i) =>
      geocodeAddress(`${i} Tampines St 51`)
    );
    const cardTwo = Array.from({ length: 6 }, (_, i) =>
      geocodeAddress(`${i} Bedok North Ave 2`)
    );
    const found = await Promise.all([...cardOne, ...cardTwo]);
    expect(most).toBe(3);
    expect(found).toHaveLength(12);
    expect(found[0]).toEqual({ lat: 1.3, lng: 103.8, formatted: "Blk 1" });
  });

  it("frees its turn when a lookup fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const failed = await Promise.allSettled(
      Array.from({ length: 4 }, () => geocodeAddress("Blk 1"))
    );
    expect(failed.every((r) => r.status === "rejected")).toBe(true);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ features: [] })))
    );
    await expect(geocodeAddress("Blk 2")).resolves.toBeNull();
  });

  it("looks up an address once a visit, and a miss again", async () => {
    const lookup = vi.fn(
      async (url: string) =>
        new Response(
          JSON.stringify({
            features: url.includes("Nowhere")
              ? []
              : [{ properties: { formatted: "Blk 9", lat: 1.3, lon: 103.9 } }]
          })
        )
    );
    vi.stubGlobal("fetch", lookup);
    await geocodeAddress("9 Simei St 1", "SG");
    await geocodeAddress("Nowhere", "SG");
    await expect(geocodeAddress("9 Simei St 1", "SG")).resolves.toEqual({
      lat: 1.3,
      lng: 103.9,
      formatted: "Blk 9"
    });
    await geocodeAddress("Nowhere", "SG");
    expect(lookup).toHaveBeenCalledTimes(3);
  });
});
