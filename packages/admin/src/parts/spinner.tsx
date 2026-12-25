import { Spinner as UiSpinner } from "@sphere/ui/spinner";
import type { ComponentProps } from "react";
import { messages } from "../locale";

/** The spinner of @sphere/ui, named in the language of the app. */
export function Spinner(props: ComponentProps<typeof UiSpinner>) {
  return <UiSpinner aria-label={messages().loading} {...props} />;
}
