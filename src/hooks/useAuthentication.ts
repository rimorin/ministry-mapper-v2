import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  authenticateEmailAndPassword,
  authenticateOTP,
  startOAuth2Flow,
  requestOTP
} from "../utils/pocketbase";
import useNotification from "./useNotification";
import { ANALYTICS_EVENTS, trackEvent } from "../utils/analytics";
import { mapPbAuthError } from "../utils/helpers/pbErrors";
import normalizeEmail from "../utils/helpers/normalizeemail";
import { safeStorage } from "../utils/safeStorage";

const OAUTH_RELEASE_MS = 4_000;

type MfaError = { status?: number; response?: { mfaId?: string } };

const PENDING_CODE_KEY = "pendingSignInCode";
// As long as the backend's codes last.
const CODE_LIFE_MS = 10 * 60_000;

type PendingCode = {
  otpId: string;
  email: string;
  // Set when a password came first and the code is the second step.
  mfaId: string;
  sentAt: number;
};

/**
 * The address an invitation's link carries, in the fragment, which no request
 * carries.
 */
export const emailFromLink = () =>
  new URLSearchParams(window.location.hash.slice(1)).get("email");

// Kept on the phone, as it may drop the page while the person is in their mail
// app, and only this request takes the code just sent.
const readPendingCode = (): PendingCode | null => {
  const pending = JSON.parse(
    safeStorage.get(PENDING_CODE_KEY) ?? "null"
  ) as PendingCode | null;
  if (!pending || Date.now() - pending.sentAt > CODE_LIFE_MS) return null;
  const linkEmail = emailFromLink();
  if (linkEmail && normalizeEmail(linkEmail) !== pending.email) {
    // Someone else's invitation: a reload, by then without the link's address,
    // must not bring this request back.
    safeStorage.remove(PENDING_CODE_KEY);
    return null;
  }
  return pending;
};

export default function useAuthentication() {
  const { t } = useTranslation();
  const { notifyError, notifyInfo, runAction } = useNotification();
  const [isLogin, setIsLogin] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [oauthProvider, setOAuthProvider] = useState("");
  const [pendingCode, setPendingCode] = useState(readPendingCode);
  const [otpCode, setOtpCode] = useState("");
  const mfaId = pendingCode?.mfaId ?? "";

  const savePendingCode = (pending: PendingCode | null) => {
    setPendingCode(pending);
    if (pending) safeStorage.set(PENDING_CODE_KEY, JSON.stringify(pending));
    else safeStorage.remove(PENDING_CODE_KEY);
  };

  const notifyAuthError = (err: unknown) =>
    notifyError(mapPbAuthError(err, t) ?? err);

  // runAction reports a failure itself, so this only says whether it sent.
  const handleOtpRequest = async (email: string, mfaId = "") => {
    let sent = false;
    await runAction(
      async () => {
        const otpId = await requestOTP(email);
        savePendingCode({ otpId, email, mfaId, sentAt: Date.now() });
        sent = true;
      },
      { onError: notifyAuthError }
    );
    return sent;
  };

  const loginInWithEmailAndPassword = async (
    email: string,
    password: string
  ) => {
    const processedEmail = normalizeEmail(email);
    try {
      setIsLogin(true);
      await authenticateEmailAndPassword(processedEmail, password);
      trackEvent(ANALYTICS_EVENTS.LOGIN);
    } catch (err: unknown) {
      const mfaId = (err as MfaError)?.response?.mfaId;
      if (!mfaId) {
        // An invited account has no password its owner knows.
        if ((err as MfaError)?.status === 400) {
          notifyError(
            t(
              "auth.wrongPassword",
              "Incorrect email or password. No password? Use “Email me a code instead”."
            )
          );
        } else {
          notifyAuthError(err);
        }
        return;
      }
      await handleOtpRequest(processedEmail, mfaId);
    } finally {
      setIsLogin(false);
    }
  };

  // The code alone signs in: no password was given, so there is no second step.
  const loginWithEmailCode = async (email: string) => {
    setIsLogin(true);
    await handleOtpRequest(normalizeEmail(email));
    setIsLogin(false);
  };

  const handleOtpSubmit = async (otpSessionId: string, otpCode: string) => {
    await runAction(
      async () => {
        await authenticateOTP(otpSessionId, otpCode, mfaId);
        savePendingCode(null);
        trackEvent(ANALYTICS_EVENTS.OTP_VERIFIED);
      },
      {
        setLoading: setIsLogin,
        onError: (err) => {
          // A refused code left in the boxes swallows the next one typed or
          // pasted. With no answer from the server it stays, to send again.
          if ((err as MfaError)?.status) setOtpCode("");
          // A backend not yet updated wants a password as well as the code.
          if (!mfaId && (err as MfaError)?.response?.mfaId) {
            savePendingCode(null);
            notifyError(
              t(
                "auth.codeNeedsPassword",
                "A code can't sign you in on its own yet. Sign in with your password."
              )
            );
            return;
          }
          notifyAuthError(err);
        }
      }
    );
  };

  const handleResendOtp = async () => {
    if (!pendingCode) return;
    setIsLogin(true);
    const sent = await handleOtpRequest(pendingCode.email, mfaId);
    setIsLogin(false);
    if (!sent) return;
    setOtpCode("");
    notifyInfo(t("auth.codeSent", "New code sent. Use the newest email."));
  };

  const handleOAuthSignIn = (provider: string) => {
    setOAuthProvider(provider);
    setIsOAuthLoading(true);
    runAction(() => startOAuth2Flow(provider), {
      onError: (err) => {
        setIsOAuthLoading(false);
        notifyError(err);
      }
    });
  };

  // Covers the wait for the provider's page. Closing Apple's sheet returns
  // here without a reload or any event, and Back restores the page as it was.
  useEffect(() => {
    if (!isOAuthLoading) return;
    const release = () => setIsOAuthLoading(false);
    const timer = setTimeout(release, OAUTH_RELEASE_MS);
    window.addEventListener("pageshow", release);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", release);
    };
  }, [isOAuthLoading]);

  const clearOtpState = () => {
    savePendingCode(null);
    setOtpCode("");
  };

  return {
    isLogin,
    isOAuthLoading,
    oauthProvider,
    otpSessionId: pendingCode?.otpId ?? "",
    otpEmail: pendingCode?.email ?? "",
    otpCode,
    setOtpCode,
    loginInWithEmailAndPassword,
    loginWithEmailCode,
    handleOtpSubmit,
    handleResendOtp,
    handleOAuthSignIn,
    clearOtpState
  };
}
