import { describe, it, expect, vi, beforeEach } from "vitest";
import type { AssistantProposal } from "../hooks/useAssistant";

const pb = vi.hoisted(() => ({
  getFirstItemOfList: vi.fn(),
  getList: vi.fn(),
  createData: vi.fn(),
  updateDataById: vi.fn(),
  deleteDataById: vi.fn(),
  callFunction: vi.fn()
}));

vi.mock("./pocketbase", () => ({
  ...pb,
  getUser: vi.fn(() => "admin"),
  pb: {
    collection: vi.fn(),
    filter: (expr: string, params: Record<string, string>) =>
      expr.replace(/\{:(\w+)\}/g, (_, name: string) => `"${params[name]}"`)
  }
}));
vi.mock("./analytics", () => ({
  ANALYTICS_EVENTS: { QUICK_LINK_GENERATED: "quick-link" },
  trackEvent: vi.fn()
}));
vi.mock("./addressUpdate", () => ({
  batchUpdateAddress: vi.fn(),
  fetchAddressOptionMap: vi.fn()
}));

const { runProposal, undoProposal } = await import("./assistantActions");

const base = {
  candidates: [],
  from: "",
  to: "",
  warnings: []
};
const member = (id: string, name: string) => ({
  id,
  name,
  email: "",
  role: "publisher",
  maps: [],
  groups: []
});

