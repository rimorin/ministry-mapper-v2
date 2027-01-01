import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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
  const { hook, searchHook } = memoryLocation({ path: `/usermgmt?${search}` });
  render(
    <Router hook={hook} searchHook={searchHook}>
      <UserManagement />
    </Router>
  );
};

describe("email link page", () => {
  beforeEach(() => {
    cleanupSession.mockReset();
    confirmVerification.mockReset();
  });

  it("verifies the email, which ends the session here", async () => {
    confirmVerification.mockResolvedValue(true);
    open("mode=verifyEmail&oobCode=abc");
    expect(await screen.findByText("Your email is verified")).toBeVisible();
    expect(confirmVerification).toHaveBeenCalledWith("abc");
    expect(cleanupSession).toHaveBeenCalled();
  });

  it("says why a link failed", async () => {
    confirmVerification.mockRejectedValue(new Error("Too old"));
    open("mode=verifyEmail&oobCode=abc");
    expect(await screen.findByText(/Too old/)).toBeVisible();
  });

  it("turns down a password reset link, as passwords are gone", () => {
    open("mode=resetPassword&oobCode=abc");
    expect(screen.getByText("This link didn't work")).toBeVisible();
    expect(confirmVerification).not.toHaveBeenCalled();
  });
});
