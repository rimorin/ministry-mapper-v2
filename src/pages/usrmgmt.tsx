import { useEffect, useState } from "react";
import { useSearch, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Loader from "../components/statics/loader";
import AuthLayout from "../components/navigation/authlayout";
import { authCardClass } from "../components/form/authcard";
import { formatErrorMessage } from "../hooks/useNotification";
import { mapPbAuthError } from "../utils/helpers/pbErrors";
import { cleanupSession, confirmVerification } from "../utils/pocketbase";

const MODE_VERIFY_EMAIL = "verifyEmail";

const UserManagementComponent = () => {
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const searchParams = new URLSearchParams(useSearch());
  const isVerifying = searchParams.get("mode") === MODE_VERIFY_EMAIL;
  const oobCode = searchParams.get("oobCode") || "";
  const [isVerified, setIsVerified] = useState(false);
  const [failure, setFailure] = useState(
    isVerifying
      ? ""
      : t(
          "errors.invalidRequestMessage",
          "This link is invalid or has expired."
        )
  );

  useEffect(() => {
    if (!isVerifying) return;
    confirmVerification(oobCode).then(
      () => {
        // The backend ends the account's sessions when its address is verified.
        cleanupSession();
        setIsVerified(true);
      },
      (error: unknown) =>
        setFailure(mapPbAuthError(error, t) ?? formatErrorMessage(error))
    );
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- intentionally run on mount only
  }, []);

  if (!isVerified && !failure) return <Loader />;

  return (
    <AuthLayout>
      <Card className={authCardClass}>
        <CardContent className="flex flex-col items-center gap-4 pt-8 pb-6 text-center">
          {isVerified ? (
            <CheckCircle2 className="size-16 text-success" aria-hidden="true" />
          ) : (
            <XCircle className="size-16 text-destructive" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {isVerified
                ? t("auth.emailVerified", "Your email is verified")
                : t("auth.linkFailed", "This link didn't work")}
            </h1>
            {failure && (
              <p className="text-sm text-muted-foreground">{failure}</p>
            )}
          </div>
          <Button className="w-full" onClick={() => navigate("/")}>
            {t("auth.backToLogin", "Back to sign in")}
          </Button>
        </CardContent>
      </Card>
    </AuthLayout>
  );
};

export default UserManagementComponent;
