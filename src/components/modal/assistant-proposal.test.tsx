import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, userEvent } from "@/utils/test";
import AssistantProposalCard from "./assistant-proposal";
import type {
  AssistantProposal,
  ProposalState
} from "../../hooks/useAssistant";

const lee = {
  userId: "u1",
  roleId: "r1",
  name: "Bro Lee",
  email: "lee@example.com"
};
const change: AssistantProposal = {
  id: "p1",
  kind: "role_change",
  candidates: [lee],
  from: "conductor",
  to: "read_only",
  warnings: []
};
const handlers = {
  onStatus: vi.fn(),
  onConfirm: vi.fn(),
  onUndo: vi.fn(),
  onAskAgain: vi.fn(),
  onShareLocation: vi.fn()
};

const show = (
  proposal: AssistantProposal,
  state?: ProposalState,
  actionable = true,
  online = true,
  extra: Partial<typeof handlers> = {}
) =>
  render(
    <AssistantProposalCard
      proposal={proposal}
      state={state}
      actionable={actionable}
      online={online}
      onStatus={handlers.onStatus}
      onConfirm={handlers.onConfirm}
      onUndo={handlers.onUndo}
      {...extra}
    />
  );

describe("AssistantProposalCard", () => {
  beforeEach(() => vi.clearAllMocks());

  describe("a share link's accounts", () => {
    const link: AssistantProposal = {
      id: "p1",
      kind: "share_link",
      candidates: [],
      from: "",
      to: "",
      warnings: [],
      target: { id: "m1", name: "Blk 100B" },
      value: "John Tan, Sis Ong",
      linkType: "normal",
      hours: 4,
      people: [
        { name: "John Tan", picked: "u1" },
        { name: "Sis Ong", suggested: ["u2"] }
      ]
    };
    const members = [
      {
        id: "u1",
        name: "John Tan",
        email: "john@example.com",
        role: "publisher",
        maps: [],
        groups: []
      },
      {
        id: "u2",
        name: "Ong Mei Ling",
        email: "",
        role: "publisher",
        maps: [],
        groups: []
      }
    ];
    const showLink = (state?: ProposalState, roster = members) =>
      render(
        <AssistantProposalCard
          proposal={link}
          state={state}
          actionable
          online
          members={roster}
          {...handlers}
        />
      );

    it("starts with the sure match and offers the unsure one", async () => {
      showLink();

      // Chosen: a chip. Only suggested: a button to add it.
      expect(screen.getByText("Sis Ong may be")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "John Tan" })
      ).not.toBeInTheDocument();
      await userEvent.click(
        screen.getByRole("button", { name: "Ong Mei Ling" })
      );
      expect(handlers.onStatus).toHaveBeenCalledWith({
        assignees: ["u1", "u2"]
      });
    });

    it("says who a partial name was taken to be, and tells same-named members apart", () => {
      const twins = [
        {
          id: "u1",
          name: "John Tan",
          email: "john@example.com",
          role: "publisher",
          maps: [],
          groups: []
        },
        {
          id: "u3",
          name: "John Tan",
          email: "jt@example.com",
          role: "publisher",
          maps: [],
          groups: []
        },
        {
          id: "u2",
          name: "Ong Mei Ling",
          email: "",
          role: "publisher",
          maps: [],
          groups: []
        }
      ];
      render(
        <AssistantProposalCard
          proposal={{
            ...link,
            people: [
              { name: "John", suggested: ["u1", "u3"] },
              { name: "Sis Ong", picked: "u2" },
              { name: "ong mei ling", picked: "u2" }
            ]
          }}
          actionable
          online
          members={twins}
          {...handlers}
        />
      );

      expect(
        screen.getByRole("button", { name: "John Tan · john@example.com" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "John Tan · jt@example.com" })
      ).toBeInTheDocument();
      expect(screen.getByText("Sis Ong is Ong Mei Ling.")).toBeInTheDocument();
      // A member's own name needs no saying.
      expect(
        screen.queryByText("ong mei ling is Ong Mei Ling.")
      ).not.toBeInTheDocument();
    });

    it("shows no accounts until the roster has loaded", () => {
      showLink(undefined, []);
      expect(screen.queryByText("Accounts")).not.toBeInTheDocument();
    });

    it("keeps Share while someone named has no account", () => {
      showLink({ status: "done", recordId: "link1", assignees: ["u1"] });
      expect(screen.getByText("In My Maps for John Tan")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Copy link" })
      ).toBeInTheDocument();
    });

    it("claims no accounts for a link reopened from history", () => {
      // History keeps the link, not who it went to: the picks are no record.
      showLink({ status: "done", recordId: "link1" });
      expect(screen.queryByText(/In My Maps for/)).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Copy link" })
      ).toBeInTheDocument();
    });

    it("drops Share once everyone named has the map in their account", () => {
      showLink({ status: "done", recordId: "link1", assignees: ["u1", "u2"] });
      expect(
        screen.getByText("In My Maps for John Tan, Ong Mei Ling")
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Copy link" })
      ).not.toBeInTheDocument();
    });
  });

  it("confirms a plain change straight away", async () => {
    show(change);
    expect(screen.getByText("Bro Lee")).toBeInTheDocument();
    expect(screen.getByText("lee@example.com")).toBeInTheDocument();
    expect(screen.getByText("Conductor")).toBeInTheDocument();
    expect(screen.getByText("Read Only")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Change access" })
    );
    expect(handlers.onConfirm).toHaveBeenCalledWith(lee);
    expect(handlers.onStatus).not.toHaveBeenCalled();
  });

  it("asks twice before removing an administrator", async () => {
    const removal: AssistantProposal = {
      ...change,
      kind: "role_revoke",
      from: "administrator",
      to: "",
      warnings: ["removes_admin"]
    };
    const { rerender } = show(removal);
    expect(
      screen.getByText("Bro Lee will no longer be an administrator.")
    ).toBeInTheDocument();
    expect(screen.queryByText(/Those given a role are emailed/)).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove access" })
    );
    expect(handlers.onConfirm).not.toHaveBeenCalled();
    expect(handlers.onStatus).toHaveBeenCalledWith({
      status: "confirming",
      candidate: lee
    });

    rerender(
      <AssistantProposalCard
        proposal={removal}
        state={{ status: "confirming", candidate: lee }}
        actionable
        online
        {...handlers}
      />
    );
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Yes, make the change" })
    );
    expect(handlers.onConfirm).toHaveBeenCalledWith(lee);
  });

  it("makes the admin pick between several matching accounts", async () => {
    const grant: AssistantProposal = {
      id: "p2",
      kind: "role_grant",
      candidates: [
        { userId: "u2", name: "Sis Tan", email: "tan1@example.com" },
        { userId: "u3", name: "Sis Tan", email: "tan2@example.com" }
      ],
      from: "",
      to: "conductor",
      warnings: []
    };
    show(grant);
    expect(screen.getByText("Which person?")).toBeInTheDocument();
    // The backend emails whoever is given the role.
    expect(
      screen.getByText(
        "Those given a role are emailed. Undo takes the role back, not the email."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Give access" })).toBeDisabled();

    await userEvent.click(screen.getByText("tan2@example.com"));
    await userEvent.click(screen.getByRole("button", { name: "Give access" }));
    expect(handlers.onConfirm).toHaveBeenCalledWith(grant.candidates[1]);
  });

  it("shows the picked person's own role, warnings and block", async () => {
    const twoLees: AssistantProposal = {
      ...change,
      from: "",
      candidates: [
        { ...lee, role: "conductor" },
        {
          userId: "u3",
          roleId: "r3",
          name: "Bro Lee",
          email: "lee2@example.com",
          role: "administrator",
          warnings: ["self", "removes_admin"],
          blocked: "last_admin"
        }
      ]
    };
    show(twoLees);
    await userEvent.click(screen.getByText("lee@example.com"));
    expect(screen.getByText("Conductor")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change access" })).toBeEnabled();

    await userEvent.click(screen.getByText("lee2@example.com"));
    expect(screen.getByText(/must keep an administrator/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change access" })).toBeNull();
  });

  it("explains a change blocked to keep an administrator", () => {
    show({ ...change, blocked: "last_admin" });
    expect(screen.getByText(/must keep an administrator/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change access" })).toBeNull();
  });

  it("offers Undo only within the window", async () => {
    const { unmount } = show(change, {
      status: "done",
      candidate: lee,
      roleId: "r1",
      doneAt: Date.now()
    });
    expect(screen.getByText("5 min left")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(handlers.onUndo).toHaveBeenCalled();
    unmount();

    show(change, {
      status: "done",
      candidate: lee,
      roleId: "r1",
      doneAt: Date.now() - 6 * 60 * 1000
    });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("counts Undo from the change, however long the card waited before it", () => {
    // Confirmed 23 minutes after the card first appeared.
    show(change, {
      status: "done",
      candidate: lee,
      roleId: "r1",
      doneAt: Date.now() + 23 * 60 * 1000
    });
    expect(screen.getByText("5 min left")).toBeInTheDocument();
    expect(screen.queryByText("28 min left")).toBeNull();
  });

  it("does not offer Undo after an admin removes their own administrator role", () => {
    show(
      {
        ...change,
        from: "administrator",
        warnings: ["self", "removes_admin"]
      },
      { status: "done", candidate: lee, roleId: "r1", doneAt: Date.now() }
    );
    expect(screen.getByText("Done.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("offers a reload after changing your own access, but not from history", async () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    const own = { ...change, from: "administrator", warnings: ["self"] };
    const { unmount } = show(own, {
      status: "done",
      candidate: lee,
      roleId: "r1",
      doneAt: Date.now()
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Reload to use your new access" })
    );
    expect(reload).toHaveBeenCalled();
    unmount();
    vi.unstubAllGlobals();

    show(own, { status: "done", candidate: lee });
    expect(
      screen.queryByRole("button", { name: "Reload to use your new access" })
    ).toBeNull();
  });

  it("keeps Undo on an older card while the window is open", async () => {
    show(
      change,
      { status: "done", candidate: lee, roleId: "r1", doneAt: Date.now() },
      false
    );
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(handlers.onUndo).toHaveBeenCalled();
  });

  it("holds Confirm while an answer is being written, and explains offline", () => {
    const { unmount } = show(change, undefined, false);
    expect(
      screen.getByRole("button", { name: "Change access" })
    ).toBeDisabled();
    expect(screen.queryByText(/latest answer/)).toBeNull();
    unmount();

    show(change, undefined, false, false);
    expect(screen.queryByRole("button", { name: "Change access" })).toBeNull();
    expect(
      screen.getByText("Connect to the internet to confirm this change.")
    ).toBeInTheDocument();
  });

  it("explains that Undo waits for the connection", () => {
    show(
      change,
      { status: "done", candidate: lee, roleId: "r1", doneAt: Date.now() },
      true,
      false
    );
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(
      screen.getByText("Undo is available when you are back online.")
    ).toBeInTheDocument();
  });
});

// A card of one kind, as the backend prepares it; each test adds the rest.
const cardOf =
  (base: Pick<AssistantProposal, "id" | "kind"> & Partial<AssistantProposal>) =>
  (overrides: Partial<AssistantProposal> = {}): AssistantProposal => ({
    candidates: [],
    from: "",
    to: "",
    warnings: [],
    ...base,
    ...overrides
  });

const blk412 = { id: "m1", name: "Blk 412" };

describe("AssistantProposalCard for records", () => {
  const target = { id: "m1", name: "Blk 100A" };
  const record = cardOf({ id: "p2", kind: "map_rename", target });

  beforeEach(() => vi.clearAllMocks());

  it("shows a rename's old and new names and confirms without a person", async () => {
    show(record({ from: "Blk 100A", to: "Blk 100 North" }));
    expect(screen.getByText("Rename map")).toBeInTheDocument();
    expect(screen.getByText("Blk 100A")).toBeInTheDocument();
    expect(screen.getByText("Blk 100 North")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Rename" }));
    expect(handlers.onConfirm).toHaveBeenCalledWith(undefined);
  });

  it("describes a share link and offers Share once it exists", () => {
    const link = record({
      kind: "share_link",
      value: "Sis Ong",
      linkType: "personal",
      hours: 48,
      warnings: ["already_assigned"]
    });
    const { unmount } = show(link);
    expect(screen.getByText("Sis Ong")).toBeInTheDocument();
    expect(screen.getByText(/Personal link/)).toBeInTheDocument();
    expect(screen.getByText(/2 days/)).toBeInTheDocument();
    expect(
      screen.getByText("This map already has an active link.")
    ).toBeInTheDocument();
    unmount();

    show(link, { status: "done", recordId: "link1", doneAt: Date.now() });
    expect(
      screen.getByRole("button", { name: /Share|Copy link/ })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
  });

  it("shows the instruction it will pin", () => {
    show(record({ kind: "pin_message", value: "Knock softly" }));
    expect(screen.getByText("Knock softly")).toBeInTheDocument();
  });

  it("cannot undo the report once it is sent", () => {
    show(record({ kind: "report_email", target: undefined }), {
      status: "done",
      doneAt: Date.now()
    });
    expect(screen.getByText(/You will receive an email/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("says when a record changed since it was prepared, and asks again", async () => {
    show(
      record({ from: "Blk 100A", to: "Blk 100 North" }),
      { status: "stale" },
      true,
      true,
      { onAskAgain: handlers.onAskAgain }
    );
    expect(
      screen.getByText("This changed since it was prepared. Ask again.")
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ask again" }));
    expect(handlers.onAskAgain).toHaveBeenCalled();
  });

  it("offers the location when that is what a change was missing", async () => {
    show(
      record({ kind: "map_location" }),
      { status: "failed", error: "Share your location again, then ask again." },
      true,
      true,
      { onShareLocation: handlers.onShareLocation }
    );
    expect(screen.queryByRole("button", { name: /^Try again/ })).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Use my location" })
    );
    expect(handlers.onShareLocation).toHaveBeenCalled();
  });
});

describe("AssistantProposalCard for assisting actions", () => {
  const target = blk412;
  const card = cardOf({ id: "p3", kind: "mark_read", target });

  beforeEach(() => vi.clearAllMocks());

  it("counts the messages to mark read per map", () => {
    show(
      card({
        target: undefined,
        items: [
          { id: "a", map: "m1", label: "Blk 412" },
          { id: "b", map: "m1", label: "Blk 412" },
          { id: "c", map: "m2", label: "Blk 100A" }
        ]
      })
    );
    expect(screen.getByText(/3 unread messages/)).toBeInTheDocument();
    expect(
      screen.getByText(/Blk 412 \(2\), Blk 100A \(1\)/)
    ).toBeInTheDocument();
  });

  it("warns that taking back a link cannot be undone, and offers no Undo", () => {
    const revoke = card({
      kind: "link_revoke",
      warnings: ["stops_now"],
      items: [
        {
          id: "l1",
          map: "m1",
          label: "Bro Tan",
          detail: "2026-11-08 10:00:00.000Z"
        }
      ]
    });
    const { unmount } = show(revoke);
    expect(screen.getByText("Bro Tan")).toBeInTheDocument();
    expect(screen.getByText(/until/)).toBeInTheDocument();
    expect(screen.getByText(/cannot be undone/)).toBeInTheDocument();
    unmount();

    show(revoke, { status: "done", recordIds: ["l1"], doneAt: Date.now() });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("shows a home's changes and asks twice before leaving do not call", async () => {
    show(
      card({
        kind: "home_update",
        warnings: ["leaves_do_not_call"],
        items: [{ id: "h1", map: "m1", label: "#05-12" }],
        previous: JSON.stringify({
          status: "do_not_call",
          notes: "Asked not to call",
          type_names: ["Chinese"]
        }),
        value: JSON.stringify({
          status: "not_done",
          notes: "Asked not to call",
          type_names: ["Chinese"]
        })
      })
    );
    expect(screen.getByText(/#05-12/)).toBeInTheDocument();
    expect(screen.getByText("DNC")).toBeInTheDocument();
    expect(screen.getByText("Not Done")).toBeInTheDocument();
    expect(screen.queryByText("Note")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(handlers.onConfirm).not.toHaveBeenCalled();
    expect(handlers.onStatus).toHaveBeenCalledWith(
      expect.objectContaining({ status: "confirming" })
    );
  });

  it("names the map a quick link picked and offers Share", () => {
    show(
      card({
        kind: "quick_link",
        target: { ...target, name: "T01" },
        value: "Sis Ong"
      }),
      { status: "done", recordId: "q1", label: "Blk 412", doneAt: Date.now() }
    );
    expect(screen.getByText("Blk 412")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Share|Copy link/ })
    ).toBeInTheDocument();
  });

  it("says who on a quick link already holds an open link, until it is made", () => {
    const held = card({
      kind: "quick_link",
      target: { ...target, name: "T01" },
      value: "Sis Ong",
      data: {
        near_me: false,
        already: [{ publisher: "Sis Ong", map: "Blk 301" }]
      }
    });
    const { unmount } = show(held);
    expect(
      screen.getByText("Sis Ong already has an open link to Blk 301.")
    ).toBeInTheDocument();
    // Still confirmable: it is a notice, not a refusal.
    expect(screen.getByRole("button", { name: "Make link" })).toBeEnabled();
    unmount();

    show(held, {
      status: "done",
      recordId: "q1",
      label: "Blk 412",
      doneAt: Date.now()
    });
    expect(screen.queryByText(/already has an open link/)).toBeNull();
  });

  it("warns when a new map location is far from the old one", () => {
    show(card({ kind: "map_location", warnings: ["moves_far"] }));
    expect(
      screen.getByText(/Set Blk 412 to where you are/)
    ).toBeInTheDocument();
    expect(screen.getByText(/more than 500 m/)).toBeInTheDocument();
  });
});

describe("AssistantProposalCard for structural actions", () => {
  const target = blk412;
  const card = cardOf({ id: "p4", kind: "map_reset", target });

  beforeEach(() => vi.clearAllMocks());

  it("asks twice before a reset and offers no Undo after", async () => {
    const reset = card({
      warnings: ["cannot_undo"],
      data: { done: 15, not_home: 8, maps: 1 }
    });
    const { unmount } = show(reset);
    expect(
      screen.getByText(/23 homes go back to not done: 15 done, 8 not home/)
    ).toBeInTheDocument();
    expect(screen.getByText("This cannot be undone.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(handlers.onConfirm).not.toHaveBeenCalled();
    expect(handlers.onStatus).toHaveBeenCalledWith(
      expect.objectContaining({ status: "confirming" })
    );
    unmount();

    show(reset, { status: "done", doneAt: Date.now() });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("shows only the settings that change", () => {
    show(
      card({
        kind: "settings",
        target: undefined,
        warnings: ["affects_everyone"],
        previous: JSON.stringify({
          max_tries: 3,
          expiry_hours: 24,
          completion_threshold: 90
        }),
        value: JSON.stringify({
          max_tries: 2,
          expiry_hours: 24,
          completion_threshold: 90
        })
      })
    );
    expect(screen.getByText("No. of Tries")).toBeInTheDocument();
    expect(screen.queryByText(/Expiry/)).toBeNull();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("lists the homes to reset and how many were left", () => {
    show(
      card({
        kind: "tries_reset",
        target: undefined,
        items: [
          { id: "h1", map: "m1", label: "Blk 412 12" },
          { id: "h2", map: "m1", label: "Blk 412 13" }
        ]
      }),
      { status: "done", recordIds: ["h1"], skipped: 1, doneAt: Date.now() }
    );
    expect(screen.getByText("Blk 412 12, Blk 412 13")).toBeInTheDocument();
    expect(
      screen.getByText("1 home had changed since and was left.")
    ).toBeInTheDocument();
  });

  it("names the new status and that special homes stay", () => {
    show(
      card({
        kind: "homes_status",
        to: "done",
        items: [
          { id: "h1", map: "m1", label: "230A #01-01" },
          { id: "h2", map: "m1", label: "230A #01-02" }
        ]
      })
    );
    expect(screen.getByText("2 homes change to Done.")).toBeInTheDocument();
    expect(
      screen.getByText("Do-not-call and invalid homes stay as they are.")
    ).toBeInTheDocument();
  });

  it("names the units added and those already there", () => {
    show(
      card({
        kind: "unit_add",
        warnings: ["some_exist"],
        data: { units: ["15", "16"], existing: ["14"], floors: 12 }
      })
    );
    expect(screen.getByText("15, 16")).toBeInTheDocument();
    expect(screen.getByText(/each of the 12 floors/)).toBeInTheDocument();
    expect(
      screen.getByText("14 already exist and are left out.")
    ).toBeInTheDocument();
  });
});

describe("AssistantProposalCard for groups, links and structure", () => {
  beforeEach(() => vi.clearAllMocks());
  const member = (id: string, name: string) => ({
    id,
    name,
    email: `${id}@example.com`,
    role: "publisher",
    maps: [],
    groups: []
  });
  const roster = [
    member("u1", "Ann Tan"),
    member("u2", "Bob Lim"),
    member("u3", "Cara Ong")
  ];
  const base = {
    candidates: [],
    from: "",
    to: "",
    warnings: []
  };
  const showWith = (proposal: AssistantProposal, state?: ProposalState) =>
    render(
      <AssistantProposalCard
        proposal={proposal}
        state={state}
        actionable
        online
        onStatus={handlers.onStatus}
        onConfirm={handlers.onConfirm}
        onUndo={handlers.onUndo}
        members={roster}
      />
    );

  it("shows who leaves one group and joins another, and who was not found", () => {
    showWith({
      ...base,
      id: "g1",
      kind: "group_edit",
      data: {
        edits: [
          {
            group: "gr1",
            name: "Group 1",
            members: ["u1", "u2"],
            remove: [{ name: "Bob", picked: "u2" }, { name: "Dan" }]
          },
          {
            group: "gr2",
            name: "Group 2",
            members: [],
            add: [{ name: "Bob", picked: "u2" }]
          }
        ]
      }
    });
    expect(screen.getByText("Group 1")).toBeInTheDocument();
    expect(screen.getByText("Group 2")).toBeInTheDocument();
    expect(screen.getByText("Taking out")).toBeInTheDocument();
    expect(screen.getByText("Putting in")).toBeInTheDocument();
    expect(screen.getAllByText("Bob Lim")).toHaveLength(2);
    expect(
      screen.getByText("Dan is not in this group, so nothing changes for them.")
    ).toBeInTheDocument();
  });

  it("says a deleted group's members stay, and warns before it goes", () => {
    showWith({
      ...base,
      id: "g2",
      kind: "group_edit",
      warnings: ["deletes_members"],
      data: {
        edits: [
          { group: "gr1", name: "Group 1", members: ["u1", "u2"], delete: true }
        ]
      }
    });
    expect(
      screen.getByText(
        "The group is deleted. Its 2 members stay in the congregation."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "A group with members is deleted. Undo brings it back with them."
      )
    ).toBeInTheDocument();
  });

  it("lets a batch row settle a name that fits several members", async () => {
    showWith({
      ...base,
      id: "b1",
      kind: "group_links",
      target: { id: "t1", name: "T05" },
      people: [
        { name: "Ann", picked: "u1" },
        { name: "Bob" },
        { name: "Cara", suggested: ["u3"] }
      ],
      data: { near_me: false, rows: [[0, 1], [2]] }
    });
    expect(screen.getByText("Maps in T05")).toBeInTheDocument();
    expect(screen.getByText("Ann, Bob")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Cara Ong/ }));
    expect(handlers.onStatus).toHaveBeenCalledWith({
      choices: { "row-1": ["u3"] },
      assignees: ["u1", "u3"]
    });
  });

  it("waits for the roster before a batch of links can be confirmed", () => {
    render(
      <AssistantProposalCard
        proposal={{
          ...base,
          id: "b3",
          kind: "group_links",
          target: { id: "t1", name: "T05" },
          people: [{ name: "Ann", picked: "u1" }],
          data: { near_me: false, rows: [[0]] }
        }}
        actionable
        online
        onStatus={handlers.onStatus}
        onConfirm={handlers.onConfirm}
        onUndo={handlers.onUndo}
        members={[]}
      />
    );
    // Confirmed now, each link would go out with no accounts on it.
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("names the map each batch link got, with Share for a link without an account", () => {
    showWith(
      {
        ...base,
        id: "b2",
        kind: "group_links",
        target: { id: "t1", name: "T05" },
        people: [{ name: "Ann", picked: "u1" }, { name: "Someone New" }],
        data: { near_me: false, rows: [[0], [1]] }
      },
      {
        status: "done",
        doneAt: Date.now(),
        recordIds: ["l1", "l2"],
        applied: JSON.stringify([
          { row: 0, link: "l1", map: "Blk 1" },
          { row: 1, link: "l2", map: "Blk 2" }
        ])
      }
    );
    expect(screen.getByText("Blk 1")).toBeInTheDocument();
    expect(screen.getByText("Blk 2")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /share|copy/i })).toHaveLength(
      1
    );
  });

  it("shows who a link's change takes off", () => {
    showWith({
      ...base,
      id: "lm1",
      kind: "link_members",
      target: { id: "m1", name: "Blk 301" },
      items: [{ id: "a1", map: "m1", label: "Ann Tan" }],
      people: [{ name: "Cara", picked: "u3" }],
      data: { before: ["u1"], remove: [{ name: "Ann", picked: "u1" }] }
    });
    expect(screen.getByText("Taken off: Ann Tan")).toBeInTheDocument();
  });

  it("keeps a link holder the roster lacks when the accounts are changed", async () => {
    showWith({
      ...base,
      id: "lm2",
      kind: "link_members",
      target: { id: "m1", name: "Blk 301" },
      items: [{ id: "a1", map: "m1", label: "Ann Tan, Old Account" }],
      people: [],
      data: { before: ["u9", "u1"], remove: [] }
    });
    // Ann's chip is the only one: u9 is not on the roster.
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(handlers.onStatus).toHaveBeenLastCalledWith({
      choices: { final: ["u9"] },
      assignees: ["u9"]
    });
  });

  it("lists unit renames and the new order of maps", () => {
    const { unmount } = showWith({
      ...base,
      id: "u1",
      kind: "unit_rename",
      target: { id: "m1", name: "Blk 412" },
      data: { renames: [{ from: "01", to: "1A" }] }
    });
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("1A")).toBeInTheDocument();
    unmount();
    showWith({
      ...base,
      id: "o1",
      kind: "map_order",
      target: { id: "t1", name: "T01" },
      data: {
        before: [
          { id: "m1", name: "Blk 1" },
          { id: "m2", name: "Blk 2" }
        ],
        after: [
          { id: "m2", name: "Blk 2" },
          { id: "m1", name: "Blk 1" }
        ]
      }
    });
    expect(screen.getByText("Reorder maps in T01")).toBeInTheDocument();
    expect(screen.getByText("Blk 2, Blk 1")).toBeInTheDocument();
  });
});

describe("AssistantProposalCard for onboarding", () => {
  beforeEach(() => vi.clearAllMocks());
  const onboard: AssistantProposal = {
    id: "ob1",
    kind: "onboard",
    candidates: [],
    from: "",
    to: "publisher",
    warnings: [],
    data: {
      groups: [{ id: "g2", name: "Group 2" }],
      people: [
        {
          name: "Ann Tan",
          picked: "u1",
          candidates: [
            { userId: "u1", name: "Ann Tan", email: "ann@example.com" }
          ]
        },
        {
          name: "Bob",
          candidates: [
            { userId: "u2", name: "Bob Lim", email: "bob@example.com" },
            { userId: "u3", name: "Bob Ong", email: "bobo@example.com" }
          ]
        },
        {
          name: "Cara",
          picked: "u4",
          candidates: [
            {
              userId: "u4",
              name: "Cara Ng",
              email: "cara@example.com",
              role: "conductor"
            }
          ]
        },
        // As the server sent it before lists were always filled in.
        { name: "Dan", candidates: null },
        {
          name: "Eve",
          outcome: "choose_on_card",
          candidates: [
            { userId: "u5", name: "Evelyn Goh", email: "eve@example.com" }
          ]
        },
        { name: "Me", outcome: "self" },
        { name: "Fay", outcome: "disabled", candidates: [] }
      ]
    }
  };

  it("offers a lone loose match to pick, and says when a name is the asker", async () => {
    show(onboard);
    expect(
      screen.getByRole("radio", { name: /Evelyn Goh/ })
    ).toBeInTheDocument();
    expect(
      screen.getByText("That is you, so nothing changes.")
    ).toBeInTheDocument();
  });

  it("says when an account is disabled, not that there is none", async () => {
    show(onboard);
    expect(
      screen.getByText(
        "Their account is disabled, so they cannot sign in and nothing changes for them."
      )
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(
        "No account found. Invite them from the members list first."
      )
    ).toHaveLength(1);
  });

  it("says what each person gets, and lets the admin pick between accounts", async () => {
    show(onboard);
    expect(screen.getAllByText("Add people")).toHaveLength(2);
    expect(
      screen.getByText("Gets the Publisher role and joins Group 2.")
    ).toBeInTheDocument();
    expect(screen.getByText("Ann Tan · ann@example.com")).toBeInTheDocument();
    // The backend emails those given a role.
    expect(
      screen.getByText(
        "Those given a role are emailed. Undo takes the role back, not the email."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Already Conductor here, so they keep it and only join the groups."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "No account found. Invite them from the members list first."
      )
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /Bob Ong/ }));
    expect(handlers.onStatus).toHaveBeenCalledWith({
      choices: { "person-1": ["u3"] }
    });
  });

  it("asks twice before making people administrators", async () => {
    show({ ...onboard, to: "administrator", warnings: ["grants_admin"] });
    await userEvent.click(screen.getByRole("button", { name: "Add people" }));
    expect(handlers.onConfirm).not.toHaveBeenCalled();
    expect(handlers.onStatus).toHaveBeenCalledWith(
      expect.objectContaining({ status: "confirming" })
    );
  });
});

describe("AssistantProposalCard for new maps from a file", () => {
  beforeEach(() => vi.clearAllMocks());
  const plan = (name: string) => ({
    name,
    type: "single",
    lowest_floor: 1,
    top_floor: 1,
    floors: 1,
    homes: 9,
    units: ["1", "2", "3", "4", "5", "6", "7", "8", "9"],
    address: name
  });
  const fromFile: AssistantProposal = {
    id: "mc1",
    kind: "maps_create",
    candidates: [],
    from: "",
    to: "",
    target: { id: "t1", name: "T01" },
    warnings: ["file_rows"],
    data: {
      maps: [plan("Jalan Mawar"), plan("Jalan Melur")],
      homes: 18,
      file_rows: 3,
      // Counted over every card of the answer.
      file_maps: 2
    }
  };

  it("says when the file has more rows than the answer has maps", () => {
    show(fromFile, undefined, false);
    expect(
      screen.getByText(
        "The file has 3 rows with numbers, but 2 maps were prepared from it. Check that none is missing."
      )
    ).toBeInTheDocument();
  });

  it("names the rows an import left out, a few at most", () => {
    show(
      {
        ...fromFile,
        warnings: ["file_skipped"],
        data: {
          ...fromFile.data,
          skipped_rows: Array.from({ length: 22 }, (_, i) => i + 2)
        }
      },
      undefined,
      false
    );
    expect(
      screen.getByText(
        "Rows 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21… of the file were left out; the answer says why."
      )
    ).toBeInTheDocument();
  });

  it("says a single left-out row in the singular", () => {
    show(
      {
        ...fromFile,
        warnings: ["file_skipped"],
        data: { ...fromFile.data, skipped_rows: [14] }
      },
      undefined,
      false
    );
    expect(
      screen.getByText("Row 14 of the file was left out; the answer says why.")
    ).toBeInTheDocument();
  });

  it("counts the maps made while it runs", () => {
    show(fromFile, { status: "running", progress: 1 });
    expect(screen.getByText("Made 1 of 2 maps…")).toBeInTheDocument();
  });

  describe("a change to many maps", () => {
    const edit = (
      change: string,
      targets: Record<string, unknown>[],
      extra: Record<string, unknown> = {}
    ): AssistantProposal => ({
      id: "e1",
      kind: "maps_edit",
      candidates: [],
      from: "",
      to: "",
      warnings: [],
      data: { change, targets, ...extra }
    });

    it("lists each map with the floors it gains", () => {
      show(
        edit("floor_add", [
          {
            id: "m1",
            name: "Blk 1",
            territory_id: "t1",
            new_floors: [13, 14],
            units: ["01", "02"]
          },
          {
            id: "m2",
            name: "Blk 2",
            territory_id: "t1",
            new_floors: [13],
            units: ["01"]
          }
        ])
      );
      expect(screen.getByText("Add floors to 2 maps")).toBeInTheDocument();
      expect(
        screen.getByText("Floors 13, 14, with units 01, 02")
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Add floors" })).toBeEnabled();
    });

    it("names where maps move and which were left out", () => {
      show({
        ...edit(
          "move",
          [{ id: "m1", name: "Blk 1", territory_id: "t1", from: "T01" }],
          { to_territory: "T05", unchanged: ["Blk 2"] }
        ),
        warnings: ["some_unchanged"]
      });
      expect(screen.getByText("Move 1 maps to T05")).toBeInTheDocument();
      expect(screen.getByText("From T01")).toBeInTheDocument();
      expect(
        screen.getByText("Blk 2 already have this and are left out.")
      ).toBeInTheDocument();
    });

    it("waits for at least one map to be placed before setting locations", () => {
      const places = edit("location", [
        {
          id: "m1",
          name: "Blk 1",
          territory_id: "t1",
          address: "1 Main St",
          previous: "",
          lat: 1.3,
          lng: 103.8
        },
        {
          id: "m2",
          name: "Blk 2",
          territory_id: "t1",
          address: "2 Main St",
          previous: '{"lat":1.2,"lng":103.4}',
          lat: 1.31,
          lng: 103.81
        }
      ]);
      const { unmount } = show(places);
      expect(
        screen.getByText("Set the location of 2 maps")
      ).toBeInTheDocument();
      expect(screen.getByText("Has a location now")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Set locations" })
      ).toBeDisabled();
      unmount();
      show(places, {
        status: "idle",
        locations: { "0": { lat: 1.3, lng: 103.8 } }
      });
      expect(
        screen.getByRole("button", { name: "Set locations" })
      ).toBeEnabled();
    });

    it("counts the maps changed while it runs", () => {
      show(
        edit("rename", [
          { id: "m1", name: "Blk 1", territory_id: "t1", to: "Block 1" },
          { id: "m2", name: "Blk 2", territory_id: "t1", to: "Block 2" }
        ]),
        { status: "running", progress: 1 }
      );
      expect(screen.getByText("Changed 1 of 2 maps…")).toBeInTheDocument();
    });
  });
});