describe("assistant actions for groups, links and structure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pb.updateDataById.mockResolvedValue({ id: "saved" });
  });

  const move: AssistantProposal = {
    ...base,
    id: "p1",
    kind: "group_edit",
    data: {
      edits: [
        {
          group: "g1",
          name: "Group 1",
          members: ["u1", "u2"],
          remove: [{ name: "Bob", picked: "u2" }]
        },
        {
          group: "g2",
          name: "Group 2",
          members: [],
          add: [{ name: "Bob", picked: "u2" }]
        }
      ]
    }
  };

  it("moves someone between groups one member at a time, and undoes it", async () => {
    pb.getFirstItemOfList.mockImplementation(
      async (_c: string, filter: string) =>
        filter.includes('"g1"')
          ? { id: "g1", name: "Group 1", members: ["u1", "u2"] }
          : { id: "g2", name: "Group 2", members: [] }
    );
    const outcome = await runProposal({ proposal: move, congregation: "c1" });
    expect(outcome.status).toBe("done");
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "groups",
      "g1",
      { "members-": ["u2"] },
      expect.anything()
    );
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "groups",
      "g2",
      { "members+": ["u2"] },
      expect.anything()
    );

    pb.updateDataById.mockClear();
    const undone = await undoProposal(
      move,
      { status: "done", applied: outcome.applied },
      "c1",
      "changed"
    );
    expect(undone.status).toBe("undone");
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "groups",
      "g1",
      { "members+": ["u2"] },
      expect.anything()
    );
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "groups",
      "g2",
      { "members-": ["u2"] },
      expect.anything()
    );
  });

  it("stops a group change when a group was renamed since", async () => {
    pb.getFirstItemOfList.mockResolvedValue({
      id: "g1",
      name: "Renamed",
      members: []
    });
    expect(
      (await runProposal({ proposal: move, congregation: "c1" })).status
    ).toBe("stale");
    expect(pb.updateDataById).not.toHaveBeenCalled();
  });

  const swap: AssistantProposal = {
    ...base,
    id: "p2",
    kind: "link_members",
    target: { id: "m1", name: "Blk 301" },
    items: [{ id: "a1", map: "m1", label: "Ann Tan" }],
    people: [{ name: "Cara", picked: "u3" }],
    data: { before: ["u1"], remove: [{ name: "Ann", picked: "u1" }] }
  };
  const roster = [member("u1", "Ann Tan"), member("u3", "Cara Ong")];

  it("swaps a link's member, its name following them", async () => {
    pb.getFirstItemOfList.mockResolvedValue({
      id: "a1",
      assignees: ["u1"],
      publisher: "Ann Tan"
    });
    const outcome = await runProposal({
      proposal: swap,
      congregation: "c1",
      members: roster
    });
    expect(outcome.status).toBe("done");
    expect(pb.callFunction).toHaveBeenCalledWith(
      "/assignment/assignees",
      expect.objectContaining({
        body: { assignment: "a1", assignees: ["u3"], publisher: "Cara Ong" }
      })
    );
  });

  it("keeps a link's holders the roster lacks, and can undo the change", async () => {
    const add: AssistantProposal = {
      ...swap,
      people: [{ name: "Cara", picked: "u3" }],
      data: { before: ["u9", "u1"], remove: [] }
    };
    pb.getFirstItemOfList.mockResolvedValue({
      id: "a1",
      assignees: ["u9", "u1"],
      publisher: "Kept"
    });
    const outcome = await runProposal({
      proposal: add,
      congregation: "c1",
      members: roster
    });
    expect(outcome.status).toBe("done");
    expect(pb.callFunction).toHaveBeenCalledWith(
      "/assignment/assignees",
      expect.objectContaining({
        body: { assignment: "a1", assignees: ["u9", "u1", "u3"] }
      })
    );

    pb.callFunction.mockClear();
    pb.getFirstItemOfList.mockResolvedValue({
      id: "a1",
      assignees: ["u9", "u1", "u3"],
      publisher: "Kept"
    });
    const undone = await undoProposal(
      add,
      { status: "done", applied: outcome.applied },
      "c1",
      "changed",
      roster
    );
    expect(undone.status).toBe("undone");
  });

  it("stops a link change when its members moved since", async () => {
    pb.getFirstItemOfList.mockResolvedValue({
      id: "a1",
      assignees: ["u2"],
      publisher: "Someone"
    });
    expect(
      (await runProposal({ proposal: swap, congregation: "c1" })).status
    ).toBe("stale");
    expect(pb.callFunction).not.toHaveBeenCalled();
  });

  it("renames units only while the new numbers are free", async () => {
    const rename: AssistantProposal = {
      ...base,
      id: "p3",
      kind: "unit_rename",
      target: { id: "m1", name: "Blk 412" },
      data: { renames: [{ from: "01", to: "1A" }] }
    };
    pb.callFunction.mockResolvedValueOnce({ codes: ["01", "02"] });
    expect(
      (await runProposal({ proposal: rename, congregation: "c1" })).status
    ).toBe("done");
    expect(pb.callFunction).toHaveBeenLastCalledWith(
      "/map/code/rename",
      expect.objectContaining({ body: { map: "m1", from: "01", to: "1A" } })
    );

    pb.callFunction.mockReset();
    pb.callFunction.mockResolvedValueOnce({ codes: ["01", "1a"] });
    expect(
      (await runProposal({ proposal: rename, congregation: "c1" })).status
    ).toBe("stale");
    expect(pb.callFunction).toHaveBeenCalledTimes(1);
  });

  it("keeps the renames an Undo cut off partway, so Undo can finish them", async () => {
    const rename: AssistantProposal = {
      ...base,
      id: "p3",
      kind: "unit_rename",
      target: { id: "m1", name: "Blk 412" },
      data: {
        renames: [
          { from: "01", to: "1A" },
          { from: "02", to: "2A" }
        ]
      }
    };
    pb.callFunction
      .mockResolvedValueOnce({ codes: ["1A", "2A"] })
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error("offline"));
    const first = await undoProposal(
      rename,
      { status: "done" },
      "c1",
      "changed"
    );
    expect(first).toMatchObject({ status: "done", error: "offline" });
    expect(JSON.parse(first.applied!)).toEqual([{ from: "02", to: "2A" }]);

    pb.callFunction.mockReset();
    pb.callFunction
      .mockResolvedValueOnce({ codes: ["01", "2A"] })
      .mockResolvedValueOnce({});
    expect(
      await undoProposal(
        rename,
        { status: "done", applied: first.applied },
        "c1",
        "changed"
      )
    ).toMatchObject({ status: "undone" });
    expect(pb.callFunction).toHaveBeenLastCalledWith(
      "/map/code/rename",
      expect.objectContaining({ body: { map: "m1", from: "2A", to: "02" } })
    );
  });

  it("renames a unit to its own number in a new case", async () => {
    pb.callFunction.mockResolvedValueOnce({ codes: ["a", "b"] });
    expect(
      (
        await runProposal({
          proposal: {
            ...base,
            id: "p4",
            kind: "unit_rename",
            target: { id: "m1", name: "Blk 412" },
            data: { renames: [{ from: "a", to: "A" }] }
          },
          congregation: "c1"
        })
      ).status
    ).toBe("done");
  });

  it("does not report a territory code changed when the write was cut off", async () => {
    pb.getFirstItemOfList.mockResolvedValue({ id: "t1", code: "T1" });
    pb.updateDataById.mockResolvedValue(undefined);
    expect(
      (
        await runProposal({
          proposal: {
            ...base,
            id: "p5",
            kind: "territory_code",
            target: { id: "t1", name: "T1" },
            from: "T1",
            to: "T2"
          },
          congregation: "c1"
        })
      ).status
    ).not.toBe("done");
  });

  it("undoes the rest of a group change when one group was deleted since", async () => {
    pb.getFirstItemOfList.mockImplementation(
      async (_c: string, filter: string) =>
        filter.includes('"g1"')
          ? { id: "g1", name: "Group 1", members: ["u1", "u2"] }
          : { id: "g2", name: "Group 2", members: [] }
    );
    const outcome = await runProposal({ proposal: move, congregation: "c1" });
    pb.updateDataById.mockClear();
    pb.getFirstItemOfList.mockImplementation(
      async (_c: string, filter: string) =>
        filter.includes('"g1"')
          ? { id: "g1", name: "Group 1", members: ["u1"] }
          : null
    );
    const undone = await undoProposal(
      move,
      { status: "done", applied: outcome.applied },
      "c1",
      "changed"
    );
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "groups",
      "g1",
      { "members+": ["u2"] },
      expect.anything()
    );
    expect(undone.status).not.toBe("undone");
  });

  it("does not call a deleted group put back when another group took its name", async () => {
    const drop: AssistantProposal = {
      ...base,
      id: "p5",
      kind: "group_edit",
      data: {
        edits: [
          { group: "gOld", name: "North", delete: true, members: ["u1", "u2"] }
        ]
      }
    };
    // Another admin made a new North after the card ran.
    pb.getFirstItemOfList.mockResolvedValue({
      id: "gOther",
      name: "North",
      members: ["u7"]
    });
    const undone = await undoProposal(
      drop,
      {
        status: "done",
        applied: JSON.stringify({
          created: {},
          renamed: [],
          deleted: { "0": { name: "North", members: ["u1", "u2"] } },
          added: {},
          removed: {}
        })
      },
      "c1",
      "changed"
    );
    expect(pb.createData).not.toHaveBeenCalled();
    expect(undone.status).not.toBe("undone");
  });

  it("reorders maps only from the order the card showed", async () => {
    const order: AssistantProposal = {
      ...base,
      id: "p4",
      kind: "map_order",
      target: { id: "t1", name: "T01" },
      data: {
        before: [
          { id: "m1", name: "A" },
          { id: "m2", name: "B" }
        ],
        after: [
          { id: "m2", name: "B" },
          { id: "m1", name: "A" }
        ]
      }
    };
    pb.getList.mockResolvedValue([{ id: "m1" }, { id: "m2" }]);
    expect(
      (await runProposal({ proposal: order, congregation: "c1" })).status
    ).toBe("done");
    expect(pb.callFunction).toHaveBeenCalledWith(
      "/maps/sequence",
      expect.objectContaining({
        body: { territory_id: "t1", map_ids: ["m2", "m1"] },
        headers: { "X-Source": "assistant" }
      })
    );
    pb.getList.mockResolvedValue([{ id: "m2" }, { id: "m1" }]);
    pb.callFunction.mockClear();
    expect(
      (await runProposal({ proposal: order, congregation: "c1" })).status
    ).toBe("stale");
    expect(pb.callFunction).not.toHaveBeenCalled();
  });

  it("gives out a batch's links in turn and carries on past one that fails", async () => {
    const batch: AssistantProposal = {
      ...base,
      id: "p5",
      kind: "group_links",
      target: { id: "t1", name: "T05" },
      people: [
        { name: "Ann", picked: "u1" },
        { name: "Bob" },
        { name: "Cara", picked: "u3" }
      ],
      data: { near_me: false, rows: [[0, 1], [2]] }
    };
    pb.callFunction
      .mockResolvedValueOnce({ linkId: "l1", mapName: "Blk 1" })
      .mockRejectedValueOnce(new Error("no maps left"));
    const outcome = await runProposal({ proposal: batch, congregation: "c1" });
    expect(outcome.status).toBe("done");
    expect(outcome.recordIds).toEqual(["l1"]);
    expect(outcome.error).toContain("Cara: no maps left");
    expect(pb.callFunction).toHaveBeenNthCalledWith(
      1,
      "/territory/link",
      expect.objectContaining({
        body: {
          territory: "t1",
          publisher: "Ann, Bob",
          assignees: ["u1"],
          accounts_only: false
        }
      })
    );
    // Everyone on Cara's link has an account, so a copy passed on opens nothing.
    expect(pb.callFunction).toHaveBeenNthCalledWith(
      2,
      "/territory/link",
      expect.objectContaining({
        body: expect.objectContaining({
          assignees: ["u3"],
          accounts_only: true
        })
      })
    );
  });
});

