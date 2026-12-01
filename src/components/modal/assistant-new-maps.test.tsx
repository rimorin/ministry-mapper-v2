import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, userEvent, waitFor } from "@/utils/test";
import type { AssistantProposal } from "../../hooks/useAssistant";

const { geocodeMock } = vi.hoisted(() => ({ geocodeMock: vi.fn() }));
vi.mock("../../utils/geocode", () => ({ geocodeAddress: geocodeMock }));

const { default: AssistantNewMaps, allMapsPlaced } =
  await import("./assistant-new-maps");

const plan = {
  name: "Blk 412",
  type: "multi",
  lowest_floor: 2,
  top_floor: 13,
  floors: 12,
  homes: 96,
  units: Array.from({ length: 8 }, (_, i) => String(671 + i * 2)),
  address: "412 Bedok North Ave 2"
};
const proposal: AssistantProposal = {
  id: "p1",
  kind: "maps_create",
  candidates: [],
  from: "",
  to: "",
  warnings: [],
  data: { maps: [plan], homes: 96 }
};

describe("AssistantNewMaps", () => {
  beforeEach(() => {
    geocodeMock.mockReset();
  });

  it("looks up the address and sets the location the admin accepts", async () => {
    geocodeMock.mockResolvedValue({
      lat: 1.33,
      lng: 103.93,
      formatted: "412 Bedok North Avenue 2, Singapore 460412"
    });
    const onStatus = vi.fn();
    render(
      <AssistantNewMaps
        proposal={proposal}
        editable
        origin="SG"
        onStatus={onStatus}
      />
    );
    expect(
      screen.getByText(/Floors 2 to 13, 8 units a floor/i)
    ).toBeInTheDocument();
    expect(screen.getByText("96 homes in all")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByText(/Found: 412 Bedok North Avenue 2/)
      ).toBeInTheDocument()
    );
    expect(geocodeMock).toHaveBeenCalledWith(
      "412 Bedok North Ave 2",
      "SG",
      expect.anything()
    );
    await userEvent.click(screen.getByRole("button", { name: "Use this" }));
    expect(onStatus).toHaveBeenCalledWith({
      locations: { "0": { lat: 1.33, lng: 103.93 } }
    });
  });

  it("starts at the file's coordinates without looking the address up", async () => {
    const onStatus = vi.fn();
    render(
      <AssistantNewMaps
        proposal={{
          ...proposal,
          data: { maps: [{ ...plan, lat: 1.3721, lng: 103.9475 }], homes: 96 }
        }}
        editable
        onStatus={onStatus}
      />
    );
    expect(
      screen.getByText(/Found: 1.3721, 103.9475 from the file/)
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Use this" }));
    expect(onStatus).toHaveBeenCalledWith({
      locations: { "0": { lat: 1.3721, lng: 103.9475 } }
    });
    expect(geocodeMock).not.toHaveBeenCalled();
  });

  it("names the floors a building does not have", () => {
    geocodeMock.mockResolvedValue(null);
    render(
      <AssistantNewMaps
        proposal={{
          ...proposal,
          data: {
            maps: [{ ...plan, floors: 9, skip_floors: [4, 13, 14] }],
            homes: 72
          }
        }}
        editable={false}
        onStatus={vi.fn()}
      />
    );
    expect(
      screen.getByText(/Floors 2 to 13 without 4, 13, 14, 8 units a floor/i)
    ).toBeInTheDocument();
  });

  it("asks to pick on the map when the address is not found", async () => {
    geocodeMock.mockResolvedValue(null);
    render(
      <AssistantNewMaps proposal={proposal} editable onStatus={vi.fn()} />
    );
    await waitFor(() =>
      expect(
        screen.getByText(/was not found; pick it on the map/)
      ).toBeInTheDocument()
    );
    expect(
      screen.getByRole("button", { name: "Pick on map" })
    ).toBeInTheDocument();
  });

  // A card of many maps, as from a spreadsheet: the first not found.
  const many: AssistantProposal = {
    ...proposal,
    data: {
      maps: Array.from({ length: 12 }, (_, i) => ({
        ...plan,
        name: `Blk ${501 + i}`,
        address: `${501 + i} Tampines St 51`
      })),
      homes: 1152
    }
  };

  it("looks addresses up a few at a time, and places every found map at once", async () => {
    let running = 0;
    let most = 0;
    geocodeMock.mockImplementation(async (address: string) => {
      running++;
      most = Math.max(most, running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running--;
      return address.startsWith("501 ")
        ? null
        : { lat: 1, lng: Number(address.slice(0, 3)), formatted: address };
    });
    const onStatus = vi.fn();
    const { rerender } = render(
      <AssistantNewMaps proposal={many} editable onStatus={onStatus} />
    );
    await waitFor(() => expect(geocodeMock).toHaveBeenCalledTimes(12));
    expect(most).toBeLessThanOrEqual(3);
    const useAll = await screen.findByRole("button", {
      name: "Use all 11 found"
    });
    expect(
      screen.getByText("0 of 12 maps have a location")
    ).toBeInTheDocument();
    await userEvent.click(useAll);
    const locations = onStatus.mock.calls[0][0].locations;
    expect(Object.keys(locations)).toHaveLength(11);
    expect(locations["0"]).toBeUndefined();
    expect(locations["11"]).toEqual({ lat: 1, lng: 512 });

    rerender(
      <AssistantNewMaps
        proposal={many}
        state={{ status: "idle", locations }}
        editable
        onStatus={vi.fn()}
      />
    );
    expect(await screen.findByText("· 512 Tampines St 51")).toBeInTheDocument();
  });

  it("folds each map's units away and can show only the maps to place", async () => {
    geocodeMock.mockResolvedValue(null);
    const locations = Object.fromEntries(
      Array.from({ length: 11 }, (_, i) => [String(i + 1), { lat: 1, lng: 2 }])
    );
    render(
      <AssistantNewMaps
        proposal={many}
        state={{ status: "idle", locations }}
        editable
        onStatus={vi.fn()}
      />
    );
    await waitFor(() => expect(geocodeMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/^671, 673/)).not.toBeInTheDocument();
    await userEvent.click(
      screen.getAllByRole("button", { name: "Show units" })[0]
    );
    expect(screen.getByText(/^671, 673/)).toBeInTheDocument();

    expect(screen.getAllByText("Blk 512")).toHaveLength(1);
    await userEvent.click(
      screen.getByRole("button", { name: "Only maps to place" })
    );
    expect(screen.getByText("Blk 501")).toBeInTheDocument();
    expect(screen.queryByText("Blk 512")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Show all maps" })
    );
    expect(screen.getByText("Blk 512")).toBeInTheDocument();
  });

  it("needs every map placed before confirming", () => {
    expect(allMapsPlaced(proposal)).toBe(false);
    expect(
      allMapsPlaced(proposal, {
        status: "idle",
        locations: { "0": { lat: 1, lng: 2 } }
      })
    ).toBe(true);
  });
});
