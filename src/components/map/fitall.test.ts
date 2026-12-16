import { describe, it, expect } from "vitest";
import { initialView } from "./fitall";
import { DEFAULT_COORDINATES } from "../../utils/constants";

describe("initialView", () => {
  it("fits the map to two or more points", () => {
    const view = initialView(
      [
        { lat: 1.3, lng: 103.8 },
        { lat: 1.31, lng: 103.81 }
      ],
      undefined,
      17
    );
    expect(view).toHaveProperty("bounds");
  });

  it("centres on the given point when there are too few to frame", () => {
    expect(initialView([], { lat: 1.3, lng: 103.8 }, 17)).toEqual({
      center: [1.3, 103.8],
      zoom: 17
    });
  });

  it("opens on the default centre for a map saved without a location", () => {
    const { lat, lng } = DEFAULT_COORDINATES.Singapore;
    expect(initialView([], undefined, 17)).toEqual({
      center: [lat, lng],
      zoom: 17
    });
    expect(initialView([], null as unknown as undefined, 17)).toEqual({
      center: [lat, lng],
      zoom: 17
    });
  });
});
