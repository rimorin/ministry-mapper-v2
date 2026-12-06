import { describe, it, expect, beforeEach, vi } from "vitest";
import NiceModal from "@ebay/nice-modal-react";
import { render, screen, waitFor, userEvent } from "../../utils/test";
import UpdateMapMessages from "./mapmessages";
import { Policy } from "../../utils/policies";
import { USER_ACCESS_LEVELS, MESSAGE_TYPES } from "../../utils/constants";

const pb = vi.hoisted(() => ({
  getList: vi.fn(),
  createData: vi.fn(),
  updateDataById: vi.fn(),
  deleteDataById: vi.fn()
}));

vi.mock("../../utils/pocketbase", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../utils/pocketbase")>()),
  ...pb
}));

vi.mock("../../hooks/useRealtime", () => ({ default: vi.fn() }));
vi.mock("../../hooks/useOnSSEReconnect", () => ({ default: vi.fn() }));

const record = (
  id: string,
  message: string,
  type: string,
  created_by: string,
  extra: { read?: boolean; pinned?: boolean } = {}
) => ({
  id,
  message,
  type,
  created_by,
  read: false,
  pinned: false,
  created: "2026-12-03 08:00:00.000Z",
  ...extra
});

const records = [
  record("m1", "Use the side gate", MESSAGE_TYPES.ADMIN, "Alpha Admin", {
    read: true,
    pinned: true
  }),
  record("m2", "Unit 05-12 is wrong", MESSAGE_TYPES.PUBLISHER, "Sam Lee"),
  record("m3", "Thanks, fixed", MESSAGE_TYPES.ADMIN, "Alpha Admin", {
    read: true
  })
];

const policyFor = (role: string, name: string) =>
  new Policy(name, [], 1, undefined, role, 1, "cong1");

const open = (role: string, name: string, messageType: string) => {
  render(<></>);
  void NiceModal.show(UpdateMapMessages, {
    name: "Blk 100A",
    mapId: "map1",
    policy: policyFor(role, name),
    messageType
  });
};

describe("UpdateMapMessages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pb.getList.mockResolvedValue(records);
    pb.createData.mockResolvedValue({});
    pb.updateDataById.mockResolvedValue({});
  });

  it("shows pinned instructions above the conversation, not in it", async () => {
    open(USER_ACCESS_LEVELS.PUBLISHER.CODE, "Sam Lee", MESSAGE_TYPES.PUBLISHER);

    const instructions = await screen.findByRole("alert");
    expect(instructions).toHaveTextContent("Use the side gate");
    expect(screen.getAllByText("Use the side gate")).toHaveLength(1);
    expect(screen.getByText("Unit 05-12 is wrong")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Unpin" })
    ).not.toBeInTheDocument();
    expect(pb.updateDataById).not.toHaveBeenCalled();
  });

  it("marks what publishers wrote as read when an administrator opens it", async () => {
    open(
      USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE,
      "Alpha Admin",
      MESSAGE_TYPES.ADMIN
    );

    await waitFor(() =>
      expect(pb.updateDataById).toHaveBeenCalledWith(
        "messages",
        "m2",
        { read: true },
        expect.anything()
      )
    );
    expect(pb.updateDataById).toHaveBeenCalledTimes(1);
  });

  it("lets an administrator pin their own message again, but not a publisher's", async () => {
    const user = userEvent.setup();
    open(
      USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE,
      "Alpha Admin",
      MESSAGE_TYPES.ADMIN
    );

    const pins = await screen.findAllByRole("button", {
      name: /^Pin the .* message as an instruction$/
    });
    expect(pins).toHaveLength(1);
    await user.click(pins[0]);

    expect(pb.updateDataById).toHaveBeenCalledWith(
      "messages",
      "m3",
      { pinned: true },
      expect.anything()
    );
  });

  it("lets an administrator pin a new message as an instruction", async () => {
    const user = userEvent.setup();
    open(
      USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE,
      "Alpha Admin",
      MESSAGE_TYPES.ADMIN
    );

    await user.type(
      await screen.findByRole("textbox", { name: "Enter message" }),
      "Ring twice"
    );
    await user.click(screen.getByRole("switch"));
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(pb.createData).toHaveBeenCalledWith(
      "messages",
      {
        map: "map1",
        message: "Ring twice",
        congregation: "cong1",
        read: true,
        pinned: true
      },
      expect.anything()
    );
  });

  it("asks before an administrator deletes a message", async () => {
    const user = userEvent.setup();
    pb.deleteDataById.mockResolvedValue(true);
    open(
      USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE,
      "Alpha Admin",
      MESSAGE_TYPES.ADMIN
    );

    await user.click(
      await screen.findByRole("button", {
        name: /^Delete the .* message from Sam Lee$/
      })
    );
    expect(pb.deleteDataById).not.toHaveBeenCalled();

    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() =>
      expect(pb.deleteDataById).toHaveBeenCalledWith(
        "messages",
        "m2",
        expect.anything()
      )
    );
  });

  it("tells the page that opened it when it closes", async () => {
    const user = userEvent.setup();
    render(<></>);
    const closed = NiceModal.show(UpdateMapMessages, {
      name: "Blk 100A",
      mapId: "map1",
      policy: policyFor(USER_ACCESS_LEVELS.PUBLISHER.CODE, "Sam Lee"),
      messageType: MESSAGE_TYPES.PUBLISHER
    });

    await user.click(await screen.findByRole("button", { name: "Close" }));

    await expect(closed).resolves.toBeUndefined();
  });

  it("offers no pinning to a publisher", async () => {
    const user = userEvent.setup();
    open(USER_ACCESS_LEVELS.PUBLISHER.CODE, "Sam Lee", MESSAGE_TYPES.PUBLISHER);

    await user.type(
      await screen.findByRole("textbox", { name: "Enter message" }),
      "Gate is locked{Enter}"
    );

    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(pb.createData).toHaveBeenCalledWith(
      "messages",
      {
        map: "map1",
        message: "Gate is locked",
        congregation: "cong1",
        read: false
      },
      expect.anything()
    );
  });
});
