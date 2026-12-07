import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor } from "@/utils/test";
import PushPrompt from "./push-prompt";

const push = vi.hoisted(() => ({
  state: "off" as string,
  isBusy: false,
  turnOn: vi.fn(),
  turnOff: vi.fn()
}));

vi.mock("../../hooks/usePushNotifications", () => ({ default: () => push }));

describe("PushPrompt", () => {
  beforeEach(() => {
    push.state = "off";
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

  it("explains how to allow notifications once they are blocked", () => {
    push.state = "blocked";
    render(<PushPrompt />);

    expect(
      screen.getByText(
        "Notifications are blocked for this app. Allow them in your device's settings, then come back."
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Turn on" })).toBeNull();
  });

  it.each(["on", "install", "unavailable", "checking"])(
    "stays out of the way when notifications are %s",
    (state) => {
      push.state = state;
      const { container } = render(<PushPrompt />);
      expect(container).toBeEmptyDOMElement();
    }
  );

  it("stays away after push is turned off this visit", () => {
    push.state = "on";
    const { rerender } = render(<PushPrompt />);
    push.state = "off";
    rerender(<PushPrompt />);

    expect(screen.queryByText(/Get notified/)).toBeNull();
  });

  it("is not offered again once dismissed", async () => {
    const { unmount } = render(<PushPrompt />);
    await userEvent.click(screen.getByRole("button", { name: "Not now" }));
    await waitFor(() => expect(screen.queryByText(/Get notified/)).toBeNull());
    unmount();

    render(<PushPrompt />);
    expect(screen.queryByText(/Get notified/)).toBeNull();
  });
});
