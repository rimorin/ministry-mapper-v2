import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/utils/test";
import PushPrompt from "./push-prompt";

const push = vi.hoisted(() => ({
  state: "off" as string,
  isBusy: false,
  turnOn: vi.fn(),
  turnOff: vi.fn()
}));

vi.mock("../../hooks/usePushNotifications", () => ({ default: () => push }));

const install = vi.hoisted(() => ({ installed: true }));

vi.mock("../../utils/install", () => ({
  isInstalled: () => install.installed,
  isTouchScreen: () => true
}));

describe("PushPrompt", () => {
  beforeEach(() => {
    push.state = "off";
    install.installed = true;
    push.turnOn.mockReset();
    localStorage.clear();
  });

  it("offers to turn notifications on", async () => {
    render(<PushPrompt />);

    expect(
      screen.getByText("Get notified when you're given a map")
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Turn on" }));
    expect(push.turnOn).toHaveBeenCalledOnce();
  });

  it("waits for the Home Screen app on a phone", () => {
    install.installed = false;
    render(<PushPrompt />);

    expect(screen.queryByText(/Get notified/)).toBeNull();
  });

  it.each(["on", "blocked", "install", "unavailable", "checking"])(
    "stays out of the way when notifications are %s",
    (state) => {
      push.state = state;
      const { container } = render(<PushPrompt />);
      expect(container).toBeEmptyDOMElement();
    }
  );

  it("is not offered again once dismissed", async () => {
    const { unmount } = render(<PushPrompt />);
    await userEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(screen.queryByText(/Get notified/)).toBeNull();
    unmount();

    render(<PushPrompt />);
    expect(screen.queryByText(/Get notified/)).toBeNull();
  });
});
