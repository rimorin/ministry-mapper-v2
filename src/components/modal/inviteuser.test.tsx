import { describe, it, expect, beforeEach, vi } from "vitest";
import NiceModal from "@ebay/nice-modal-react";
import { render, screen, userEvent, waitFor } from "../../utils/test";
import InviteUser from "./inviteuser";
import { USER_ACCESS_LEVELS } from "../../utils/constants";

const pb = vi.hoisted(() => ({
  createData: vi.fn(),
  updateDataById: vi.fn(),
  getFirstItemOfList: vi.fn(),
  callFunction: vi.fn(),
  groups: vi.fn(),
  notifySuccess: vi.fn(),
  notifyWarning: vi.fn(),
  notifyError: vi.fn(),
  publisherRole: { on: true }
}));

vi.mock("../../hooks/useNotification", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../hooks/useNotification")>();
  return {
    ...actual,
    default: () => ({
      ...actual.default(),
      notifySuccess: pb.notifySuccess,
      notifyWarning: pb.notifyWarning,
      notifyError: pb.notifyError
    })
  };
});

vi.mock("../../hooks/usePublisherRoleEnabled", () => ({
  default: () => pb.publisherRole.on
}));

vi.mock(
  "../../utils/helpers/getcongregationmembers",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../utils/helpers/getcongregationmembers")
    >()),
    getCongregationGroups: pb.groups
  })
);

vi.mock("../../utils/pocketbase", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../utils/pocketbase")>()),
  createData: pb.createData,
  updateDataById: pb.updateDataById,
  getFirstItemOfList: pb.getFirstItemOfList,
  callFunction: pb.callFunction
}));

const open = () => {
  render(<></>);
  return NiceModal.show(InviteUser, { uid: "me", congregation: "cong1" });
};

const pickMei = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(
    await screen.findByPlaceholderText("Search by name or email"),
    "mei"
  );
  const mei = await screen.findByRole("option", { name: /Mei Ling/ });
  // Not a member here, so the email is masked.
  expect(mei).toHaveTextContent("Mei Ling · me•••@example.com");
  await user.click(mei);
};

describe("InviteUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pb.publisherRole.on = true;
    pb.createData.mockResolvedValue({});
    pb.updateDataById.mockResolvedValue({});
    pb.getFirstItemOfList.mockResolvedValue(null);
    pb.callFunction.mockResolvedValue({
      users: [
        {
          id: "u9",
          name: "Mei Ling",
          email: "me•••@example.com",
          member: false
        },
        {
          id: "u8",
          name: "Mei Tan",
          email: "mei.tan@example.com",
          member: true
        }
      ]
    });
    pb.groups.mockResolvedValue([
      { id: "g1", name: "Group 2", members: [] },
      { id: "g2", name: "Group 4", members: [] }
    ]);
  });

  it("adds the member, then puts them in the groups chosen", async () => {
    const user = userEvent.setup();
    const done = open();

    await pickMei(user);
    await user.click(await screen.findByRole("button", { name: "Group 4" }));
    await user.click(screen.getByRole("button", { name: "Add" }));

    await expect(done).resolves.toBe(true);
    expect(pb.createData).toHaveBeenCalledWith(
      "roles",
      {
        user: "u9",
        congregation: "cong1",
        role: USER_ACCESS_LEVELS.PUBLISHER.CODE
      },
      expect.anything()
    );
    expect(pb.updateDataById).toHaveBeenCalledTimes(1);
    expect(pb.updateDataById).toHaveBeenCalledWith(
      "groups",
      "g2",
      { "members+": "u9" },
      expect.anything()
    );
  });

  it("still adds the member when a group can't be saved", async () => {
    pb.updateDataById.mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();
    const done = open();

    await pickMei(user);
    await user.click(await screen.findByRole("button", { name: "Group 2" }));
    await user.click(screen.getByRole("button", { name: "Add" }));

    await expect(done).resolves.toBe(true);
    expect(pb.createData).toHaveBeenCalled();
  });

  it("searches this congregation's candidates through the account search", async () => {
    const user = userEvent.setup();
    void open();

    await pickMei(user);

    expect(pb.callFunction).toHaveBeenCalledWith(
      "/user/search",
      expect.objectContaining({
        method: "POST",
        body: { congregation: "cong1", query: "mei" }
      })
    );
  });

  it("waits for three characters before searching", async () => {
    const user = userEvent.setup();
    void open();

    await user.type(
      await screen.findByPlaceholderText("Search by name or email"),
      "me"
    );

    expect(
      await screen.findByText("Type at least 3 characters.")
    ).toBeInTheDocument();
    expect(pb.callFunction).not.toHaveBeenCalled();
  });

  it("says so when the search fails, rather than that nobody matched", async () => {
    const failure = new Error("offline");
    pb.callFunction.mockRejectedValue(failure);
    const user = userEvent.setup();
    void open();

    await user.type(
      await screen.findByPlaceholderText("Search by name or email"),
      "mei"
    );

    await waitFor(() => expect(pb.notifyError).toHaveBeenCalledWith(failure));
  });

  it("marks a member already here, and does not offer them", async () => {
    const user = userEvent.setup();
    void open();

    await user.type(
      await screen.findByPlaceholderText("Search by name or email"),
      "mei"
    );
    const member = await screen.findByRole("option", { name: /Mei Tan/ });

    expect(member).toHaveTextContent("Already a member");
    expect(member).toHaveAttribute("aria-disabled", "true");
  });

  it("says it worked once the member is added", async () => {
    const user = userEvent.setup();
    const done = open();

    await pickMei(user);
    await user.click(screen.getByRole("button", { name: "Add" }));

    await expect(done).resolves.toBe(true);
    expect(pb.notifySuccess).toHaveBeenCalledWith("Granted Publisher access.");
    expect(pb.notifyWarning).not.toHaveBeenCalled();
  });

  it("offers no groups when the congregation has none", async () => {
    pb.groups.mockResolvedValue([]);
    void open();

    await screen.findByRole("heading", { name: "Add member" });

    expect(pb.groups).toHaveBeenCalledWith("cong1");
    expect(screen.queryByText("Groups")).not.toBeInTheDocument();
  });

  it("leaves groups out where the publisher role is off", async () => {
    pb.publisherRole.on = false;
    void open();

    await screen.findByRole("heading", { name: "Add member" });

    expect(pb.groups).not.toHaveBeenCalled();
    expect(screen.queryByText("Groups")).not.toBeInTheDocument();
  });
});
