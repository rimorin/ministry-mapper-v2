import { useEffect, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator
} from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from "@/components/ui/input-otp";
import { ClipboardPaste, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";

import AuthContainer from "../components/form/authcontainer";
import OAuthButtons from "../components/form/oauth-buttons";
import useAuthentication, { emailFromLink } from "../hooks/useAuthentication";
import useNotification from "../hooks/useNotification";

const { VITE_PRIVACY_URL, VITE_TERMS_URL } = import.meta.env;

const OTP_LENGTH = 6;
// A backend not yet updated still sends 4 digits, which the button accepts.
const OTP_MIN_LENGTH = 4;

// Kept for the tab, as the address leaves the URL and a reload would otherwise
// drop the help meant for someone invited.
const invitedEmail = () => {
  const fromLink = emailFromLink();
  if (fromLink) sessionStorage.setItem("invitedEmail", fromLink);
  return fromLink ?? sessionStorage.getItem("invitedEmail") ?? "";
};

const LoginComponent = () => {
  const { t } = useTranslation();
  const { notifyInfo } = useNotification();
  const [invited] = useState(invitedEmail);
  const [validated, setValidated] = useState(false);

  const {
    isLogin,
    isOAuthLoading,
    oauthProvider,
    otpSessionId,
    otpEmail,
    otpCode,
    setOtpCode,
    loginWithEmailCode,
    handleOtpSubmit: submitOtp,
    handleResendOtp,
    handleOAuthSignIn,
    clearOtpState
  } = useAuthentication();
  const [loginEmail, setLoginEmail] = useState(otpEmail || invited);

  useEffect(() => {
    if (!invited) return;
    history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search
    );
  }, [invited]);

  // The boxes sign in by themselves once the last digit lands, so only a
  // clipboard with one clear code is used: a phone number must not be sent.
  const handlePasteCode = async () => {
    const text = await navigator.clipboard.readText().catch(() => "");
    const codes = text.match(/\b\d{6}\b/g);
    if (codes?.length === 1) {
      setOtpCode(codes[0]);
    } else {
      notifyInfo(
        t("auth.noCodeToPaste", "Copy the 6-digit code from the email first.")
      );
    }
  };

  const handleOtpFormSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    await submitOtp(otpSessionId, otpCode);
  };

  const handleLoginSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    event.preventDefault();
    setValidated(false);
    requestAnimationFrame(() => setValidated(true));
    if (!form.checkValidity()) return;
    await loginWithEmailCode(loginEmail);
  };

  const handleBackToSignIn = () => {
    clearOtpState();
    setValidated(false);
  };

  const isDisabled = isLogin || isOAuthLoading;

  return (
    <>
      {!otpSessionId ? (
        <AuthContainer
          title={t("auth.signIn", "Sign in")}
          subtitle={t("auth.signInWelcome", "Welcome! Choose how to sign in.")}
        >
          <FieldGroup className="gap-5">
            <Field>
              <OAuthButtons
                disabled={isDisabled}
                pendingProvider={isOAuthLoading ? oauthProvider : ""}
                onSignIn={handleOAuthSignIn}
              />
            </Field>

            <FieldSeparator className="sm:*:data-[slot=field-separator-content]:bg-card">
              {t("auth.orUseEmail", "Or use your email")}
            </FieldSeparator>

            {/* Only the email part: around the Google and Apple buttons too,
                Safari on iPhone leaves the field behind the keyboard. */}
            <form
              noValidate
              data-validated={validated}
              onSubmit={handleLoginSubmit}
              className="flex flex-col gap-5"
            >
              <Field>
                <FieldLabel htmlFor="login-email">
                  {t("auth.emailAddress", "Email address")}
                </FieldLabel>
                <Input
                  id="login-email"
                  type="email"
                  placeholder={t("auth.enterEmail", "Enter email")}
                  value={loginEmail}
                  required
                  aria-required="true"
                  autoComplete="email"
                  disabled={isDisabled}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
                {invited && (
                  <FieldDescription>
                    {t(
                      "auth.invitedHint",
                      "You were invited with this address. Use it above, or get a code by email."
                    )}
                  </FieldDescription>
                )}
              </Field>

              <Field>
                <Button type="submit" disabled={isDisabled}>
                  {isLogin ? (
                    <Spinner data-icon="inline-start" aria-hidden="true" />
                  ) : (
                    <Mail aria-hidden="true" />
                  )}
                  {t("auth.emailCode", "Email me a code")}
                </Button>
                {!invited && (
                  <FieldDescription className="text-center">
                    {t(
                      "auth.newHere",
                      "New here? Ask your congregation's administrator to invite you."
                    )}
                  </FieldDescription>
                )}
              </Field>
            </form>

            <FieldDescription className="text-center text-xs">
              {t("auth.termsSignIn", "By signing in, you agree to our")}{" "}
              <a
                href={VITE_PRIVACY_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("auth.privacyPolicy", "privacy policy")}
              </a>{" "}
              {t("auth.andOur", "and our")}{" "}
              <a
                href={VITE_TERMS_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("auth.termsOfService", "terms of service")}
              </a>
              .
            </FieldDescription>
          </FieldGroup>
        </AuthContainer>
      ) : (
        <AuthContainer
          title={t("auth.otpVerification", "Check your email")}
          subtitle={t("auth.otpSent", "We sent a code to {{email}}.", {
            email: otpEmail
          })}
          icon={<Mail className="size-6" aria-hidden="true" />}
        >
          <form noValidate onSubmit={handleOtpFormSubmit}>
            <FieldGroup className="gap-5">
              <Field>
                <FieldLabel htmlFor="otp-code" className="sr-only">
                  {t("auth.oneTimePassword", "One-time code")}
                </FieldLabel>
                <InputOTP
                  id="otp-code"
                  maxLength={OTP_LENGTH}
                  value={otpCode}
                  onChange={(value) => setOtpCode(value)}
                  onComplete={(code) => submitOtp(otpSessionId, code)}
                  disabled={isLogin}
                  autoFocus
                  containerClassName="justify-center"
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </Field>

              <Field>
                <Button
                  type="submit"
                  disabled={isLogin || otpCode.length < OTP_MIN_LENGTH}
                >
                  {isLogin && (
                    <Spinner data-icon="inline-start" aria-hidden="true" />
                  )}
                  {t("auth.verify", "Verify")}
                </Button>
                {!!navigator.clipboard?.readText && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLogin}
                    onClick={handlePasteCode}
                  >
                    <ClipboardPaste aria-hidden="true" />
                    {t("auth.pasteCode", "Paste code")}
                  </Button>
                )}
                <FieldDescription className="text-center">
                  {invited
                    ? t(
                        "auth.noCodeInvited",
                        "Didn't get it? Check your spam folder or ask your administrator."
                      )
                    : t(
                        "auth.noCode",
                        "Didn't get it? Check your spam folder."
                      )}
                </FieldDescription>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto self-center p-0 underline"
                  disabled={isLogin}
                  onClick={handleResendOtp}
                >
                  {t("auth.resendOTP", "Send a new code")}
                </Button>
              </Field>

              <Button
                variant="link"
                className="h-auto self-center p-0 text-muted-foreground hover:text-foreground"
                disabled={isLogin}
                onClick={handleBackToSignIn}
              >
                {t("auth.backToSignIn", "Back to sign in")}
              </Button>
            </FieldGroup>
          </form>
        </AuthContainer>
      )}
    </>
  );
};

export default LoginComponent;
