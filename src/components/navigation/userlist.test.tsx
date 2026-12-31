import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, userEvent, waitFor } from "../../utils/test";
import UserListing from "./userlist";
import { userDetails } from "../../utils/interface";

const groups = vi.hoisted(() => vi.fn());

vi.mock(
  "../../utils/helpers/getcongregationmembers",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../utils/helpers/getcongregationmembers")
    >()),
    getCongregationGroups: groups
  })
);

vi.mock("./grouplist", () => ({
  default: ({
    congregation,
    onShowUngrouped
  }: {
    congregation: string;
    onShowUngrouped: () => void;
  }) => (
    <>
      <p>Groups of {congregation}</p>
      <button type="button" onClick={onShowUngrouped}>
        Who is in no group
      </button>
    </>
  )
}));

const person = (name: string, role: string): userDetails => ({
  name,
  email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
  role,
  roleId: `role-${name}`,
  userId: `user-${name}`,
  verified: true,
  pending: false
});

const users = [
  person("Ann Admin", "administrator"),
  person("Carl Conductor", "conductor"),
  person("Cora Conductor", "conductor"),
  person("Pat Publisher", "publisher"),
  person("Rae Reader", "read_only")
];

const open = (list = users, handleSelect = vi.fn()) => {
  render(
    <UserListing
      showListing
      hideFunction={vi.fn()}
      handleSelect={handleSelect}
      users={list}
    />
  );
  return handleSelect;
};

// Picks a group from the menu beside the search.
const pickGroup = async (
  user: ReturnType<typeof userEvent.setup>,
  name: RegExp
) => {
  await user.click(
    await screen.findByRole("button", { name: /^Filter by group/ })
  );
  await user.click(await screen.findByRole("menuitemradio", { name }));
};

const names = () =>
  screen
    .getAllByRole("button", { name: /@example\.com/ })
    .map((row) => row.querySelector("[data-slot=item-title]")?.textContent);

