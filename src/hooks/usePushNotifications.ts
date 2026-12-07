import { useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import useNotification from "./useNotification";
import { ANALYTICS_EVENTS, trackEvent } from "../utils/analytics";
import {
  getPushState,
  refreshPushState,
  subscribePush,
  turnOffPush,
  turnOnPush
} from "../utils/push";

export default function usePushNotifications() {
  const { t } = useTranslation();
  const { notifySuccess, runAction } = useNotification();
  const state = useSyncExternalStore(subscribePush, getPushState);
  const [isBusy, setIsBusy] = useState(false);

  const turnOn = () =>
    runAction(
      async () => {
        if ((await turnOnPush()) !== "on") return;
        trackEvent(ANALYTICS_EVENTS.PUSH_TURNED_ON);
        notifySuccess(
          t("push.turnedOn", "Notifications are on for this device.")
        );
      },
      { setLoading: setIsBusy }
    );

  const turnOff = () =>
    runAction(
      async () => {
        await turnOffPush();
        await refreshPushState();
        trackEvent(ANALYTICS_EVENTS.PUSH_TURNED_OFF);
      },
      { setLoading: setIsBusy }
    );

  return { state, isBusy, turnOn, turnOff };
}
