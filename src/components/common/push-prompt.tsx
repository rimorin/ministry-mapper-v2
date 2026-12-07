import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle
} from "@/components/ui/item";
import { listItemPresence } from "@/lib/motion";
import { cn } from "@/lib/utils";
import useLocalStorage from "../../hooks/useLocalStorage";
import usePushNotifications from "../../hooks/usePushNotifications";

const PushPrompt = () => {
  const { t } = useTranslation();
  const { state, isBusy, turnOn } = usePushNotifications();
  const [dismissed, setDismissed] = useLocalStorage(
    "mm-push-prompt-dismissed",
    false
  );

  // Someone who turns push off in Profile has decided; the card stays away.
  const [wasOn, setWasOn] = useState(false);
  if (state === "on" && !wasOn) setWasOn(true);
  const blocked = state === "blocked";
  const shown = !dismissed && !wasOn && (state === "off" || blocked);

  return (
    <AnimatePresence>
      {shown && (
        <m.div
          key="push"
          variants={listItemPresence}
          custom={1}
          initial="hidden"
          animate="show"
          exit="exit"
        >
          <Item variant="outline" className="items-start rounded-xl bg-card">
            <ItemMedia
              variant="icon"
              className={cn(
                "size-10 rounded-lg",
                blocked
                  ? "bg-muted text-muted-foreground"
                  : "bg-primary/10 text-primary"
              )}
            >
              {blocked ? (
                <BellOff aria-hidden="true" />
              ) : (
                <Bell aria-hidden="true" />
              )}
            </ItemMedia>
            <ItemContent className="min-w-0 gap-1">
              <ItemTitle className="text-base font-semibold">
                {t("push.promptTitle", "Get notified when you're given a map")}
              </ItemTitle>
              <ItemDescription className="line-clamp-none text-sm">
                {blocked
                  ? t(
                      "push.blocked",
                      "Notifications are blocked for this app. Allow them in your device's settings, then come back."
                    )
                  : t(
                      "push.promptBody",
                      "You'll hear about new maps even when the app is closed."
                    )}
              </ItemDescription>
              <ItemActions className="mt-2">
                {!blocked && (
                  <Button size="sm" disabled={isBusy} onClick={turnOn}>
                    {t("push.turnOn", "Turn on")}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDismissed(true)}
                >
                  {t("push.notNow", "Not now")}
                </Button>
              </ItemActions>
            </ItemContent>
          </Item>
        </m.div>
      )}
    </AnimatePresence>
  );
};

export default PushPrompt;
