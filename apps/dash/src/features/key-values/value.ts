import type { EntpbKeyValueStore } from "../../api";

type WireValue = EntpbKeyValueStore["value"];

// A proto bytes field is base64 text in the JSON, but swagger declares it as an array of integers.
// These two functions are the only place that knows.

/** Returns the value as text, or null when it is not valid UTF-8. */
export function decodeValue(value: WireValue): string | null {
  const binary = atob((value as unknown as string | undefined) ?? "");
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function encodeValue(text: string): WireValue {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary) as unknown as WireValue;
}

export interface ValueView {
  kind: "JSON" | "Text" | "Binary";
  /** In bytes. */
  size: number;
  /** The value for reading, with JSON indented. Null for binary data. */
  text: string | null;
}

const withoutSpace = (text: string) => text.replace(/\s/g, "");

/** Describes a value for display. Copy or edit what decodeValue returns, not this text. */
export function viewValue(value: WireValue): ValueView {
  const text = decodeValue(value);
  const size = atob((value as unknown as string | undefined) ?? "").length;
  if (text === null) return { kind: "Binary", size, text };
  if (/^\s*[[{]/.test(text)) {
    try {
      const parsed: unknown = JSON.parse(text);
      // Parsing rounds large numbers. Show the original then, rather than a changed value.
      const exact = withoutSpace(JSON.stringify(parsed)) === withoutSpace(text);
      return { kind: "JSON", size, text: exact ? JSON.stringify(parsed, null, 2) : text };
    } catch {
      // It only looks like JSON.
    }
  }
  return { kind: "Text", size, text };
}

export function formatSize(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}
