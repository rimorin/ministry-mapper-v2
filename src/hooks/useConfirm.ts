import { lazy } from "react";
import { useModalManagement } from "./useModalManagement";
import { ConfirmDialogProps } from "../utils/interface";

const ConfirmDialog = lazy(() => import("../components/modal/confirmdialog"));

// One confirm at a time. NiceModal hands a second show of the open dialog the
// same promise, so a double tap would otherwise run the action twice.
let isOpen = false;

function useConfirm() {
  const { showModal } = useModalManagement();

  const confirm = async ({
    title,
    message,
    confirmText,
    cancelText,
    variant = "danger",
    focusConfirm = false
  }: ConfirmDialogProps): Promise<boolean> => {
    if (isOpen) return false;
    isOpen = true;
    try {
      const result = await showModal(ConfirmDialog, {
        title,
        message,
        confirmText,
        cancelText,
        variant,
        focusConfirm
      });
      return result === true;
    } catch {
      return false;
    } finally {
      isOpen = false;
    }
  };

  return { confirm };
}

export default useConfirm;
