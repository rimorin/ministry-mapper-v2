import { lazy, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemDescription,
  ItemFooter,
  ItemTitle
} from "@/components/ui/item";
import { listItemPresence } from "@/lib/motion";
import { BRAND_URL } from "../../utils/constants";
import {
  canOfferInstall,
  isAppleMobile,
  isInstalled,
  isTouchScreen,
  offerInstall,
  subscribeInstall
} from "../../utils/install";
import { needsHomeScreenForPush } from "../../utils/push";
import { useModalManagement } from "../../hooks/useModalManagement";

const InstallGuide = lazy(() => import("../modal/install-guide"));

const DISMISSED_KEY = "mm-install-dismissed";

const wasDismissed = () => {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
};

// Shown once on a phone that has not added the app yet: without the link a
// conductor used to send, the Home Screen is how the maps are found again.
const InstallCard = () => {
  const { t } = useTranslation();
  const { showModal } = useModalManagement();
  const canOffer = useSyncExternalStore(
    subscribeInstall,
    canOfferInstall,
    () => false
  );
  const [dismissed, setDismissed] = useState(wasDismissed);

  const way =
    dismissed || isInstalled() || !isTouchScreen()
      ? null
      : canOffer
        ? "offer"
        : isAppleMobile()
          ? "steps"
          : null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Storage is blocked: the card comes back next time.
    }
  };

  const install = async () => {
    if (await offerInstall()) dismiss();
  };

  // Leaves the way the map cards do, rather than vanishing under the thumb.
  return (
    <AnimatePresence>
      {way && (
        <m.div
          key="install"
          variants={listItemPresence}
          custom={0}
          initial="hidden"
          animate="show"
          exit="exit"
        >
          <Item
            variant="outline"
            className="flex-col items-stretch gap-0 overflow-hidden rounded-xl bg-card p-0"
          >
            <div className="flex items-start gap-3 p-4">
              <img
                src={`${BRAND_URL}/apple-touch-icon-180x180.png`}
                alt=""
                className="size-10 shrink-0 rounded-[10px] shadow-sm ring-1 ring-foreground/5"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <ItemTitle className="text-base leading-snug font-semibold">
                  {t("install.title", "Keep your maps one tap away")}
                </ItemTitle>
                <ItemDescription className="text-sm text-balance">
                  {needsHomeScreenForPush()
                    ? t(
                        "install.bodyPush",
                        "Add it to your Home Screen to get notified when you're given a map."
                      )
                    : t(
                        "install.body",
                        "Add Ministry Mapper to your Home Screen."
                      )}
                </ItemDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="-me-1.5 -mt-1 shrink-0 text-muted-foreground"
                aria-label={t("install.notNow", "Not now")}
                onClick={dismiss}
              >
                <X />
              </Button>
            </div>
            <ItemFooter className="flex-col items-stretch gap-0 border-t bg-muted/30 px-4 py-3">
              {way === "offer" ? (
                <Button type="button" className="w-full" onClick={install}>
                  {t("install.add", "Add to Home Screen")}
                </Button>
              ) : (
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => showModal(InstallGuide, {})}
                >
                  {t("install.showMe", "Show me how")}
                </Button>
              )}
            </ItemFooter>
          </Item>
        </m.div>
      )}
    </AnimatePresence>
  );
};

export default InstallCard;
