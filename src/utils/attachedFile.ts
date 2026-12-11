import type { AssistantFile } from "../hooks/useAssistant";

// The text files the assistant reads, as the backend takes them (file.go).
const FILE_KINDS = [".csv", ".tsv", ".txt", ".json"];
export const MAX_FILE_BYTES = 2_000_000;
const MAX_NAME_LENGTH = 100;

export const FILE_ACCEPT = [
  ...FILE_KINDS,
  "text/csv",
  "text/tab-separated-values",
  "text/plain",
  "application/json"
].join(",");

const kindOf = (name: string) => {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot).toLowerCase();
};

export const isTextFile = ({ name }: { name: string }) =>
  FILE_KINDS.includes(kindOf(name));

export const asAttachedFile = (
  name: string,
  raw: string
): AssistantFile | undefined => {
  const text = raw.replace(/^\uFEFF/, "");
  if (
    !isTextFile({ name }) ||
    name.length > MAX_NAME_LENGTH ||
    !text.trim() ||
    text.includes("\0") ||
    new TextEncoder().encode(text).length > MAX_FILE_BYTES
  )
    return undefined;
  return { name, text };
};

export const readAttachedFile = async (file: File) =>
  file.size > MAX_FILE_BYTES
    ? undefined
    : asAttachedFile(file.name, await file.text());

// Long multi-line pastes, such as spreadsheet cells, go as a file. null: too
// big even for that, so refused rather than cut short; undefined: stays in the
// question.
export const pastedAsFile = (
  pasted: string,
  room: number
): AssistantFile | null | undefined =>
  pasted.length > room && pasted.includes("\n")
    ? (asAttachedFile(
        pasted.includes("\t") ? "pasted.tsv" : "pasted.txt",
        pasted
      ) ?? null)
    : undefined;
