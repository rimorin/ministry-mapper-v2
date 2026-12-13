import { lazy, useSyncExternalStore } from "react";
import {
  canOfferInstall,
  isAppleMobile,
  isInstalled,
  isSafari,
  isTouchScreen,
  offerInstall,
  subscribeInstall
} from "../utils/install";
import { useModalManagement } from "./useModalManagement";

const InstallGuide = lazy(() => import("../components/modal/install-guide"));

// How this phone can add the app to its Home Screen: the browser's own offer,
// the picture guide to Safari's steps, or not at all.
const useInstall = () => {
  const { showModal } = useModalManagement();
  const canOffer = useSyncExternalStore(
    subscribeInstall,
    canOfferInstall,
    () => false
  );

  const way =
    isInstalled() || !isTouchScreen()
      ? null
      : canOffer
        ? "offer"
        : isAppleMobile() && isSafari()
          ? "steps"
          : null;

  // Resolves true once the browser has installed the app.
  const install = async () => {
    if (way === "offer") return offerInstall();
    showModal(InstallGuide, {});
    return false;
  };

  return { way, install };
};

export default useInstall;
