import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bell, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle
} from "@/components/ui/item";
import usePushNotifications from "../../hooks/usePushNotifications";

const DISMISSED_KEY = "mm-push-prompt-dismissed";

const wasDismissed = () => {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
};

const PushPrompt = () => {
  const { t } = useTranslation();
  const { state, isBusy, turnOn } = usePushNotifications();
  const [dismissed, setDismissed] = useState(wasDismissed);

  if (dismissed || (state !== "off" && state !== "install")) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Storage blocked: offered again next time.
    }
  };

  const isInstall = state === "install";

  return (
    <Item variant="outline" className="items-start rounded-xl bg-card">
      <ItemMedia
        variant="icon"
        className="size-10 rounded-lg bg-primary/10 text-primary"
      >
        {isInstall ? <Share aria-hidden="true" /> : <Bell aria-hidden="true" />}
      </ItemMedia>
      <ItemContent className="min-w-0 gap-1">
        <ItemTitle className="text-base font-semibold">
          {isInstall
            ? t("push.installTitle", "Get notified on your iPhone")
            : t("push.promptTitle", "Get notified when you're given a map")}
        </ItemTitle>
        <ItemDescription className="line-clamp-none text-sm">
          {isInstall
            ? t(
                "push.installBody",
                "Add Ministry Mapper to your Home Screen first: tap Share, then Add to Home Screen. Open it from there to turn on notifications."
              )
            : t(
                "push.promptBody",
                "You'll hear about new maps even when the app is closed."
              )}
        </ItemDescription>
        <ItemActions className="mt-2">
          {!isInstall && (
            <Button size="sm" disabled={isBusy} onClick={turnOn}>
              {t("push.turnOn", "Turn on")}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={dismiss}>
            {t("push.notNow", "Not now")}
          </Button>
        </ItemActions>
      </ItemContent>
    </Item>
  );
};

export default PushPrompt;
