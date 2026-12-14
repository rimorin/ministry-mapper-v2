import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { LockKeyhole, MapPinOff, TimerOff } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { authCardClass } from "../form/authcard";
import AuthLayout from "../navigation/authlayout";
import type { LinkEnd } from "../../hooks/useMapLink";
import { getUser } from "../../utils/pocketbase";
import { backToMyMaps } from "../../utils/backToMyMaps";
import { isAppleMobile, isInstalled } from "../../utils/install";

interface InvalidPageProps {
  reason: LinkEnd;
}

const InvalidPage = ({ reason }: InvalidPageProps) => {
  const { t } = useTranslation();
  const signedIn = Boolean(getUser("id"));

  const {
    title,
    body,
    icon: Icon
  } = {
    expired: {
      icon: TimerOff,
      title: t("mapEnded.expiredTitle", "Time's up for this map"),
      body: t(
        "mapEnded.expiredBody",
        "The time given for this map has run out."
      )
    },
    "taken-back": {
      icon: MapPinOff,
      title: t("mapEnded.takenBackTitle", "This map was taken back"),
      body: t("mapEnded.takenBackBody", "Your conductor ended this assignment.")
    },
    "accounts-only": signedIn
      ? {
          icon: LockKeyhole,
          title: t(
            "mapEnded.otherAccountTitle",
            "This map is for another account"
          ),
          body: t(
            "mapEnded.otherAccountBody",
            "It was given to a different account from the one signed in here."
          )
        }
      : {
          icon: LockKeyhole,
          title: t("mapEnded.signInTitle", "Sign in to open this map"),
          body: t(
            "mapEnded.signInBody",
            "It was given to your account. Sign in, then open it from My Maps."
          )
        },
    unknown: {
      icon: MapPinOff,
      title: t("mapEnded.unknownTitle", "This map is no longer available"),
      body: t(
        "mapEnded.unknownBody",
        "Its time ran out, or your conductor ended it."
      )
    }
  }[reason];

  return (
    <AuthLayout>
      <Card className={authCardClass}>
        <CardContent className="flex flex-col items-center gap-5 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <Icon className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{body}</p>
          </div>
          {signedIn ? (
            <Link
              href="/"
              replace
              onClick={backToMyMaps}
              className={cn(buttonVariants({ size: "lg" }), "w-full")}
            >
              {t("mapEnded.backToMyMaps", "Back to My Maps")}
            </Link>
          ) : reason === "accounts-only" ? (
            <>
              <Link
                href="/"
                replace
                className={cn(buttonVariants({ size: "lg" }), "w-full")}
              >
                {t("mapEnded.signIn", "Sign in")}
              </Link>
              {/* Safari keeps its own sign-in, apart from the Home Screen app. */}
              {isAppleMobile() && !isInstalled() && (
                <p className="text-sm text-muted-foreground">
                  {t(
                    "mapEnded.homeScreenHint",
                    "Added Ministry Mapper to your Home Screen? Open it from there instead."
                  )}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm">
              {t(
                "mapEnded.askForLink",
                "Ask your conductor if you need a new link. You can close this tab."
              )}
            </p>
          )}
        </CardContent>
      </Card>
    </AuthLayout>
  );
};

export default InvalidPage;
