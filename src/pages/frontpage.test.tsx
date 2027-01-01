import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { AuthRecord } from "pocketbase";
import * as pocketbase from "../utils/pocketbase";

vi.mock("../utils/pocketbase", () => ({
  authListener: vi.fn(() => () => {}),
  getUser: vi.fn().mockReturnValue(null),
  refreshAuth: vi.fn().mockResolvedValue({})
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (_: string, fallback: string) => fallback })
}));
vi.mock("../components/navigation/branding", () => ({ default: () => null }));
vi.mock("../components/navigation/button", () => ({ default: () => null }));
vi.mock("../components/navigation/themetoggle", () => ({
  default: () => null
}));
vi.mock("../components/navigation/releasehistorybtn", () => ({
  default: () => null
}));
vi.mock("../components/navigation/languagebtn", () => ({
  default: () => null
}));
vi.mock("../components/navigation/verification", () => ({
  default: () => "check your email"
}));
vi.mock("../i18n/LanguageSelector", () => ({ default: () => null }));
vi.mock("../hooks/useUIManagement", () => ({
  default: () => ({
    showLanguageSelector: false,
    toggleLanguageSelector: vi.fn()
  })
}));
vi.mock("../components/utils/suspense", () => ({
  default: (Component: React.ComponentType) => Component
}));
vi.mock("./signin", () => ({ default: () => "sign-in page" }));
vi.mock("./admin/index", () => ({ default: () => "the app" }));

const mockUser = { id: "user123", verified: true } as unknown as ReturnType<
  typeof pocketbase.getUser
>;

const renderFrontPage = async () => {
  const { default: FrontPage } = await import("./frontpage");
  return render(<FrontPage />);
};

describe("FrontPage — auth refresh on mount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pocketbase.authListener).mockReturnValue(() => {});
    vi.mocked(pocketbase.refreshAuth).mockResolvedValue({} as never);
  });

  it("calls refreshAuth on mount when a user is already logged in", async () => {
    vi.mocked(pocketbase.getUser).mockReturnValue(mockUser);

    await renderFrontPage();

    await waitFor(() => {
      expect(pocketbase.refreshAuth).toHaveBeenCalledOnce();
    });
  });

  it("does not call refreshAuth when no user is logged in", async () => {
    vi.mocked(pocketbase.getUser).mockReturnValue(null);

    await renderFrontPage();

    await waitFor(() => {
      expect(pocketbase.refreshAuth).not.toHaveBeenCalled();
    });
  });

  it("does not throw when refreshAuth fails", async () => {
    vi.mocked(pocketbase.getUser).mockReturnValue(mockUser);
    vi.mocked(pocketbase.refreshAuth).mockRejectedValue(new Error("network"));

    await expect(renderFrontPage()).resolves.not.toThrow();
  });
});

describe("FrontPage — what it opens", () => {
  it.each([
    ["the sign-in page when signed out", null, "sign-in page"],
    ["the app once signed in", mockUser, "the app"],
    [
      "the verification page for an unproven address",
      { id: "user123", verified: false },
      "check your email"
    ]
  ])("%s", async (_name, user, text) => {
    vi.mocked(pocketbase.getUser).mockReturnValue(user as typeof mockUser);
    await renderFrontPage();
    expect(await screen.findByText(text)).toBeVisible();
  });

  it("follows a sign-in and a sign-out", async () => {
    vi.mocked(pocketbase.getUser).mockReturnValue(null);
    await renderFrontPage();
    const changed = vi.mocked(pocketbase.authListener).mock.lastCall![0];

    act(() => changed(mockUser as AuthRecord));
    expect(await screen.findByText("the app")).toBeVisible();
    act(() => changed(null));
    expect(await screen.findByText("sign-in page")).toBeVisible();
  });
});
