import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/utils/test";
import PushSetting from "./push-setting";

const push = vi.hoisted(() => ({
  state: "off" as string,
  isBusy: false,
  turnOn: vi.fn(),
  turnOff: vi.fn()
}));

vi.mock("../../hooks/usePushNotifications", () => ({ default: () => push }));

const install = vi.hoisted(() => ({
  way: null as string | null,
  install: vi.fn()
}));

vi.mock("../../hooks/useInstall", () => ({ default: () => install }));

describe("PushSetting", () => {
  beforeEach(() => {
    push.state = "off";
    push.turnOn.mockReset();
    push.turnOff.mockReset();
  });

  it("turns notifications on and off with the switch", async () => {
    const { rerender } = render(<PushSetting />);
    const toggle = screen.getByRole("switch", {
      name: "Notify me on this device when I'm given a map"
    });

    await userEvent.click(toggle);
    expect(push.turnOn).toHaveBeenCalledOnce();

    push.state = "on";
    rerender(<PushSetting />);
    await userEvent.click(screen.getByRole("switch"));
    expect(push.turnOff).toHaveBeenCalledOnce();
  });

  it("says how to allow notifications once they are blocked", () => {
    push.state = "blocked";
    render(<PushSetting />);

    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByText(/blocked for this app/)).toBeInTheDocument();
  });

  it("sends an iPhone to the install guide before notifications", async () => {
    push.state = "install";
    install.way = "steps";
    render(<PushSetting />);

    expect(screen.getByText(/Home Screen first/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show me how" }));
    expect(install.install).toHaveBeenCalledOnce();
  });

  it("is left out where notifications are not available", () => {
    push.state = "unavailable";
    const { container } = render(<PushSetting />);
    expect(container).toBeEmptyDOMElement();
  });
});
