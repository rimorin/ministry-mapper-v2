import { lazy, useEffect, useRef } from "react";
import { useReleaseNotesContext } from "../middlewares/releasenotescontext";
import { useModalManagement } from "../../hooks/useModalManagement";

const ReleaseNotesModal = lazy(() => import("../modal/releasenotes"));

const MAX_POPUP_RELEASES = 3;

export function ReleaseNotifier() {
  const { hasNewReleases, newReleases, isLoading, markAsSeen } =
    useReleaseNotesContext();
  const { showModal } = useModalManagement();
  const hasOpened = useRef(false);

  useEffect(() => {
    if (!isLoading && hasNewReleases && !hasOpened.current) {
      hasOpened.current = true;
      showModal(ReleaseNotesModal, {
        releases: newReleases.slice(0, MAX_POPUP_RELEASES),
        onSeen: markAsSeen
      });
    }
  }, [isLoading, hasNewReleases, newReleases, markAsSeen, showModal]);

  return null;
}
