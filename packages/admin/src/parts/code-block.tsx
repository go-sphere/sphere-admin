import { messages } from "../locale";
import { CopyButton } from "./copy-button";

/** Preformatted text with a copy button, for the body of a Panel. */
export function CodeBlock(props: {
  text: string;
  /** What the button copies, when it is not the text as shown. */
  copy?: string;
}) {
  const { text, copy = text } = props;
  return (
    <div className="relative mt-2 rounded-b-xl border-t bg-muted/60">
      <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap break-all p-5 pr-14 font-mono text-[0.8125rem] leading-relaxed">
        {text || <span className="text-muted-foreground">{messages().empty}</span>}
      </pre>
      <div className="absolute top-3 right-3">
        <CopyButton text={copy} />
      </div>
    </div>
  );
}
