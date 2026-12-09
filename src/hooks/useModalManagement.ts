/* eslint-disable @typescript-eslint/no-explicit-any */
import ModalManager from "@ebay/nice-modal-react";
import guardModal from "../components/utils/modalboundary";

// Module-level so it keeps one identity: the React Compiler skips this hook
// (it calls no other hook), so a function made inside it would be new on
// every render.
const showModal = (ModalComponent: React.ComponentType<any>, props: any) =>
  ModalManager.show(guardModal(ModalComponent), props);

export function useModalManagement() {
  return { showModal };
}
