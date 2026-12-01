import { describe, it, expect } from "vitest";
import {
  MAX_FILE_BYTES,
  asAttachedFile,
  isTextFile,
  pastedAsFile,
  readAttachedFile
} from "./attachedFile";

describe("attachedFile", () => {
  it("takes CSV, TSV, TXT and JSON text, without a byte-order mark", () => {
    expect(asAttachedFile("Blocks.CSV", "﻿Blk 1,1-4")).toEqual({
      name: "Blocks.CSV",
      text: "Blk 1,1-4"
    });
    expect(asAttachedFile("maps.json", "[]")?.name).toBe("maps.json");
    expect(isTextFile(new File(["x"], "streets.tsv"))).toBe(true);
    expect(isTextFile(new File(["x"], "photo.jpg"))).toBe(false);
  });

  it("refuses other kinds, empty or binary text, and files too big", async () => {
    expect(asAttachedFile("blocks.xlsx", "Blk 1")).toBeUndefined();
    expect(asAttachedFile("blocks.csv", "  \n ")).toBeUndefined();
    expect(asAttachedFile("blocks.csv", "Blk\u00001")).toBeUndefined();
    // Counted in bytes, as the backend counts it.
    expect(
      asAttachedFile("blocks.csv", "é".repeat(MAX_FILE_BYTES / 2 + 1))
    ).toBeUndefined();
    expect(
      await readAttachedFile(
        new File(["a".repeat(MAX_FILE_BYTES + 1)], "big.csv")
      )
    ).toBeUndefined();
    expect(
      await readAttachedFile(new File(["Blk 1,1-4"], "blocks.csv"))
    ).toEqual({ name: "blocks.csv", text: "Blk 1,1-4" });
  });

  it("turns pasted rows too long for the question into a file", () => {
    const cells = "Blk 1\t2-10\t1-4\nBlk 2\t2-12\t1-6";
    expect(pastedAsFile(cells, 10)).toEqual({
      name: "pasted.tsv",
      text: cells
    });
    expect(pastedAsFile("Jalan Mawar 1-9\nJalan Melur 1-9", 10)?.name).toBe(
      "pasted.txt"
    );
    // Room left, or one long line: it stays in the question.
    expect(pastedAsFile(cells, 1000)).toBeUndefined();
    expect(pastedAsFile("x".repeat(50), 10)).toBeUndefined();
    // Too big even for a file: refused, not cut short in the question.
    expect(pastedAsFile(`a\n${"b".repeat(MAX_FILE_BYTES)}`, 10)).toBeNull();
  });
});
