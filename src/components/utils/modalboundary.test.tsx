import { describe, it, expect, vi, beforeEach } from "vitest";
import { lazy } from "react";
import NiceModal, { useModal } from "@ebay/nice-modal-react";
import { act, render, screen, waitFor } from "@/utils/test";

const { addToast } = vi.hoisted(() => ({ addToast: vi.fn() }));
vi.mock("@/components/ui/toast-manager", () => ({
  toast: { add: addToast }
}));

const { useModalManagement } = await import("../../hooks/useModalManagement");
const { showModal } = useModalManagement();

const Broken = NiceModal.create(() => {
  throw new Error("render failed");
});

const Working = NiceModal.create(({ label }: { label: string }) => {
  const modal = useModal();
  return modal.visible ? <p>{label}</p> : null;
});

const page = () => {
  render(<p>The page</p>);
};

describe("guardModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("closes a modal that fails to render and keeps the page", async () => {
    page();
    act(() => {
      showModal(Broken, {});
    });

    await waitFor(() => expect(addToast).toHaveBeenCalledOnce());
    expect(addToast.mock.lastCall?.[0]).toMatchObject({
      type: "error",
      title: "Something went wrong"
    });
    expect(screen.getByText("The page")).toBeInTheDocument();
  });

  it("settles the opener's promise as a cancel", async () => {
    page();
    let opened!: Promise<unknown>;
    act(() => {
      opened = showModal(Broken, {});
    });

    await expect(opened).resolves.toBeUndefined();
  });

  it("closes a modal whose code fails to load", async () => {
    page();
    const Unloadable = lazy<typeof Working>(() =>
      Promise.reject(new TypeError("Importing a module script failed."))
    );
    act(() => {
      showModal(Unloadable, {});
    });

    await waitFor(() => expect(addToast).toHaveBeenCalledOnce());
    expect(screen.getByText("The page")).toBeInTheDocument();
  });

  it("opens one copy when shown twice", async () => {
    page();
    act(() => {
      showModal(Working, { label: "Once" });
      showModal(Working, { label: "Once" });
    });

    expect(await screen.findAllByText("Once")).toHaveLength(1);
  });

  it("lets a later modal open after one failed", async () => {
    page();
    act(() => {
      showModal(Broken, {});
    });
    await waitFor(() => expect(addToast).toHaveBeenCalledOnce());

    act(() => {
      showModal(Working, { label: "Opened" });
    });

    expect(await screen.findByText("Opened")).toBeInTheDocument();
  });
});
