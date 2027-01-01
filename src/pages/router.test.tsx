import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { Router as WouterRouter } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { LazyMotion, domAnimation } from "motion/react";

const mocks = vi.hoisted(() => ({ trackPageview: vi.fn() }));

vi.mock("../utils/analytics", () => ({
  trackPageview: mocks.trackPageview
}));

// The lazy page modules pull in maps, charts and PocketBase. The pageview
// effect runs on mount regardless of whether they resolve, so stub them out.
const stub = (name: string) => ({ default: () => <div>{name}</div> });
vi.mock("./map", () => stub("map"));
vi.mock("./frontpage", () => stub("frontpage"));
vi.mock("./usrmgmt", () => stub("usrmgmt"));
vi.mock("./oauthcallback", () => stub("oauthcallback"));
vi.mock("../components/statics/notfound", () => stub("notfound"));

const Router = (await import("./router")).default;

const renderAt = (path: string) => {
  const { hook } = memoryLocation({ path });
  return render(
    <WouterRouter hook={hook}>
      <Router />
    </WouterRouter>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Router pageviews", () => {
  it("reports the route pattern for a map link, never the token", () => {
    renderAt("/map/super-secret-link-token");

    expect(mocks.trackPageview).toHaveBeenCalledWith("/map/:id");
    const reported = mocks.trackPageview.mock.calls.flat().join(" ");
    expect(reported).not.toContain("super-secret-link-token");
  });

  it("reports static routes as they are", () => {
    renderAt("/usermgmt");

    expect(mocks.trackPageview).toHaveBeenCalledWith("/usermgmt");
  });

  it("does not report the front page, which reports its own screens", () => {
    renderAt("/");

    expect(mocks.trackPageview).not.toHaveBeenCalled();
  });

  it("does not mistake a lookalike path for the map route", () => {
    renderAt("/maps/abc");

    expect(mocks.trackPageview).toHaveBeenCalledWith("/maps/abc");
  });
});

describe("Router sign-up links", () => {
  it("open the sign-in page", async () => {
    renderAt("/signup");

    expect(await screen.findByText("frontpage")).toBeInTheDocument();
  });
});

describe("Router transitions", () => {
  it("keeps the leaving page on screen while it fades out", async () => {
    const { hook, navigate } = memoryLocation({ path: "/" });
    // Without animation features the exit is skipped and the page swaps at once.
    render(
      <LazyMotion features={domAnimation}>
        <WouterRouter hook={hook}>
          <Router />
        </WouterRouter>
      </LazyMotion>
    );
    await screen.findByText("frontpage");

    act(() => navigate("/usermgmt"));

    expect(screen.getByText("frontpage")).toBeInTheDocument();
    expect(await screen.findByText("usrmgmt")).toBeInTheDocument();
  });
});

describe("Router preload", () => {
  const loadedAt = async (path: string) => {
    const loaded: string[] = [];
    vi.doMock("./map", () => (loaded.push("map"), stub("map")));
    vi.doMock(
      "./frontpage",
      () => (loaded.push("frontpage"), stub("frontpage"))
    );
    window.history.pushState({}, "", path);
    vi.resetModules();
    await import("./router");
    await vi.dynamicImportSettled();
    window.history.pushState({}, "", "/");
    vi.doUnmock("./map");
    vi.doUnmock("./frontpage");
    return loaded;
  };

  it("starts loading a map link's page before it renders", async () => {
    expect(await loadedAt("/map/abc")).toEqual(["map"]);
  });

  it("starts loading the front page before it renders", async () => {
    expect(await loadedAt("/")).toEqual(["frontpage"]);
  });

  it("starts nothing for other pages", async () => {
    expect(await loadedAt("/maps/abc")).toEqual([]);
  });
});