describe("UserListing", () => {
  beforeEach(() => {
    groups.mockReset();
    groups.mockResolvedValue([]);
  });

  it("marks someone invited who has not signed in, with the days left", () => {
    const invited = new Date(Date.now() - 4.5 * 86_400_000).toISOString();
    open([
      {
        ...person("Ivy Invited", "publisher"),
        verified: false,
        pending: true,
        invited
      },
      person("Pat Publisher", "publisher")
    ]);

    expect(
      screen.getByText("Not signed in yet · 10 days left")
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Not signed in yet/)).toHaveLength(1);
  });

  it("is a list of users, with no tabs, where the publisher role is off", () => {
    open();

    expect(groups).not.toHaveBeenCalled();
    expect(screen.getByText("Select Member")).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add" })
    ).not.toBeInTheDocument();
  });

  describe("as People", () => {
    const openPeople = (onInvite = vi.fn()) => {
      render(
        <UserListing
          showListing
          hideFunction={vi.fn()}
          users={users}
          people={{ congregation: "cong1", onInvite }}
        />
      );
      return onInvite;
    };

    it("opens on the members, with a Groups tab beside them", async () => {
      const user = userEvent.setup();
      openPeople();

      expect(screen.getByText("People")).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Members" })).toHaveAttribute(
        "aria-selected",
        "true"
      );
      expect(names()).toHaveLength(5);

      await user.click(screen.getByRole("tab", { name: "Groups" }));
      expect(screen.getByText("Groups of cong1")).toBeInTheDocument();
      // Each tab carries its own action; Add belongs to Members. The
      // Members panel leaves after its tab is switched away from.
      await waitFor(() =>
        expect(
          screen.queryByRole("button", { name: "Add" })
        ).not.toBeInTheDocument()
      );
    });

    it("says which groups each member is in", async () => {
      groups.mockResolvedValue([
        { id: "g1", name: "Group 3", members: ["user-Ann Admin"] },
        { id: "g2", name: "Mandarin", members: ["user-Ann Admin"] }
      ]);
      openPeople();

      const ann = await screen.findByRole("button", {
        name: /ann\.admin@example\.com/
      });
      await waitFor(() => expect(ann).toHaveTextContent("Group 3"));
      expect(ann).toHaveTextContent("Mandarin");
    });

    it("narrows to a group, or to those in none", async () => {
      const user = userEvent.setup();
      groups.mockResolvedValue([
        {
          id: "g1",
          name: "Group 3",
          members: ["user-Ann Admin", "user-Pat Publisher"]
        }
      ]);
      openPeople();
      await screen.findByRole("button", { name: /^Filter by group/ });
      // One row of chips, for roles: the groups are in the menu.
      expect(screen.getAllByRole("group", { name: /^Filter by/ })).toEqual([
        screen.getByRole("group", { name: "Filter by role" })
      ]);

      await pickGroup(user, /Group 3/);
      expect(names()).toEqual(["Ann Admin", "Pat Publisher"]);
      // The menu's button names the group chosen, to screen readers too.
      expect(
        screen.getByRole("button", { name: "Filter by group: Group 3" })
      ).toBeInTheDocument();

      await pickGroup(user, /No group/);
      expect(names()).toEqual([
        "Carl Conductor",
        "Cora Conductor",
        "Rae Reader"
      ]);
    });

    it("lets a group deleted since it was chosen lapse to all groups", async () => {
      const user = userEvent.setup();
      groups.mockResolvedValue([
        { id: "g1", name: "Group 3", members: ["user-Ann Admin"] },
        { id: "g2", name: "Group 4", members: [] }
      ]);
      render(
        <UserListing
          showListing
          hideFunction={vi.fn()}
          handleSelect={vi.fn().mockResolvedValue(undefined)}
          users={users}
          people={{ congregation: "cong1", onInvite: vi.fn() }}
        />
      );
      await pickGroup(user, /Group 3/);
      expect(names()).toEqual(["Ann Admin"]);

      // Group 3 is deleted elsewhere; the groups are read again.
      groups.mockResolvedValue([{ id: "g2", name: "Group 4", members: [] }]);
      await user.click(
        screen.getByRole("button", { name: /ann\.admin@example\.com/ })
      );

      expect(
        await screen.findByRole("button", {
          name: "Filter by group: All groups"
        })
      ).toBeInTheDocument();
      expect(names()).toHaveLength(5);
    });

    it("counts each role among the group chosen", async () => {
      const user = userEvent.setup();
      groups.mockResolvedValue([
        { id: "g1", name: "Group 3", members: ["user-Carl Conductor"] }
      ]);
      openPeople();

      await pickGroup(user, /Group 3/);

      expect(
        screen.getByRole("button", { name: /Conductor\s*1/ })
      ).toBeInTheDocument();
    });

    it("opens on those in no group from the Groups tab", async () => {
      const user = userEvent.setup();
      groups.mockResolvedValue([
        { id: "g1", name: "Group 3", members: ["user-Ann Admin"] }
      ]);
      openPeople();

      await user.click(screen.getByRole("tab", { name: "Groups" }));
      await user.click(
        await screen.findByRole("button", { name: "Who is in no group" })
      );

      expect(screen.getByRole("tab", { name: "Members" })).toHaveAttribute(
        "aria-selected",
        "true"
      );
      await waitFor(() => expect(names()).not.toContain("Ann Admin"));
      expect(names()).toHaveLength(4);
    });

    it("reads the groups again once a member's dialog is done with", async () => {
      const user = userEvent.setup();
      render(
        <UserListing
          showListing
          hideFunction={vi.fn()}
          handleSelect={vi.fn().mockResolvedValue(undefined)}
          users={users}
          people={{ congregation: "cong1", onInvite: vi.fn() }}
        />
      );
      await waitFor(() => expect(groups).toHaveBeenCalledTimes(1));

      await user.click(
        screen.getByRole("button", { name: /ann\.admin@example\.com/ })
      );

      await waitFor(() => expect(groups).toHaveBeenCalledTimes(2));
    });

    it("invites from its own button, then reads the groups again", async () => {
      const user = userEvent.setup();
      const onInvite = openPeople(vi.fn().mockResolvedValue(undefined));
      await waitFor(() => expect(groups).toHaveBeenCalledTimes(1));

      await user.click(screen.getByRole("button", { name: "Add" }));

      expect(onInvite).toHaveBeenCalled();
      await waitFor(() => expect(groups).toHaveBeenCalledTimes(2));
    });
  });

  it("lists everyone until a filter is chosen", () => {
    open();
    expect(names()).toHaveLength(5);
  });

  it("lists by role, most access first, then by name", () => {
    open([...users].reverse());
    expect(names()).toEqual([
      "Ann Admin",
      "Carl Conductor",
      "Cora Conductor",
      "Rae Reader",
      "Pat Publisher"
    ]);
  });

  it("narrows to the role chosen and back again", async () => {
    const user = userEvent.setup();
    open();

    await user.click(screen.getByRole("button", { name: /Publisher\s*1/ }));
    expect(names()).toEqual(["Pat Publisher"]);

    await user.click(screen.getByRole("button", { name: /All\s*5/ }));
    expect(names()).toHaveLength(5);
  });

  it("searches by name or email, and counts roles among those found", async () => {
    const user = userEvent.setup();
    open();

    await user.type(screen.getByRole("searchbox"), "CONDUCTOR@");
    expect(names()).toEqual(["Carl Conductor", "Cora Conductor"]);
    expect(
      screen.getByRole("button", { name: /Conductor\s*2/ })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Publisher\s*0/ })
    ).toBeInTheDocument();
  });

  it("says so when nobody matches", async () => {
    const user = userEvent.setup();
    open();

    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("No results found.")).toBeInTheDocument();
  });

  it("offers no role filter when everyone holds the same role", () => {
    open(users.filter((entry) => entry.role === "conductor"));
    expect(screen.queryByRole("button", { name: /^All/ })).toBeNull();
  });

  it("selects the person tapped", async () => {
    const user = userEvent.setup();
    const handleSelect = open();

    await user.click(screen.getByRole("button", { name: /Pat Publisher/ }));
    expect(handleSelect).toHaveBeenCalledWith(
      "role-Pat Publisher",
      expect.anything()
    );
  });
});
