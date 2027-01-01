import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginComponent from "./signin";

const { authenticateOTP, oauth2ProviderOffered, requestOTP, startOAuth2Flow } =
  vi.hoisted(() => ({
    authenticateOTP: vi.fn(),
    oauth2ProviderOffered: vi.fn(),
    requestOTP: vi.fn(),
    startOAuth2Flow: vi.fn()
  }));
vi.mock("../utils/pocketbase", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  authenticateOTP,
  oauth2ProviderOffered,
  requestOTP,
  startOAuth2Flow
}));

const signInWithCode = async () => {
  const user = userEvent.setup();
  render(<LoginComponent />);
  const email = screen.getByLabelText("Email address");
  await user.clear(email);
  await user.type(email, "sam@example.com");
  await user.click(screen.getByRole("button", { name: "Email me a code" }));
  await screen.findByText("Check your email");
  return user;
};

describe("sign-in page", () => {
  beforeEach(() => {
    // jsdom has no layout, and the code boxes ask for it.
    document.elementFromPoint = () => null;
    localStorage.clear();
    sessionStorage.clear();
    window.location.hash = "";
    requestOTP.mockReset().mockResolvedValue("otp-1");
    authenticateOTP.mockReset().mockResolvedValue({});
    oauth2ProviderOffered.mockReset().mockResolvedValue(true);
    startOAuth2Flow.mockReset().mockResolvedValue(undefined);
  });

  it("says how to join instead of offering a sign-up", () => {
    render(<LoginComponent />);
    expect(screen.getByText(/administrator to invite you/)).toBeVisible();
    expect(screen.getByRole("link", { name: "privacy policy" })).toBeVisible();
    expect(screen.queryByText(/password|sign up/i)).toBeNull();
  });

  it.each(["", "sam@"])("sends no code to the address %j", async (typed) => {
    const user = userEvent.setup();
    render(<LoginComponent />);
    const email = screen.getByLabelText("Email address");
    if (typed) await user.type(email, typed);
    await user.click(screen.getByRole("button", { name: "Email me a code" }));
    await waitFor(() =>
      expect(email.closest("form")).toHaveAttribute("data-validated", "true")
    );
    expect(requestOTP).not.toHaveBeenCalled();
  });

  it("keeps the Google and Apple buttons out of the email form", async () => {
    render(<LoginComponent />);
    const apple = await screen.findByRole("button", { name: /Apple/ });
    const form = screen.getByLabelText("Email address").closest("form");
    expect(form).toContainElement(
      screen.getByRole("button", { name: "Email me a code" })
    );
    expect(form).not.toContainElement(apple);
    expect(form).not.toContainElement(
      screen.getByRole("button", { name: /Google/ })
    );
  });

  it.each(["google", "apple"])("signs in with %s", async (provider) => {
    const user = userEvent.setup();
    render(<LoginComponent />);
    await user.click(
      await screen.findByRole("button", { name: new RegExp(provider, "i") })
    );
    expect(startOAuth2Flow).toHaveBeenCalledWith(provider);
    expect(screen.getByText("Signing in...")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Email me a code" })
    ).toBeDisabled();
  });

  it("offers Apple only when the backend does", async () => {
    oauth2ProviderOffered.mockResolvedValue(false);
    render(<LoginComponent />);
    await waitFor(() =>
      expect(oauth2ProviderOffered).toHaveBeenCalledWith("apple")
    );
    await act(async () => {});
    expect(screen.queryByRole("button", { name: /Apple/ })).toBeNull();
  });

  it("tells a member to check the spam folder when no code arrives", async () => {
    await signInWithCode();
    expect(requestOTP).toHaveBeenCalledWith("sam@example.com");
    expect(screen.getByText(/spam folder/)).toBeVisible();
    expect(screen.queryByText(/administrator/)).toBeNull();
  });

  it("signs in by itself at the sixth digit", async () => {
    const user = await signInWithCode();
    const verify = screen.getByRole("button", { name: "Verify" });
    expect(verify).toBeDisabled();
    await user.type(screen.getByLabelText("One-time code"), "12345");
    expect(authenticateOTP).not.toHaveBeenCalled();
    await user.keyboard("6");
    await waitFor(() =>
      expect(authenticateOTP).toHaveBeenCalledExactlyOnceWith("otp-1", "123456")
    );
  });

  it("takes another code after a refused one", async () => {
    authenticateOTP.mockRejectedValueOnce({ status: 400 });
    const user = await signInWithCode();
    const boxes = screen.getByLabelText("One-time code");
    await user.type(boxes, "111111");
    await waitFor(() => expect(boxes).toHaveValue(""));
    await user.type(boxes, "123456");
    await waitFor(() =>
      expect(authenticateOTP).toHaveBeenLastCalledWith("otp-1", "123456")
    );
  });

  it("pastes the code out of the email's text", async () => {
    const user = await signInWithCode();
    await navigator.clipboard.writeText("123456 is your sign-in code");
    await user.click(screen.getByRole("button", { name: "Paste code" }));
    await waitFor(() =>
      expect(authenticateOTP).toHaveBeenCalledWith("otp-1", "123456")
    );
  });

  it.each(["call 91234567", "123456 or 654321", ""])(
    "does not guess a code from %j",
    async (copied) => {
      const user = await signInWithCode();
      await navigator.clipboard.writeText(copied);
      await user.click(screen.getByRole("button", { name: "Paste code" }));
      expect(screen.getByLabelText("One-time code")).toHaveValue("");
      expect(authenticateOTP).not.toHaveBeenCalled();
    }
  );

  it("goes back to correct the address", async () => {
    const user = await signInWithCode();
    await user.click(screen.getByRole("button", { name: "Back to sign in" }));
    expect(screen.getByLabelText("Email address")).toHaveValue(
      "sam@example.com"
    );
    expect(authenticateOTP).not.toHaveBeenCalled();
  });

  it("fills in an invitation's address, and keeps it out of the URL", async () => {
    window.location.hash = "email=sam@example.com";
    const { unmount } = render(<LoginComponent />);
    expect(screen.getByLabelText("Email address")).toHaveValue(
      "sam@example.com"
    );
    expect(screen.getByText(/You were invited/)).toBeVisible();
    expect(screen.queryByText(/New here/)).toBeNull();
    expect(window.location.hash).toBe("");

    unmount();
    render(<LoginComponent />);
    expect(screen.getByLabelText("Email address")).toHaveValue(
      "sam@example.com"
    );
  });

  it("sends someone invited back to their administrator", async () => {
    window.location.hash = "email=sam@example.com";
    await signInWithCode();
    expect(screen.getByText(/ask your administrator/)).toBeVisible();
  });
});
