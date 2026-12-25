import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { messages } from "../locale";
import { IconButton } from "./icon-button";

/** Copies text. Browsers offer the clipboard over HTTPS and on localhost only; elsewhere it is hidden. */
export function CopyButton({ text, label }: { text: string; label?: string }) {
  const t = messages();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  if (!navigator.clipboard) return null;
  return (
    <IconButton
      label={copied ? t.copied : (label ?? t.copy)}
      icon={copied ? Check : Copy}
      size="icon-sm"
      onClick={() =>
        navigator.clipboard.writeText(text).then(
          () => setCopied(true),
          () => toast.error(t.copyFailed),
        )
      }
    />
  );
}
