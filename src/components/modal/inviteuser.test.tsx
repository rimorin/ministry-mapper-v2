import { describe, it, expect, beforeEach, vi } from "vitest";
import NiceModal from "@ebay/nice-modal-react";
import {
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor
} from "../../utils/test";
import InviteUser from "./inviteuser";
import { formatErrorMessage } from "../../hooks/useNotification";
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
  captureException: vi.fn(),
  publisherRole: { on: true }
}));

vi.mock("@sentry/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@sentry/react")>()),
  captureException: pb.captureException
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

type UserEvent = ReturnType<typeof userEvent.setup>;

const open = () => {
  render(<></>);
  return NiceModal.show(InviteUser, { uid: "me", congregation: "cong1" });
};

const pickMei = async (user: UserEvent) => {
  await user.type(
    await screen.findByPlaceholderText("Name, or their full email"),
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
      await screen.findByPlaceholderText("Name, or their full email"),
      "me"
    );

    expect(
      await screen.findByText("Type at least 3 characters.")
    ).toBeInTheDocument();
    expect(pb.callFunction).not.toHaveBeenCalled();
  });

  it("says so when the search fails, rather than that nobody matched", async () => {
    const user = userEvent.setup();
    void open();
    const box = await screen.findByPlaceholderText("Name, or their full email");
    await user.type(box, "mei");
    expect(
      await screen.findByRole("option", { name: /Mei Ling/ })
    ).toBeInTheDocument();

    const failure = new Error("offline");
    pb.callFunction.mockRejectedValue(failure);
    await user.type(box, "l");

    expect(
      await screen.findByText("The search did not work. Try again in a moment.")
    ).toBeInTheDocument();
    expect(screen.queryByText(/No one found/)).toBeNull();
    // Nothing from the earlier search is left to pick as if it matched.
    expect(screen.queryByRole("option", { name: /Mei Ling/ })).toBeNull();
    expect(pb.captureException).toHaveBeenCalledWith(failure);
  });

  it("keeps the last answer on screen while the next search runs", async () => {
    pb.callFunction.mockResolvedValue({ users: [] });
    const user = userEvent.setup();
    void open();
    const box = await screen.findByPlaceholderText("Name, or their full email");
    await user.type(box, "zzz");
    expect(await screen.findByText(/No one found/)).toBeInTheDocument();

    pb.callFunction.mockReturnValue(new Promise(() => {}));
    await user.type(box, "z");
    await waitFor(() => expect(pb.callFunction).toHaveBeenCalledTimes(2));

    expect(screen.getByText(/No one found/)).toBeInTheDocument();
    expect(screen.queryByText("Searching...")).toBeNull();
  });

  it("says it is searching again once a failed search is retried", async () => {
    const user = userEvent.setup();
    void open();
    const box = await screen.findByPlaceholderText("Name, or their full email");
    await user.type(box, "mei");
    await screen.findByRole("option", { name: /Mei Ling/ });

    pb.callFunction.mockRejectedValueOnce(new Error("offline"));
    await user.type(box, "l");
    await screen.findByText("The search did not work. Try again in a moment.");

    pb.callFunction.mockReturnValue(new Promise(() => {}));
    await user.type(box, "i");

    expect(await screen.findByText("Searching...")).toBeInTheDocument();
    expect(screen.queryByText(/No one found/)).toBeNull();
  });

  it("marks a member already here, and does not offer them", async () => {
    const user = userEvent.setup();
    void open();

    await user.type(
      await screen.findByPlaceholderText("Name, or their full email"),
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
    expect(pb.notifySuccess).toHaveBeenCalledWith(
      "Mei Ling added as Publisher. They'll get an email."
    );
    expect(pb.notifyWarning).not.toHaveBeenCalled();
  });

  it("shows the email of the person picked, to tell apart two of one name", async () => {
    const user = userEvent.setup();
    void open();

    await pickMei(user);

    expect(screen.getByText("me•••@example.com")).toBeInTheDocument();
  });

  it("forgets the pick once the box is typed over", async () => {
    const user = userEvent.setup();
    void open();

    await pickMei(user);
    // Edited, never emptied: emptying the box clears the pick by itself.
    await user.type(
      screen.getByPlaceholderText("Name, or their full email"),
      "{Backspace}{Backspace}{Backspace}{Backspace}Tan"
    );
    expect(screen.queryByText("me•••@example.com")).toBeNull();
    // fireEvent and hidden: the search's list may be open over the dialog,
    // hiding its buttons, and waiting on it would race the debounce.
    fireEvent.click(screen.getByRole("button", { name: "Add", hidden: true }));

    expect(
      await screen.findByRole("alert", { hidden: true })
    ).toHaveTextContent("Choose someone from the results.");
    expect(pb.createData).not.toHaveBeenCalled();
  });

  it("names someone without a name by their email", async () => {
    pb.callFunction.mockResolvedValue({
      users: [{ id: "u7", name: "", email: "nina@example.com", member: false }]
    });
    const user = userEvent.setup();
    const done = open();

    await user.type(
      await screen.findByPlaceholderText("Name, or their full email"),
      "nina@example.com"
    );
    await user.click(
      await screen.findByRole("option", { name: /nina@example\.com/ })
    );
    await user.click(screen.getByRole("button", { name: "Add" }));

    await expect(done).resolves.toBe(true);
    expect(pb.notifySuccess).toHaveBeenCalledWith(
      "nina@example.com added as Publisher. They'll get an email."
    );
  });

  it("asks for someone under the box when nobody was picked", async () => {
    const user = userEvent.setup();
    void open();

    await user.click(await screen.findByRole("button", { name: "Add" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Choose someone from the results."
    );
    expect(pb.createData).not.toHaveBeenCalled();
  });

  it("says under the box when they joined since the search", async () => {
    pb.getFirstItemOfList.mockResolvedValue({ id: "r1" });
    const user = userEvent.setup();
    void open();

    await pickMei(user);
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "They're already a member of this congregation."
    );
    expect(pb.createData).not.toHaveBeenCalled();
  });

  describe("someone with no account", () => {
    beforeEach(() => {
      pb.callFunction.mockImplementation((path: string) =>
        Promise.resolve(
          path === "/user/search" ? { users: [] } : { emailed: true }
        )
      );
    });

    it("invites a full email that has no account, with a name, role and groups", async () => {
      const user = userEvent.setup();
      const done = open();

      await user.type(
        await screen.findByPlaceholderText("Name, or their full email"),
        " John@Example.com"
      );
      await user.type(await screen.findByLabelText("Their name"), "John Tan");
      await user.click(await screen.findByRole("button", { name: "Group 2" }));
      await user.click(screen.getByRole("button", { name: "Invite" }));

      await expect(done).resolves.toBe(true);
      expect(pb.callFunction).toHaveBeenCalledWith(
        "/user/invite",
        expect.objectContaining({
          body: {
            congregation: "cong1",
            email: "john@example.com",
            name: "John Tan",
            role: USER_ACCESS_LEVELS.PUBLISHER.CODE,
            groups: ["g1"]
          }
        })
      );
      expect(pb.createData).not.toHaveBeenCalled();
      expect(pb.notifySuccess).toHaveBeenCalledWith(
        expect.stringContaining("john@example.com")
      );
    });

    it("says so when the invitation was saved but its email was not sent", async () => {
      pb.callFunction.mockImplementation((path: string) =>
        Promise.resolve(
          path === "/user/search" ? { users: [] } : { emailed: false }
        )
      );
      const user = userEvent.setup();
      const done = open();

      await user.type(
        await screen.findByPlaceholderText("Name, or their full email"),
        "john@example.com"
      );
      await user.type(await screen.findByLabelText("Their name"), "John Tan");
      await user.click(screen.getByRole("button", { name: "Invite" }));

      await expect(done).resolves.toBe(true);
      expect(pb.notifyError).toHaveBeenCalledWith(
        expect.stringMatching(/email to john@example.com could not be sent/)
      );
      expect(pb.notifySuccess).not.toHaveBeenCalled();
    });

    it("stays open with the reason when the server refuses", async () => {
      pb.callFunction.mockImplementation((path: string) =>
        path === "/user/search"
          ? Promise.resolve({ users: [] })
          : Promise.reject({
              status: 400,
              response: { message: "This account is disabled.", data: {} }
            })
      );
      const user = userEvent.setup();
      void open();

      await user.type(
        await screen.findByPlaceholderText("Name, or their full email"),
        "john@example.com"
      );
      await user.type(await screen.findByLabelText("Their name"), "John Tan");
      await user.click(screen.getByRole("button", { name: "Invite" }));

      await waitFor(() => expect(pb.notifyError).toHaveBeenCalledOnce());
      expect(formatErrorMessage(pb.notifyError.mock.lastCall![0])).toMatch(
        /This account is disabled/
      );
      expect(screen.getByLabelText("Their name")).toHaveValue("John Tan");
      expect(screen.getByRole("button", { name: "Invite" })).toBeEnabled();
    });

    it("waits for the search of the address as it now reads", async () => {
      let answer: (value: { users: never[] }) => void = () => {};
      const user = userEvent.setup();
      void open();
      const box = await screen.findByPlaceholderText(
        "Name, or their full email"
      );

      await user.type(box, "john@example.co");
      await screen.findByLabelText("Their name");
      pb.callFunction.mockImplementation(
        () => new Promise((resolve) => (answer = resolve))
      );
      await user.type(box, "m");

      expect(screen.queryByLabelText("Their name")).not.toBeInTheDocument();
      await waitFor(() => expect(pb.callFunction).toHaveBeenCalledTimes(2));
      answer({ users: [] });
      expect(await screen.findByLabelText("Their name")).toBeInTheDocument();
    });

    it.each([
      ["Enter is pressed", (user: UserEvent) => user.keyboard("{Enter}")],
      [
        "the form is tapped",
        (user: UserEvent) => user.click(screen.getByText("Access level"))
      ]
    ])(
      "keeps the address when %s before the search answers",
      async (_name, act) => {
        let answer: (value: { users: never[] }) => void = () => {};
        pb.callFunction.mockImplementation(
          () => new Promise((resolve) => (answer = resolve))
        );
        const user = userEvent.setup();
        void open();
        const box = await screen.findByPlaceholderText(
          "Name, or their full email"
        );

        await user.type(box, "john@example.com");
        await act(user);
        await waitFor(() => expect(pb.callFunction).toHaveBeenCalled());
        answer({ users: [] });

        expect(await screen.findByLabelText("Their name")).toBeInTheDocument();
        expect(box).toHaveValue("john@example.com");
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      }
    );

    it("does not offer to invite a name nobody matched", async () => {
      const user = userEvent.setup();
      void open();

      await user.type(
        await screen.findByPlaceholderText("Name, or their full email"),
        "zzz"
      );

      expect(
        await screen.findByText(/type their full email to invite them/)
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Their name")).not.toBeInTheDocument();
    });
  });

  it("says why nobody may be found", async () => {
    pb.callFunction.mockResolvedValue({ users: [] });
    const user = userEvent.setup();
    void open();

    await user.type(
      await screen.findByPlaceholderText("Name, or their full email"),
      "zzz"
    );

    expect(
      await screen.findByText(/type their full email/)
    ).toBeInTheDocument();
  });

  it("offers no groups when the congregation has none", async () => {
    pb.groups.mockResolvedValue([]);
    void open();

    await screen.findByRole("heading", { name: "Add member" });

    expect(pb.groups).toHaveBeenCalledWith("cong1", "invite");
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
