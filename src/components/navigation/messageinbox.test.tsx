import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@/utils/test";
import MessageInbox from "./messageinbox";

const thread = (map: string, map_name: string, territory: string) => ({
  map,
  map_name,
  territory,
  unread: 1,
  message: "Gate is locked",
  created_by: "Sam Lee",
  created: "2026-12-03 08:00:00.000Z"
});

describe("MessageInbox", () => {
  it("names the territory once, unless the map name already carries its code", () => {
    render(
      <MessageInbox
        open
        onClose={vi.fn()}
        onOpenThread={vi.fn()}
        threads={[
          thread("a", "103, Woodlands Ave (M05)", "M05"),
          thread("b", "Blk 10", "1")
        ]}
      />
    );

    expect(screen.getByText("103, Woodlands Ave (M05)")).toBeInTheDocument();
    expect(screen.getByText("1 · Blk 10")).toBeInTheDocument();
  });
});
