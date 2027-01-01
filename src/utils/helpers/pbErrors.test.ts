import { describe, it, expect } from "vitest";
import type { TFunction } from "i18next";
import { mapPbAuthError } from "./pbErrors";

const t = ((_key: string, fallback: string) =>
  fallback) as unknown as TFunction;

const forbidden = (message: string) => ({
  status: 403,
  response: { message }
});

describe("mapPbAuthError", () => {
  it("tells a disabled account why it cannot sign in", () => {
    expect(
      mapPbAuthError(
        forbidden(
          "The request doesn't satisfy the collection requirements to authenticate."
        ),
        t
      )
    ).toBe(
      "This account has been disabled. Ask an administrator of your congregation to turn it back on."
    );
  });

  it("says a used or expired email link is one, not a validation error", () => {
    expect(
      mapPbAuthError(
        {
          status: 400,
          response: {
            message: "An error occurred while validating the submitted data.",
            data: {
              token: {
                code: "validation_invalid_token",
                message: "Invalid or expired token."
              }
            }
          }
        },
        t
      )
    ).toBe("This link is invalid or has expired. Please request a new one.");
  });

  it("keeps the specific and generic 403 messages", () => {
    expect(
      mapPbAuthError(
        forbidden(
          "The collection is not configured to allow OTP authentication."
        ),
        t
      )
    ).toBe("One-time password sign-in is not available.");
    expect(mapPbAuthError(forbidden("Something else."), t)).toBe(
      "Access denied. You are not allowed to perform this action."
    );
  });

  it.each([
    [
      "a refused code",
      { status: 400, response: { message: "Invalid or expired OTP" } },
      "Invalid or expired code. Please request a new one."
    ],
    [
      "too many tries",
      {
        status: 429,
        response: { message: "Too many tries. Please try again later." }
      },
      "Too many attempts. Please try again later."
    ],
    [
      "an address the server would not take",
      {
        status: 400,
        response: { data: { email: { code: "validation_invalid_format" } } }
      },
      "Please enter a valid email address."
    ],
    [
      "a server error",
      { status: 502 },
      "A server error occurred. Please try again later."
    ],
    ["no answer from the server", { status: 0 }, null]
  ])("explains %s", (_name, error, message) => {
    expect(mapPbAuthError(error, t)).toBe(message);
  });
});