describe("assistant changes to many maps", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pb.updateDataById.mockResolvedValue({ id: "saved" });
    pb.callFunction.mockResolvedValue({});
  });
  const edit = (
    change: string,
    targets: Record<string, unknown>[],
    extra: Record<string, unknown> = {}
  ): AssistantProposal => ({
    ...base,
    id: "e1",
    kind: "maps_edit",
    data: { change, targets, ...extra }
  });

  it("adds floors to each building, skips one changed since, and undoes the rest", async () => {
    const floors = edit(
      "floor_add",
      [
        {
          id: "m1",
          name: "Blk 1",
          territory_id: "t1",
          new_floors: [13, 14],
          edge: 12,
          units: ["01"]
        },
        {
          id: "m2",
          name: "Blk 2",
          territory_id: "t1",
          new_floors: [13],
          edge: 12,
          units: ["01"]
        }
      ],
      { where: "top" }
    );
    // Blk 2's top floor is 13 now: someone added a floor since.
    pb.getFirstItemOfList.mockImplementation(
      async (_c: string, filter: string) =>
        filter.includes('"m2"') ? { floor: 13 } : { floor: 12 }
    );
    const progress = vi.fn();
    const outcome = await runProposal({
      proposal: floors,
      congregation: "c1",
      onProgress: progress
    });
    expect(outcome).toMatchObject({ status: "done", skipped: 1 });
    expect(
      pb.callFunction.mock.calls.filter((c) => c[0] === "/map/floor/add")
    ).toHaveLength(2);
    expect(pb.callFunction).toHaveBeenCalledWith(
      "/map/floor/add",
      expect.objectContaining({ body: { map: "m1", add_higher: true } })
    );
    expect(progress).toHaveBeenLastCalledWith(2);

    // Undo takes the top floor off first, then the one below it.
    pb.callFunction.mockClear();
    pb.getList.mockResolvedValue([{ id: "h", status: "not_done", notes: "" }]);
    const undone = await undoProposal(
      floors,
      { status: "done", applied: outcome.applied },
      "c1",
      "changed"
    );
    expect(undone.status).toBe("undone");
    expect(
      pb.callFunction.mock.calls.map((c) => [c[0], c[1].body.floor])
    ).toEqual([
      ["/map/floor/remove", 14],
      ["/map/floor/remove", 13]
    ]);
  });

  it("keeps a map left part done for Undo, and keeps one whose undo fails for another try", async () => {
    const floors = edit(
      "floor_add",
      [
        {
          id: "m1",
          name: "Blk 1",
          territory_id: "t1",
          new_floors: [13, 14],
          edge: 12,
          units: ["01"]
        },
        {
          id: "m2",
          name: "Blk 2",
          territory_id: "t1",
          new_floors: [13],
          edge: 12,
          units: ["01"]
        }
      ],
      { where: "top" }
    );
    pb.getFirstItemOfList.mockResolvedValue({ floor: 12 });
    // Blk 1's second floor fails to save.
    pb.callFunction
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({});
    const outcome = await runProposal({ proposal: floors, congregation: "c1" });
    expect(outcome).toMatchObject({
      status: "done",
      error: "Blk 1: offline"
    });
    expect(JSON.parse(outcome.applied!)).toEqual({ "0": "[13]", "1": "[13]" });

    // Undo removes only the floor Blk 1 got, and goes on past Blk 2 failing.
    pb.callFunction.mockReset();
    pb.callFunction.mockImplementation(async (_path: string, { body }) => {
      if (body.map === "m2") throw new Error("gone");
      return {};
    });
    pb.getList.mockResolvedValue([{ id: "h", status: "not_done", notes: "" }]);
    const undone = await undoProposal(
      floors,
      { status: "done", applied: outcome.applied },
      "c1",
      "changed"
    );
    expect(undone).toMatchObject({ status: "done", failed: 1, skipped: 0 });
    expect(JSON.parse(undone.applied!)).toEqual({ "1": "[13]" });
    expect(pb.callFunction).toHaveBeenCalledWith(
      "/map/floor/remove",
      expect.objectContaining({ body: { map: "m1", floor: 13 } })
    );
    expect(pb.callFunction).not.toHaveBeenCalledWith(
      "/map/floor/remove",
      expect.objectContaining({ body: { map: "m1", floor: 14 } })
    );

    // Undo again takes back only Blk 2, now that it works.
    pb.callFunction.mockReset();
    pb.callFunction.mockResolvedValue({});
    expect(
      await undoProposal(
        floors,
        { status: "done", applied: undone.applied },
        "c1",
        "changed"
      )
    ).toMatchObject({ status: "undone" });
    expect(pb.callFunction).toHaveBeenCalledTimes(1);
    expect(pb.callFunction).toHaveBeenCalledWith(
      "/map/floor/remove",
      expect.objectContaining({ body: { map: "m2", floor: 13 } })
    );
  });

  it("leaves added units that were visited since when undoing", async () => {
    const units = edit("unit_add", [
      { id: "m1", name: "Blk 1", territory_id: "t1", units: ["15"], floors: 4 }
    ]);
    pb.getList.mockResolvedValueOnce([]);
    const outcome = await runProposal({ proposal: units, congregation: "c1" });
    expect(pb.callFunction).toHaveBeenCalledWith(
      "/map/code/add",
      expect.objectContaining({ body: { map: "m1", codes: ["15"] } })
    );
    pb.getList.mockResolvedValueOnce([{ id: "h", status: "done", notes: "" }]);
    expect(
      await undoProposal(
        units,
        { status: "done", applied: outcome.applied },
        "c1",
        "changed"
      )
    ).toMatchObject({ status: "done" });
    expect(pb.callFunction).not.toHaveBeenCalledWith(
      "/map/code/delete",
      expect.anything()
    );
  });

  it("moves and renames each map only from where the card found it", async () => {
    const move = edit(
      "move",
      [
        { id: "m1", name: "Blk 1", territory_id: "t1", from: "T01" },
        { id: "m2", name: "Blk 2", territory_id: "t1", from: "T01" }
      ],
      { to_territory: "T05", to_territory_id: "t5" }
    );
    pb.getFirstItemOfList.mockImplementation(
      async (_c: string, filter: string) =>
        filter.includes('"m1"')
          ? { id: "m1", territory: "t1" }
          : { id: "m2", territory: "t9" }
    );
    expect(
      await runProposal({ proposal: move, congregation: "c1" })
    ).toMatchObject({ status: "done", skipped: 1 });
    expect(pb.callFunction).toHaveBeenCalledTimes(1);
    expect(pb.callFunction).toHaveBeenCalledWith(
      "/map/territory/update",
      expect.objectContaining({
        body: { map: "m1", new_territory: "t5", old_territory: "t1" }
      })
    );

    const rename = edit("rename", [
      {
        id: "m1",
        name: "Blk 1",
        territory_id: "t1",
        to: "Block 1",
        value: "Block 1",
        previous: "Blk 1"
      }
    ]);
    pb.getFirstItemOfList.mockResolvedValue({ id: "m1", description: "Blk 1" });
    expect(
      (await runProposal({ proposal: rename, congregation: "c1" })).status
    ).toBe("done");
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "maps",
      "m1",
      { description: "Block 1" },
      expect.anything()
    );
  });

  it("places only the maps given a location, and undoes each", async () => {
    const places = edit("location", [
      {
        id: "m1",
        name: "Blk 1",
        territory_id: "t1",
        address: "1 Main St",
        previous: ""
      },
      {
        id: "m2",
        name: "Blk 2",
        territory_id: "t1",
        address: "2 Main St",
        previous: ""
      }
    ]);
    pb.getFirstItemOfList.mockResolvedValue({ id: "m1", coordinates: "" });
    const outcome = await runProposal({
      proposal: places,
      congregation: "c1",
      locations: { "1": { lat: 1.3, lng: 103.8 } }
    });
    expect(outcome.status).toBe("done");
    expect(pb.updateDataById).toHaveBeenCalledTimes(1);
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "maps",
      "m2",
      { coordinates: JSON.stringify({ lat: 1.3, lng: 103.8 }) },
      expect.anything()
    );

    pb.updateDataById.mockClear();
    pb.getFirstItemOfList.mockResolvedValue({
      id: "m2",
      coordinates: { lat: 1.3, lng: 103.8 }
    });
    expect(
      (
        await undoProposal(
          places,
          { status: "done", applied: outcome.applied },
          "c1",
          "changed"
        )
      ).status
    ).toBe("undone");
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "maps",
      "m2",
      { coordinates: null },
      expect.anything()
    );
  });
});

