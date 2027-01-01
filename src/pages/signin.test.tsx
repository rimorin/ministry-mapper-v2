import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginComponent from "./signin";

const { requestOTP } = vi.hoisted(() => ({ requestOTP: vi.fn() }));
vi.mock("../utils/pocketbase", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  requestOTP
}));

const signInWithCode = async () => {
  const user = userEvent.setup();
  render(<LoginComponent />);
  const email = screen.getByLabelText("Email address");
  await user.clear(email);
  await user.type(email, "sam@example.com");
  await user.click(screen.getByRole("button", { name: "Email me a code" }));
  await screen.findByText("Check your email");
};

describe("sign-in page", () => {
  beforeEach(() => {
    // jsdom has no layout, and the code boxes ask for it.
    document.elementFromPoint = () => null;
    localStorage.clear();
    sessionStorage.clear();
    window.location.hash = "";
    requestOTP.mockReset().mockResolvedValue("otp-1");
  });

  it("says how to join instead of offering a sign-up", () => {
    render(<LoginComponent />);
    expect(screen.getByText(/administrator to invite you/)).toBeVisible();
    expect(screen.getByRole("link", { name: "privacy policy" })).toBeVisible();
    expect(screen.queryByText(/password|sign up/i)).toBeNull();
  });

  it("asks for an email address before sending a code", async () => {
    const user = userEvent.setup();
    render(<LoginComponent />);
    await user.click(screen.getByRole("button", { name: "Email me a code" }));
    expect(requestOTP).not.toHaveBeenCalled();
  });

  it("keeps the Google and Apple buttons out of the email form", () => {
    render(<LoginComponent />);
    const form = screen.getByLabelText("Email address").closest("form");
    expect(form).toContainElement(
      screen.getByRole("button", { name: "Email me a code" })
    );
    expect(form).not.toContainElement(
      screen.getByText("Or use your email").closest("div")
    );
  });

  it("tells a member to check the spam folder when no code arrives", async () => {
    await signInWithCode();
    expect(requestOTP).toHaveBeenCalledWith("sam@example.com");
    expect(screen.getByText(/spam folder/)).toBeVisible();
    expect(screen.queryByText(/administrator/)).toBeNull();
  });

  it("sends someone invited back to their administrator", async () => {
    window.location.hash = "email=sam@example.com";
    await signInWithCode();
    expect(screen.getByText(/ask your administrator/)).toBeVisible();
  });
});
