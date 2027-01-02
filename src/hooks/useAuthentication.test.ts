import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import useAuthentication from "./useAuthentication";
import * as pocketbase from "../utils/pocketbase";
import type { RecordModel, RecordAuthResponse } from "pocketbase";

const { mockNotifyError, mockNotifyInfo } = vi.hoisted(() => ({
  mockNotifyError: vi.fn(),
  mockNotifyInfo: vi.fn()
}));

vi.mock("../utils/pocketbase");
vi.mock("./useNotification", () => ({
  default: () => ({
    notifyError: mockNotifyError,
    notifyWarning: vi.fn(),
    notifyInfo: mockNotifyInfo,
    runAction: vi.fn().mockImplementation(
      async (
        fn: () => Promise<unknown>,
        options?: {
          setLoading?: (v: boolean) => void;
          onError?: (e: unknown) => void;
        }
      ) => {
        options?.setLoading?.(true);
        try {
          await fn();
        } catch (error) {
          options?.onError?.(error);
        } finally {
          options?.setLoading?.(false);
        }
      }
    )
  })
}));

describe("useAuthentication", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    window.location.hash = "";
  });

  describe("initialization", () => {
    it("should initialize with default values", () => {
      const { result } = renderHook(() => useAuthentication());

      expect(result.current.isLogin).toBe(false);
      expect(result.current.isOAuthLoading).toBe(false);
      expect(result.current.otpSessionId).toBe("");
      expect(result.current.otpCode).toBe("");
    });
  });

  describe("loginWithEmailCode", () => {
    it("asks for a code, which then signs in", async () => {
      vi.spyOn(pocketbase, "requestOTP").mockResolvedValue("otp-session-9");
      vi.spyOn(pocketbase, "authenticateOTP").mockResolvedValue({
        record: { id: "user123" } as RecordModel,
        token: "mock-token"
      });
      const { result } = renderHook(() => useAuthentication());

      await act(async () => {
        await result.current.loginWithEmailCode(" John@Example.com ");
      });

      expect(pocketbase.requestOTP).toHaveBeenCalledWith("john@example.com");
      expect(result.current.otpSessionId).toBe("otp-session-9");
      expect(result.current.isLogin).toBe(false);

      await act(async () => {
        await result.current.handleOtpSubmit("otp-session-9", "123456");
      });

      expect(pocketbase.authenticateOTP).toHaveBeenCalledWith(
        "otp-session-9",
        "123456"
      );
    });
  });

  describe("handleOtpSubmit", () => {
    it("should successfully submit OTP", async () => {
      const mockAuthResponse: RecordAuthResponse<RecordModel> = {
        record: { id: "user123" } as RecordModel,
        token: "mock-token"
      };
      vi.spyOn(pocketbase, "authenticateOTP").mockResolvedValue(
        mockAuthResponse
      );

      const { result } = renderHook(() => useAuthentication());

      await act(async () => {
        await result.current.handleOtpSubmit("otp-session-123", "1234");
      });

      expect(result.current.isLogin).toBe(false);
    });

    it("should handle OTP submission errors", async () => {
      const error = new Error("Invalid OTP");
      vi.spyOn(pocketbase, "authenticateOTP").mockRejectedValue(error);

      const { result } = renderHook(() => useAuthentication());

      await act(async () => {
        await result.current.handleOtpSubmit("otp-session-123", "0000");
      });

      expect(result.current.isLogin).toBe(false);
    });

    it.each([
      ["empties the boxes when the code is refused", 400, ""],
      ["keeps the code when the server cannot be reached", 0, "123456"]
    ])("%s", async (_name, status, left) => {
      vi.spyOn(pocketbase, "authenticateOTP").mockRejectedValue({ status });
      const { result } = renderHook(() => useAuthentication());
      act(() => result.current.setOtpCode("123456"));

      await act(async () => {
        await result.current.handleOtpSubmit("otp-session-123", "123456");
      });

      expect(result.current.otpCode).toBe(left);
    });

    it("shows a friendly message for an expired OTP instead of reporting the error", async () => {
      const error = Object.assign(new Error("ClientResponseError"), {
        status: 400,
        response: { message: "Invalid or expired OTP.", data: {} }
      });
      vi.spyOn(pocketbase, "authenticateOTP").mockRejectedValue(error);

      const { result } = renderHook(() => useAuthentication());

      await act(async () => {
        await result.current.handleOtpSubmit("otp-session-123", "0000");
      });

      expect(mockNotifyError).toHaveBeenCalledWith(expect.any(String));
    });
  });

  describe("a page dropped while the person fetches the code", () => {
    const askForCode = async () => {
      vi.spyOn(pocketbase, "requestOTP").mockResolvedValue("otp-session-9");
      const { result, unmount } = renderHook(() => useAuthentication());
      await act(async () => {
        await result.current.loginWithEmailCode("john@example.com");
      });
      unmount();
    };

    afterEach(() => {
      vi.useRealTimers();
    });

    it("opens again on the same request", async () => {
      await askForCode();
      const { result } = renderHook(() => useAuthentication());

      expect(result.current.otpSessionId).toBe("otp-session-9");
      expect(result.current.otpEmail).toBe("john@example.com");

      vi.spyOn(pocketbase, "authenticateOTP").mockResolvedValue({} as never);
      await act(async () => {
        await result.current.handleOtpSubmit("otp-session-9", "123456");
      });
      expect(pocketbase.authenticateOTP).toHaveBeenCalledWith(
        "otp-session-9",
        "123456"
      );
    });

    it.each([
      ["john@example.com", "otp-session-9"],
      ["mary@example.com", ""]
    ])("opened from the invitation of %s", async (email, session) => {
      await askForCode();
      window.location.hash = `email=${encodeURIComponent(email)}`;
      const { result } = renderHook(() => useAuthentication());
      expect(result.current.otpSessionId).toBe(session);

      // The sign-in page takes the address out of the URL.
      window.location.hash = "";
      const reloaded = renderHook(() => useAuthentication());
      expect(reloaded.result.current.otpSessionId).toBe(session);
    });

    it("starts over once the code has run out", async () => {
      await askForCode();
      vi.useFakeTimers({ now: Date.now() + 11 * 60_000 });
      const { result } = renderHook(() => useAuthentication());

      expect(result.current.otpSessionId).toBe("");
    });

    it("forgets the request once signed in", async () => {
      await askForCode();
      vi.spyOn(pocketbase, "authenticateOTP").mockResolvedValue({
        record: { id: "user123" } as RecordModel,
        token: "mock-token"
      });
      const { result } = renderHook(() => useAuthentication());
      await act(async () => {
        await result.current.handleOtpSubmit("otp-session-9", "123456");
      });

      expect(
        renderHook(() => useAuthentication()).result.current.otpSessionId
      ).toBe("");
    });
  });

  describe("handleResendOtp", () => {
    it("sends another code to the same address", async () => {
      vi.spyOn(pocketbase, "requestOTP")
        .mockResolvedValueOnce("otp-session-1")
        .mockResolvedValueOnce("new-otp-session");

      const { result } = renderHook(() => useAuthentication());

      await act(async () => {
        await result.current.loginWithEmailCode(" Test@Example.COM ");
      });
      act(() => result.current.setOtpCode("123"));
      await act(async () => {
        await result.current.handleResendOtp();
      });

      expect(pocketbase.requestOTP).toHaveBeenLastCalledWith(
        "test@example.com"
      );
      await waitFor(() => {
        expect(result.current.otpSessionId).toBe("new-otp-session");
      });
      expect(mockNotifyInfo).toHaveBeenCalledWith(
        "New code requested. Use the newest email."
      );
      expect(result.current.otpCode).toBe("");
    });

    it("holds the screen until the new code is asked for", async () => {
      let answer: (otpId: string) => void = () => {};
      vi.spyOn(pocketbase, "requestOTP")
        .mockResolvedValueOnce("otp-session-1")
        .mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
      const { result } = renderHook(() => useAuthentication());
      await act(async () => {
        await result.current.loginWithEmailCode("test@example.com");
      });

      act(() => void result.current.handleResendOtp());
      expect(result.current.isLogin).toBe(true);
      await act(async () => answer("otp-session-2"));
      expect(result.current.isLogin).toBe(false);
    });

    it("says nothing was sent when the resend fails", async () => {
      const error = new Error("Too many requests");
      vi.spyOn(pocketbase, "requestOTP")
        .mockResolvedValueOnce("otp-session-1")
        .mockRejectedValueOnce(error);

      const { result } = renderHook(() => useAuthentication());

      await act(async () => {
        await result.current.loginWithEmailCode("test@example.com");
      });
      await act(async () => {
        await result.current.handleResendOtp();
      });

      expect(mockNotifyError).toHaveBeenCalled();
      expect(mockNotifyInfo).not.toHaveBeenCalled();
    });
  });

  describe("handleOAuthSignIn", () => {
    it("should initiate OAuth sign-in", async () => {
      vi.spyOn(pocketbase, "startOAuth2Flow").mockResolvedValue(undefined);

      const { result } = renderHook(() => useAuthentication());

      act(() => {
        result.current.handleOAuthSignIn("google");
      });

      expect(pocketbase.startOAuth2Flow).toHaveBeenCalledWith("google");
    });

    it("frees the buttons when Back restores the page", async () => {
      vi.spyOn(pocketbase, "startOAuth2Flow").mockResolvedValue(undefined);
      const { result } = renderHook(() => useAuthentication());

      await act(async () => {
        result.current.handleOAuthSignIn("apple");
      });
      act(() => {
        window.dispatchEvent(new Event("pageshow"));
      });

      expect(result.current.isOAuthLoading).toBe(false);
    });

    it("stays busy after the redirect, until a time limit", async () => {
      vi.useFakeTimers();
      try {
        vi.spyOn(pocketbase, "startOAuth2Flow").mockResolvedValue(undefined);
        const { result } = renderHook(() => useAuthentication());

        await act(async () => {
          result.current.handleOAuthSignIn("apple");
        });
        expect(result.current.isOAuthLoading).toBe(true);

        act(() => {
          vi.advanceTimersByTime(4_000);
        });

        expect(result.current.isOAuthLoading).toBe(false);
      } finally {
        vi.useRealTimers();
      }
    });

    it("should handle OAuth errors", async () => {
      const error = new Error("OAuth failed");
      vi.spyOn(pocketbase, "startOAuth2Flow").mockRejectedValue(error);

      const { result } = renderHook(() => useAuthentication());

      act(() => {
        result.current.handleOAuthSignIn("google");
      });

      await waitFor(() => {
        expect(result.current.isOAuthLoading).toBe(false);
      });
      expect(mockNotifyError).toHaveBeenCalledWith(error);
    });
  });

  describe("clearOtpState", () => {
    it("should clear all OTP-related state", async () => {
      vi.spyOn(pocketbase, "requestOTP").mockResolvedValue("otp-session-123");
      const { result } = renderHook(() => useAuthentication());

      await act(async () => {
        await result.current.loginWithEmailCode("test@example.com");
      });

      act(() => {
        result.current.setOtpCode("1234");
      });

      expect(result.current.otpSessionId).toBe("otp-session-123");
      expect(result.current.otpCode).toBe("1234");

      // Clear state
      act(() => {
        result.current.clearOtpState();
      });

      expect(result.current.otpSessionId).toBe("");
      expect(result.current.otpCode).toBe("");
    });
  });

  describe("setOtpCode", () => {
    it("should update OTP code", () => {
      const { result } = renderHook(() => useAuthentication());

      act(() => {
        result.current.setOtpCode("5678");
      });

      expect(result.current.otpCode).toBe("5678");
    });
  });
});
