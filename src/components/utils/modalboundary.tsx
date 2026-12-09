/* eslint-disable @typescript-eslint/no-explicit-any */
import { Suspense, type ComponentType, type FC } from "react";
import { useModal } from "@ebay/nice-modal-react";
import { ErrorBoundary } from "react-error-boundary";
import i18n from "i18next";
import { toast } from "@/components/ui/toast-manager";
import Loader from "../statics/loader";

// NiceModal keys a modal by its component, so each modal keeps one wrapper:
// a second show then updates the open one instead of stacking a copy.
const guarded = new WeakMap<ComponentType<any>, FC<any>>();

// NiceModal renders modals beside the app, outside every page's error
// boundary, so a modal that fails to render or to load its code would
// otherwise blank the whole app. Instead it closes and the page stays.
const guardModal = (Modal: ComponentType<any>) => {
  const cached = guarded.get(Modal);
  if (cached) return cached;
  const GuardedModal = (props: { id: string }) => {
    const modal = useModal(props.id);
    return (
      <ErrorBoundary
        fallback={null}
        onError={() => {
          // Settled as a cancel, so the code that opened it carries on.
          modal.resolve();
          modal.remove();
          toast.add({
            type: "error",
            title: i18n.t("error.boundary.title", "Something went wrong"),
            description: i18n.t(
              "error.boundary.description",
              "We encountered an error while loading this section. Please try again."
            )
          });
        }}
      >
        <Suspense fallback={<Loader />}>
          <Modal {...props} />
        </Suspense>
      </ErrorBoundary>
    );
  };
  guarded.set(Modal, GuardedModal);
  return GuardedModal;
};

export default guardModal;
