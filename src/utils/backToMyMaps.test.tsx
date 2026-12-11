import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/utils/test";
import TopNavbar from "../components/navigation/topnavbar";
import { FROM_MY_MAPS } from "./backToMyMaps";

describe("the way back to My Maps", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    history.replaceState(null, "");
  });

  it("goes back to the list the map was opened from", async () => {
    history.pushState(FROM_MY_MAPS, "", "/map/link1");
    const back = vi.spyOn(history, "back").mockImplementation(() => {});
    render(<TopNavbar title="Blk 100A" showMyLinks />);

    await userEvent.click(screen.getByRole("link", { name: "My Maps" }));
    expect(back).toHaveBeenCalledOnce();
    expect(location.pathname).toBe("/map/link1");
  });

  it("opens the list in the map's place when it came from elsewhere", async () => {
    history.pushState(null, "", "/map/link1");
    const back = vi.spyOn(history, "back");
    render(<TopNavbar title="Blk 100A" showMyLinks />);

    await userEvent.click(screen.getByRole("link", { name: "My Maps" }));
    expect(back).not.toHaveBeenCalled();
    expect(location.pathname).toBe("/");
  });
});
