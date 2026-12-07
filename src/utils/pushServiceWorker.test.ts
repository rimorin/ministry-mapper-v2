import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Listener = (event: Record<string, unknown>) => void;

const script = readFileSync(
  resolve(__dirname, "../../public/push-sw.js"),
  "utf8"
);

const worker = () => {
  const listeners: Record<string, Listener> = {};
  const self = {
    location: { origin: "https://app.example.test" },
    addEventListener: (type: string, listener: Listener) => {
      listeners[type] = listener;
    },
    registration: { showNotification: vi.fn() },
    clients: { matchAll: vi.fn(), openWindow: vi.fn() }
  };
  new Function("self", script)(self);
  return { self, listeners };
};

const pushEvent = (message: unknown) => {
  const waitUntil = vi.fn();
  return {
    event: {
      data: { json: () => message },
      waitUntil
    },
    waitUntil
  };
};

describe("push service worker", () => {
  let sw: ReturnType<typeof worker>;

  beforeEach(() => {
    sw = worker();
  });

  it("shows a declarative notification from its fields", () => {
    const { event } = pushEvent({
      web_push: 8030,
      notification: {
        title: "You were given a map",
        body: "Blk 301",
        tag: "abc",
        lang: "en",
        navigate: "https://app.example.test/map/abc"
      }
    });

    sw.listeners.push(event);

    expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
      "You were given a map",
      expect.objectContaining({
        body: "Blk 301",
        tag: "abc",
        data: { navigate: "https://app.example.test/map/abc" }
      })
    );
  });

  it("ignores a message with no title", () => {
    const { event, waitUntil } = pushEvent({
      web_push: 8030,
      notification: {}
    });
    sw.listeners.push(event);
    expect(waitUntil).not.toHaveBeenCalled();
  });

  it("opens the map in the app window that is already open", async () => {
    const open = {
      url: "https://app.example.test/",
      focus: vi.fn(),
      navigate: vi.fn()
    };
    sw.self.clients.matchAll.mockResolvedValue([open]);
    const waitUntil = vi.fn();

    sw.listeners.notificationclick({
      notification: {
        close: vi.fn(),
        data: { navigate: "https://app.example.test/map/abc" }
      },
      waitUntil
    });
    await waitUntil.mock.calls[0][0];

    expect(open.focus).toHaveBeenCalled();
    expect(open.navigate).toHaveBeenCalledWith(
      "https://app.example.test/map/abc"
    );
    expect(sw.self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("opens a window when the app is closed", async () => {
    sw.self.clients.matchAll.mockResolvedValue([]);
    const waitUntil = vi.fn();

    sw.listeners.notificationclick({
      notification: {
        close: vi.fn(),
        data: { navigate: "https://app.example.test/map/abc" }
      },
      waitUntil
    });
    await waitUntil.mock.calls[0][0];

    expect(sw.self.clients.openWindow).toHaveBeenCalledWith(
      "https://app.example.test/map/abc"
    );
  });

  it("never navigates away from the app", () => {
    const waitUntil = vi.fn();
    sw.listeners.notificationclick({
      notification: {
        close: vi.fn(),
        data: { navigate: "https://elsewhere.test/" }
      },
      waitUntil
    });
    expect(waitUntil).not.toHaveBeenCalled();
  });
});
