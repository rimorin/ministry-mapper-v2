import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import usePushNotifications from "../../hooks/usePushNotifications";
import useInstall from "../../hooks/useInstall";

const PushSetting = () => {
  const { t } = useTranslation();
  const { state, isBusy, turnOn, turnOff } = usePushNotifications();
  const { way: installWay, install } = useInstall();

  if (state === "checking" || state === "unavailable") return null;

  const label = t(
    "push.setting",
    "Notify me on this device when I'm given a map"
  );

  if (state === "install" || state === "blocked") {
    return (
      <div className="space-y-1">
        <p className="text-sm">{label}</p>
        <p className="text-sm text-muted-foreground">
          {state === "install"
            ? t(
                "push.installBody",
                "Add Ministry Mapper to your Home Screen first: tap Share, then Add to Home Screen. Open it from there to turn on notifications."
              )
            : t(
                "push.blocked",
                "Notifications are blocked for this app. Allow them in your device's settings, then come back."
              )}
        </p>
        {state === "install" && installWay && (
          <Button type="button" variant="outline" size="sm" onClick={install}>
            {t("install.showMe", "Show me how")}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor="push-setting" className="font-normal">
        {label}
      </Label>
      <Switch
        id="push-setting"
        checked={state === "on"}
        disabled={isBusy}
        onCheckedChange={(checked) => (checked ? turnOn() : turnOff())}
      />
    </div>
  );
};

export default PushSetting;