describe("assistant onboarding", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pb.updateDataById.mockResolvedValue({ id: "saved" });
  });
  const onboard: AssistantProposal = {
    ...base,
    id: "ob1",
    kind: "onboard",
    to: "publisher",
    data: {
      groups: [{ id: "g2", name: "Group 2" }],
      people: [
        {
          name: "Ann",
          picked: "u1",
          candidates: [{ userId: "u1", name: "Ann", email: "a@x" }]
        },
        {
          name: "Cara",
          picked: "u4",
          candidates: [
            { userId: "u4", name: "Cara", email: "c@x", role: "conductor" }
          ]
        },
        { name: "Dan", candidates: [] }
      ]
    }
  };

  it("gives a role only to those without one, puts everyone in the group, and undoes it", async () => {
    pb.getFirstItemOfList.mockImplementation(
      async (collection: string, filter: string) => {
        if (collection === "groups") return { id: "g2", members: ["u9"] };
        if (filter.includes('user="u4"'))
          return { id: "r4", role: "conductor" };
        if (filter.includes('id="r1"')) return { id: "r1", role: "publisher" };
        return null;
      }
    );
    pb.createData.mockResolvedValue({ id: "r1" });
    const outcome = await runProposal({
      proposal: onboard,
      congregation: "c1"
    });
    expect(outcome.status).toBe("done");
    expect(pb.createData).toHaveBeenCalledTimes(1);
    expect(pb.createData).toHaveBeenCalledWith(
      "roles",
      { user: "u1", congregation: "c1", role: "publisher" },
      expect.anything()
    );
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "groups",
      "g2",
      { "members+": ["u1", "u4"] },
      expect.anything()
    );

    pb.deleteDataById.mockResolvedValue(true);
    const undone = await undoProposal(
      onboard,
      { status: "done", applied: outcome.applied },
      "c1",
      "changed"
    );
    expect(undone.status).toBe("undone");
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "groups",
      "g2",
      { "members-": ["u1", "u4"] },
      expect.anything()
    );
    expect(pb.deleteDataById).toHaveBeenCalledWith(
      "roles",
      "r1",
      expect.anything()
    );
  });

  it("gives the role to someone not on the roster yet, as nobody new is", async () => {
    pb.getFirstItemOfList.mockResolvedValue(null);
    pb.createData.mockResolvedValue({ id: "r1" });
    const outcome = await runProposal({
      proposal: {
        ...onboard,
        data: {
          groups: [],
          people: [
            {
              name: "Ann",
              picked: "u1",
              candidates: [{ userId: "u1", name: "Ann", email: "a@x" }]
            },
            // A pick the card never offered is ignored.
            { name: "Eve", picked: "u5", candidates: [] }
          ]
        }
      },
      congregation: "c1",
      members: []
    });
    expect(outcome.status).toBe("done");
    expect(pb.createData).toHaveBeenCalledTimes(1);
    expect(pb.createData).toHaveBeenCalledWith(
      "roles",
      { user: "u1", congregation: "c1", role: "publisher" },
      expect.anything()
    );
  });

  it("still takes the roles back when the group was deleted since", async () => {
    pb.getFirstItemOfList.mockImplementation(
      async (collection: string, filter: string) =>
        collection === "groups"
          ? null
          : filter.includes('id="r1"')
            ? { id: "r1", role: "publisher" }
            : null
    );
    pb.deleteDataById.mockResolvedValue(true);
    const undone = await undoProposal(
      onboard,
      {
        status: "done",
        applied: JSON.stringify({
          granted: { u1: "r1" },
          grouped: { g2: ["u1"] }
        })
      },
      "c1",
      "changed"
    );
    expect(pb.updateDataById).not.toHaveBeenCalled();
    expect(pb.deleteDataById).toHaveBeenCalledWith(
      "roles",
      "r1",
      expect.anything()
    );
    expect(undone.status).not.toBe("undone");
  });

  it("puts a removed role back as a restore, so no welcome email goes out", async () => {
    pb.getFirstItemOfList.mockResolvedValue(null);
    pb.createData.mockResolvedValue({ id: "r9" });
    const lee = { userId: "u1", roleId: "r1", name: "Bro Lee", email: "" };
    const undone = await undoProposal(
      {
        ...base,
        id: "p9",
        kind: "role_revoke",
        candidates: [lee],
        from: "conductor"
      },
      { status: "done", candidate: lee, roleId: "r1" },
      "c1",
      "changed"
    );

    expect(undone.status).toBe("undone");
    expect(pb.createData).toHaveBeenCalledWith(
      "roles",
      { user: "u1", congregation: "c1", role: "conductor" },
      expect.objectContaining({ query: { restore: "true" } })
    );
  });

  it("leaves a role changed since by another admin", async () => {
    pb.getFirstItemOfList.mockResolvedValue({ id: "r1", role: "conductor" });
    const undone = await undoProposal(
      onboard,
      {
        status: "done",
        applied: JSON.stringify({ granted: { u1: "r1" }, grouped: {} })
      },
      "c1",
      "changed"
    );
    expect(undone.status).toBe("done");
    expect(pb.deleteDataById).not.toHaveBeenCalled();
  });
});
