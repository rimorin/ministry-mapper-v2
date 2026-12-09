import { describe, it, expect } from "vitest";
import { render, screen } from "../../utils/test";
import AggregationBadge from "./aggrbadge";

// The number and the % sign are separate text nodes, so match the badge
// by its whole text.
const badgeText = (text: string) => (_: string, element: Element | null) =>
  element?.getAttribute("data-slot") === "badge" &&
  element.textContent === text;
const getBadge = (text: string) => screen.getByText(badgeText(text));

describe("AggregationBadge", () => {
  describe("color variants based on percentage", () => {
    it("should show success (green) for 0-70%", () => {
      render(<AggregationBadge aggregate={50} />);

      const badge = getBadge("50%");
      expect(badge).toHaveAttribute("data-slot", "badge");
      expect(badge).toHaveClass("bg-success", "text-success-foreground");
    });

    it("should show success for exactly 70%", () => {
      render(<AggregationBadge aggregate={70} />);

      expect(getBadge("70%")).toHaveClass(
        "bg-success",
        "text-success-foreground"
      );
    });

    it("should show warning (yellow) for 71-90%", () => {
      render(<AggregationBadge aggregate={80} />);

      const badge = getBadge("80%");
      expect(badge).toHaveClass("bg-warning", "text-warning-foreground");
    });

    it("should show warning for exactly 90%", () => {
      render(<AggregationBadge aggregate={90} />);

      expect(getBadge("90%")).toHaveClass(
        "bg-warning",
        "text-warning-foreground"
      );
    });

    it("should show danger (red) for 91-100%", () => {
      render(<AggregationBadge aggregate={95} />);

      const badge = getBadge("95%");
      expect(badge).toHaveClass("bg-destructive", "text-white");
    });

    it("should show danger for 100%", () => {
      render(<AggregationBadge aggregate={100} />);

      expect(getBadge("100%")).toHaveClass("bg-destructive", "text-white");
    });
  });

  describe("text styling", () => {
    it("should pair warning badges with the warning foreground", () => {
      render(<AggregationBadge aggregate={85} />);

      expect(getBadge("85%")).toHaveClass("text-warning-foreground");
    });

    it("should not use the warning foreground for success badges", () => {
      render(<AggregationBadge aggregate={50} />);

      expect(getBadge("50%")).not.toHaveClass("text-warning-foreground");
    });

    it("should not use the warning foreground for danger badges", () => {
      render(<AggregationBadge aggregate={95} />);

      expect(getBadge("95%")).not.toHaveClass("text-warning-foreground");
    });
  });

  describe("badge styling", () => {
    it("should render as pill badge", () => {
      render(<AggregationBadge aggregate={50} />);

      expect(getBadge("50%")).toHaveClass("rounded-full");
    });

    it("should use default width of 3rem", () => {
      render(<AggregationBadge aggregate={50} />);

      expect(getBadge("50%").style.width).toBe("3rem");
    });

    it("should use custom width when provided", () => {
      render(<AggregationBadge aggregate={50} width="4rem" />);

      expect(getBadge("50%").style.width).toBe("4rem");
    });

    it("should have margin around badge", () => {
      render(<AggregationBadge aggregate={50} />);

      expect(getBadge("50%").parentElement).toHaveClass("mx-1", "shrink-0");
    });
  });

  describe("default values", () => {
    it("should display 0% when no aggregate provided", () => {
      render(<AggregationBadge />);

      expect(getBadge("0%")).toHaveClass("bg-success");
    });
  });

  describe("edge cases", () => {
    it("should handle edge case at 71%", () => {
      render(<AggregationBadge aggregate={71} />);

      expect(getBadge("71%")).toHaveClass("bg-warning");
    });

    it("should handle edge case at 91%", () => {
      render(<AggregationBadge aggregate={91} />);

      expect(getBadge("91%")).toHaveClass("bg-destructive");
    });

    it("shows the new percentage when the aggregate changes", async () => {
      const { rerender } = render(<AggregationBadge aggregate={40} />);
      rerender(<AggregationBadge aggregate={95} />);

      expect(await screen.findByText(badgeText("95%"))).toHaveClass(
        "bg-destructive"
      );
    });
  });
});
