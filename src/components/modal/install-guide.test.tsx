import { afterEach, describe, expect, it } from "vitest";
import NiceModal from "@ebay/nice-modal-react";
import { render, screen, userEvent, waitFor } from "@/utils/test";
import InstallGuide from "./install-guide";

const open = async () => {
  render(<></>);
  NiceModal.show(InstallGuide);
  await screen.findByText("Step 1 of 6");
};

describe("InstallGuide", () => {
  afterEach(() => NiceModal.remove(InstallGuide));

  it("starts at Safari's page menu with nothing to go back to", async () => {
    await open();

    expect(
      screen.getByText("next to the web address", { exact: false })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
  });

  it("tells older iPhones where Share is", async () => {
    await open();

    expect(
      screen.getByText("Older iPhone?", { exact: false })
    ).toHaveTextContent(
      "Older iPhone? Tap Share or ⋯ at the bottom, then Add to Home Screen."
    );
  });

  it("steps forward and back through Safari's taps", async () => {
    await open();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Step 2 of 6")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByText("Step 1 of 6")).toBeInTheDocument();
  });

  it("closes from the last step", async () => {
    await open();
    for (let step = 2; step <= 6; step++) {
      await userEvent.click(screen.getByRole("button", { name: "Next" }));
      await screen.findByText(`Step ${step} of 6`);
    }

    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    await waitFor(() =>
      expect(screen.queryByText("Step 6 of 6")).not.toBeInTheDocument()
    );
  });
});
