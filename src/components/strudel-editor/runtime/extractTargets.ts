import type { TextSelection } from "../types";

function clampOffset(code: string, offset: number) {
  return Math.max(0, Math.min(offset, code.length));
}

export function normalizeSelection(selection: TextSelection | null) {
  if (!selection) {
    return null;
  }

  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);

  if (start === end) {
    return null;
  }

  return { start, end };
}

export function getSelectionText(
  code: string,
  selection: TextSelection | null,
) {
  const normalized = normalizeSelection(selection);

  if (!normalized) {
    return "";
  }

  return code.slice(normalized.start, normalized.end);
}

export function getLineBoundsAtOffset(code: string, offset: number) {
  const safeOffset = clampOffset(code, offset);
  const start = code.lastIndexOf("\n", safeOffset - 1) + 1;
  const nextBreak = code.indexOf("\n", safeOffset);
  const end = nextBreak === -1 ? code.length : nextBreak;

  return { start, end };
}

export function getLineTextAtOffset(code: string, offset: number) {
  const { start, end } = getLineBoundsAtOffset(code, offset);
  return code.slice(start, end);
}

export function getSelectionHead(selection: TextSelection | null) {
  return selection?.end ?? 0;
}

export function hasRunnableCode(snippet: string) {
  return snippet
    .split("\n")
    .map((line) => line.trim())
    .some((line) => line.length > 0 && !line.startsWith("//"));
}
