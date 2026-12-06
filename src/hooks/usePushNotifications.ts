import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import useNotification from "./useNotification";
import { ANALYTICS_EVENTS, trackEvent } from "../utils/analytics";
import {
  readPushState,
  resyncPush,
  turnOffPush,
  turnOnPush,
  type PushState
} from "../utils/push";

export default function usePushNotifications() {
  const { t } = useTranslation();
  const { notifySuccess, runAction } = useNotification();
  const [state, setState] = useState<PushState | "checking">("checking");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let current = true;
    void readPushState()
      .catch(() => "unavailable" as const)
      .then((pushState) => {
        if (!current) return;
        setState(pushState);
        if (pushState === "on") void resyncPush().catch(() => {});
      });
    return () => {
      current = false;
    };
  }, []);

  const turnOn = () =>
    runAction(
      async () => {
        const next = await turnOnPush();
        setState(next);
        if (next === "on") {
          trackEvent(ANALYTICS_EVENTS.PUSH_TURNED_ON);
          notifySuccess(
            t("push.turnedOn", "Notifications are on for this device.")
          );
        }
      },
      { setLoading: setIsBusy }
    );

  const turnOff = () =>
    runAction(
      async () => {
        await turnOffPush();
        setState("off");
        trackEvent(ANALYTICS_EVENTS.PUSH_TURNED_OFF);
      },
      { setLoading: setIsBusy }
    );

  return { state, isBusy, turnOn, turnOff };
}
