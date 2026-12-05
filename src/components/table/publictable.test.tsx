import { describe, it, expect, vi } from "vitest";
import { render, screen } from "../../utils/test/test-wrapper";
import { Policy } from "../../utils/policies";
import {
  ENDGAME_PROGRESS_THRESHOLD,
  STATUS_CODES,
  USER_ACCESS_LEVELS
} from "../../utils/constants";
import type {
  AddressFilter,
  addressDetails,
  floorDetails,
  unitDetails
} from "../../utils/interface";
import { EMPTY_ADDRESS_FILTER } from "../../hooks/useAddressFilter";
import PublicTerritoryTable from "./publictable";

const cellRenders = vi.hoisted(() => ({ count: 0 }));

vi.mock("./address", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./address")>();
  const AddressStatus = actual.default;
  return {
    ...actual,
    default: (props: React.ComponentProps<typeof AddressStatus>) => {
      cellRenders.count++;
      return <AddressStatus {...props} />;
    }
  };
});

const policy = new Policy("tester", [
  {
    id: "t1",
    code: "C",
    description: "Chinese",
    isCountable: true,
    isDefault: true,
    sequence: 1
  }
]);

const unit = (id: string, status = STATUS_CODES.DEFAULT): unitDetails => ({
  id,
  number: id,
  note: "",
  type: [{ id: "t1", code: "C" }],
  status,
  nhcount: "0",
  dnctime: 0,
  floor: 1,
  sequence: 1
});

// Two floors, because a single-floor map never shows tallies.
const floors = (): floorDetails[] => [
  { floor: 2, units: [unit("a"), unit("b", STATUS_CODES.DONE)] },
  { floor: 1, units: [unit("c"), unit("d")] }
];

// The table reads nothing off the map but its progress.
const addressDetails = (progress: number) =>
  ({ aggregates: { value: progress } }) as addressDetails;

const setup = (
  progress: number,
  floorList = floors(),
  filter: AddressFilter = EMPTY_ADDRESS_FILTER
) =>
  render(
    <PublicTerritoryTable
      floors={floorList}
      filter={filter}
      addressDetails={addressDetails(progress)}
      policy={policy}
      maxUnitLength={2}
      handleUnitStatusUpdate={vi.fn()}
    />
  );

const tallies = () =>
  screen.queryAllByLabelText(/still to call on this floor/i);

describe("PublicTerritoryTable floor tallies", () => {
  it("stays hidden while most of the map still needs calling", () => {
    setup(6);
    expect(tallies()).toHaveLength(0);
  });

  it("stays hidden just below the endgame", () => {
    setup(ENDGAME_PROGRESS_THRESHOLD - 1);
    expect(tallies()).toHaveLength(0);
  });

  it("shows a count per floor once the map reaches its endgame", () => {
    setup(ENDGAME_PROGRESS_THRESHOLD);
    const shown = tallies();
    expect(shown).toHaveLength(2);
    expect(shown[0]).toHaveTextContent("1");
    expect(shown[1]).toHaveTextContent("2");
  });

  it("skips a floor that has nothing left", () => {
    setup(95, [
      { floor: 2, units: [unit("a", STATUS_CODES.DONE)] },
      { floor: 1, units: [unit("c")] }
    ]);
    expect(tallies()).toHaveLength(1);
  });

  it("shows no tallies on a single-floor map", () => {
    setup(95, [{ floor: 1, units: [unit("a"), unit("b")] }]);
    expect(tallies()).toHaveLength(0);
  });
});

describe("PublicTerritoryTable rendering", () => {
  // Every status change moves the map's progress, and the cells only care
  // whether it has crossed into the endgame.
  it("re-renders no address cell when progress moves short of the endgame", () => {
    const floorList = floors();
    const onUpdate = vi.fn();
    const table = (progress: number) => (
      <PublicTerritoryTable
        floors={floorList}
        filter={EMPTY_ADDRESS_FILTER}
        addressDetails={addressDetails(progress)}
        policy={policy}
        maxUnitLength={2}
        handleUnitStatusUpdate={onUpdate}
      />
    );
    const { rerender } = render(table(40));
    cellRenders.count = 0;
    rerender(table(41));
    expect(cellRenders.count).toBe(0);
  });
});

describe("PublicTerritoryTable filter", () => {
  const notHomeOnly = {
    statuses: [STATUS_CODES.NOT_HOME],
    types: []
  };
  const filteredFloors = (): floorDetails[] => [
    { floor: 2, units: [unit("a", STATUS_CODES.NOT_HOME), unit("b")] },
    { floor: 1, units: [unit("c"), unit("d", STATUS_CODES.NOT_HOME)] }
  ];
  const cell = (id: string) =>
    document.querySelector<HTMLElement>(`[data-id="${id}"]`)!;

  it("highlights the matches and dims the rest, leaving them inert", () => {
    setup(6, filteredFloors(), notHomeOnly);

    expect(cell("a")).toHaveClass("address-match");
    expect(cell("a")).not.toHaveClass("pointer-events-none");
    expect(cell("a").firstElementChild).not.toHaveClass("address-dimmed");
    expect(cell("b")).not.toHaveClass("address-match");
    expect(cell("b")).not.toHaveClass("available");
    expect(cell("b")).toHaveClass("pointer-events-none");
    expect(cell("b").firstElementChild).toHaveClass("address-dimmed");
  });

  it("counts only matching addresses, even before the endgame", () => {
    setup(6, filteredFloors(), notHomeOnly);
    const shown = tallies();
    expect(shown).toHaveLength(2);
    expect(shown[0]).toHaveTextContent("1");
    expect(shown[1]).toHaveTextContent("1");
  });
});

describe("PublicTerritoryTable layout controls", () => {
  const servant = new Policy(
    "servant",
    policy.options,
    undefined,
    undefined,
    USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE
  );
  const renderFor = (withHandlers: boolean, mapFloors = floors()) =>
    render(
      <PublicTerritoryTable
        floors={mapFloors}
        filter={EMPTY_ADDRESS_FILTER}
        addressDetails={addressDetails(6)}
        policy={servant}
        maxUnitLength={2}
        handleUnitStatusUpdate={vi.fn()}
        handleFloorDelete={withHandlers ? vi.fn() : undefined}
        handleUnitDelete={withHandlers ? vi.fn() : undefined}
      />
    );

  it("keeps floor and unit delete buttons out of the grid by default", () => {
    renderFor(false);
    expect(screen.queryAllByRole("button", { name: /delete/i })).toHaveLength(
      0
    );
  });

  it("shows a delete button per floor and per unit while removing", () => {
    renderFor(true);
    expect(
      screen.getAllByRole("button", { name: "Delete floor" })
    ).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Delete unit" })).toHaveLength(
      2
    );
  });

  it("counts unit numbers across every floor", () => {
    renderFor(true, [
      { floor: 2, units: [unit("a")] },
      { floor: 1, units: [unit("a"), unit("b")] }
    ]);
    expect(screen.getAllByRole("button", { name: "Delete unit" })).toHaveLength(
      1
    );
  });

  it("offers no delete for a map's last floor or last unit", () => {
    renderFor(true, [{ floor: 1, units: [unit("a")] }]);
    expect(screen.queryAllByRole("button", { name: /delete/i })).toHaveLength(
      0
    );
  });
});
