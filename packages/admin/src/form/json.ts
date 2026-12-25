import { messages } from "../locale";

const TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g;

/** Why text is not JSON, with the place, or undefined when it is. For a schema's superRefine. */
export function jsonProblem(text: string): string | undefined {
  try {
    JSON.parse(text);
  } catch (error) {
    return messages().invalidJson(error instanceof Error ? error.message : String(error));
  }
}

/**
 * Indents JSON, or returns null when text is something else. It only moves white space, while
 * JSON.stringify would round large numbers.
 */
export function formatJson(text: string): string | null {
  if (jsonProblem(text)) return null;
  let result = "";
  let depth = 0;
  let previous = "";
  const newLine = () => `\n${"  ".repeat(depth)}`;
  for (const [token] of text.matchAll(TOKEN)) {
    const afterOpening = previous === "{" || previous === "[";
    if (token === "}" || token === "]") {
      depth--;
      if (!afterOpening) result += newLine();
    } else if (afterOpening || previous === ",") {
      result += newLine();
    }
    result += token === ":" ? ": " : token;
    if (token === "{" || token === "[") depth++;
    previous = token;
  }
  return result;
}
