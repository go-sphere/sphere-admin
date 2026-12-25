import type { Calendar } from "@sphere/ui/calendar";
import type { ComponentProps } from "react";
import { en, type Messages } from "./locales/en";

/** The language of an app: what the parts of this package say, and how they write dates and numbers. */
export interface Locale {
  /** A BCP 47 tag, such as "zh-CN", for Intl and for the lang attribute of the page. */
  tag: string;
  messages: Messages;
  /** From react-day-picker/locale. The calendar is English without it. */
  calendar?: ComponentProps<typeof Calendar>["locale"];
}

// An app has one language from its start to its end, so this is no state that React has to follow.
let current: Locale = en;

/** For createAdminApp, which calls it before anything is shown, and for tests. */
export function setLocale(locale: Locale) {
  current = locale;
}

/** What to say, in the language of the app. Read it when it is shown, not when a module loads. */
export const messages = (): Messages => current.messages;

/**
 * For an Intl formatter of your own: `new Intl.NumberFormat(localeTag())`. The module of a page can call
 * it at its top, since `load` imports it after createAdminApp has set the language.
 */
export const localeTag = (): string => current.tag;

export const calendarLocale = () => current.calendar;
