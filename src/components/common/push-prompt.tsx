import { useTranslation } from "react-i18next";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle
} from "@/components/ui/item";
import useLocalStorage from "../../hooks/useLocalStorage";
import usePushNotifications from "../../hooks/usePushNotifications";
import { isInstalled, isTouchScreen } from "../../utils/install";

const PushPrompt = () => {
  const { t } = useTranslation();
  const { state, isBusy, turnOn } = usePushNotifications();
  const [dismissed, setDismissed] = useLocalStorage(
    "mm-push-prompt-dismissed",
    false
  );

  // A phone gets the Home Screen card first; this one follows in the app.
  if (dismissed || state !== "off" || (isTouchScreen() && !isInstalled())) {
    return null;
  }

  return (
    <Item variant="outline" className="items-start rounded-xl bg-card">
      <ItemMedia
        variant="icon"
        className="size-10 rounded-lg bg-primary/10 text-primary"
      >
        <Bell aria-hidden="true" />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-1">
        <ItemTitle className="text-base font-semibold">
          {t("push.promptTitle", "Get notified when you're given a map")}
        </ItemTitle>
        <ItemDescription className="line-clamp-none text-sm">
          {t(
            "push.promptBody",
            "You'll hear about new maps even when the app is closed."
          )}
        </ItemDescription>
        <ItemActions className="mt-2">
          <Button size="sm" disabled={isBusy} onClick={turnOn}>
            {t("push.turnOn", "Turn on")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setDismissed(true)}>
            {t("push.notNow", "Not now")}
          </Button>
        </ItemActions>
      </ItemContent>
    </Item>
  );
};

export default PushPrompt;
