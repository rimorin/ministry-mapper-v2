import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import UserManagement from "./usrmgmt";

const { cleanupSession, confirmVerification } = vi.hoisted(() => ({
  cleanupSession: vi.fn(),
  confirmVerification: vi.fn()
}));
vi.mock("../utils/pocketbase", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  cleanupSession,
  confirmVerification
}));
vi.mock("../components/navigation/authlayout", () => ({
  default: ({ children }: { children: ReactNode }) => children
}));

const open = (search: string) => {
  const { hook, searchHook, history } = memoryLocation({
    path: `/usermgmt?${search}`,
    record: true
  });
  render(
    <Router hook={hook} searchHook={searchHook}>
      <UserManagement />
    </Router>
  );
  return history;
};

describe("email link page", () => {
  beforeEach(() => {
    cleanupSession.mockReset();
    confirmVerification.mockReset();
  });

  it("verifies the email, which ends the session here", async () => {
    confirmVerification.mockResolvedValue(true);
    const history = open("mode=verifyEmail&oobCode=abc");
    expect(await screen.findByText("Your email is verified")).toBeVisible();
    expect(confirmVerification).toHaveBeenCalledWith("abc");
    expect(cleanupSession).toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Back to sign in" })
    );
    expect(history.at(-1)).toBe("/");
  });

  it("says why a link failed", async () => {
    confirmVerification.mockRejectedValue(new Error("Too old"));
    open("mode=verifyEmail&oobCode=abc");
    expect(await screen.findByText(/Too old/)).toBeVisible();
    expect(cleanupSession).not.toHaveBeenCalled();
  });

  it.each([
    [
      "a password reset link, as passwords are gone",
      "mode=resetPassword&oobCode=abc"
    ],
    ["a link with nothing in it", ""]
  ])("turns down %s", (_name, search) => {
    open(search);
    expect(screen.getByText("This link didn't work")).toBeVisible();
    expect(confirmVerification).not.toHaveBeenCalled();
  });
});
