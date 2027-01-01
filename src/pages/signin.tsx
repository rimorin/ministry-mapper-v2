import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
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
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from "@/components/ui/input-group";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from "@/components/ui/input-otp";
import { ClipboardPaste, Eye, EyeOff, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";

import AuthContainer from "../components/form/authcontainer";
import OAuthButtons from "../components/form/oauth-buttons";
import useAuthentication, { emailFromLink } from "../hooks/useAuthentication";
import useNotification from "../hooks/useNotification";

const OTP_LENGTH = 6;
// A backend not yet updated still sends 4 digits, which the button accepts.
const OTP_MIN_LENGTH = 4;

// Kept for the tab, as a reload would otherwise bring back the password box
// for someone who has no password.
const invitedEmail = () => {
  const fromLink = emailFromLink();
  if (fromLink) sessionStorage.setItem("invitedEmail", fromLink);
  return fromLink ?? sessionStorage.getItem("invitedEmail") ?? "";
};

const LoginComponent = () => {
  const { t } = useTranslation();
  const { notifyInfo } = useNotification();
  const [invited] = useState(invitedEmail);
  const emailRef = useRef<HTMLInputElement>(null);
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Someone invited has no password, so the box stays away until asked for.
  const [withPassword, setWithPassword] = useState(!invited);
  const [validated, setValidated] = useState(false);

  const {
    isLogin,
    isOAuthLoading,
    oauthProvider,
    otpSessionId,
    otpEmail,
    mfaId,
    otpCode,
    setOtpCode,
    loginInWithEmailAndPassword,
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

  const handleEmailCode = async () => {
    if (!emailRef.current?.reportValidity()) return;
    await loginWithEmailCode(loginEmail);
  };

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
    if (!withPassword) return loginWithEmailCode(loginEmail);
    await loginInWithEmailAndPassword(loginEmail, loginPassword);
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
          validated={validated}
          onSubmit={handleLoginSubmit}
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

            <Field>
              <FieldLabel htmlFor="login-email">
                {t("auth.emailAddress", "Email address")}
              </FieldLabel>
              <Input
                ref={emailRef}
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

            {withPassword && (
              <Field>
                <div className="flex items-center">
                  <FieldLabel htmlFor="login-password">
                    {t("auth.password", "Password")}
                  </FieldLabel>
                  <Link
                    href="/forgot"
                    className="ml-auto text-sm underline underline-offset-4"
                  >
                    {t("auth.forgotPassword", "Forgot password?")}
                  </Link>
                </div>
                <InputGroup>
                  <InputGroupInput
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t("auth.password", "Password")}
                    value={loginPassword}
                    required
                    aria-required="true"
                    autoComplete="current-password"
                    disabled={isDisabled}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword
                          ? t("auth.hidePassword", "Hide password")
                          : t("auth.showPassword", "Show password")
                      }
                      disabled={isDisabled}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
              </Field>
            )}

            <Field>
              <Button type="submit" disabled={isDisabled}>
                {isLogin && (
                  <Spinner data-icon="inline-start" aria-hidden="true" />
                )}
                {withPassword ? (
                  t("auth.signIn", "Sign in")
                ) : (
                  <>
                    {!isLogin && <Mail aria-hidden="true" />}
                    {t("auth.emailCode", "Email me a code")}
                  </>
                )}
              </Button>
              {withPassword ? (
                <Button
                  key="code"
                  type="button"
                  variant="outline"
                  disabled={isDisabled}
                  onClick={handleEmailCode}
                >
                  <Mail aria-hidden="true" />
                  {t("auth.emailMeCode", "Email me a code instead")}
                </Button>
              ) : (
                <Button
                  key="password"
                  type="button"
                  variant="link"
                  className="h-auto self-center p-0 text-muted-foreground hover:text-foreground"
                  disabled={isDisabled}
                  onClick={() => setWithPassword(true)}
                >
                  {t("auth.usePassword", "Use a password instead")}
                </Button>
              )}
              {!invited && (
                <FieldDescription className="text-center">
                  {t("auth.noAccountQuestion", "Don't have an account?")}{" "}
                  <Link href="/signup">{t("auth.signUp", "Sign up")}</Link>
                </FieldDescription>
              )}
            </Field>
          </FieldGroup>
        </AuthContainer>
      ) : (
        <AuthContainer
          title={t("auth.otpVerification", "Check your email")}
          subtitle={t("auth.otpSent", "We sent a code to {{email}}.", {
            email: otpEmail
          })}
          icon={<Mail className="size-6" aria-hidden="true" />}
          onSubmit={handleOtpFormSubmit}
        >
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
                {t("auth.noCode", "Didn't get it?")}{" "}
                <Button
                  variant="link"
                  className="h-auto p-0 underline"
                  disabled={isLogin}
                  onClick={handleResendOtp}
                >
                  {t("auth.resendOTP", "Send a new code")}
                </Button>
              </FieldDescription>
              {/* With a password given first, the account is known to exist. */}
              {!mfaId && (
                <FieldDescription className="text-center">
                  {t(
                    "auth.codeHelp",
                    "Use the newest email. If nothing arrives, ask your administrator to invite you again."
                  )}
                </FieldDescription>
              )}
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
        </AuthContainer>
      )}
    </>
  );
};

export default LoginComponent;
