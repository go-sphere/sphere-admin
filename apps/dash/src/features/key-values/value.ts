import { formatJson } from "@sphere/admin";
import type { EntpbKeyValueStore } from "../../api";

/** A proto bytes field, which is base64 text in the JSON. */
type WireValue = EntpbKeyValueStore["value"];

/** Returns the value as text, or null when it is not valid UTF-8. */
export function decodeValue(value: WireValue): string | null {
  const binary = atob(value ?? "");
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function encodeValue(text: string): string {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export interface ValueView {
  kind: "JSON" | "Text" | "Binary";
  /** In bytes. */
  size: number;
  /** The value for reading, with JSON indented. Null for binary data. */
  text: string | null;
}

/** Describes a value for display. Copy or edit what decodeValue returns, not this text. */
export function viewValue(value: WireValue): ValueView {
  const text = decodeValue(value);
  const size = atob(value ?? "").length;
  if (text === null) return { kind: "Binary", size, text };
  const json = /^\s*[[{]/.test(text) ? formatJson(text) : null;
  if (json !== null) return { kind: "JSON", size, text: json };
  return { kind: "Text", size, text };
}
