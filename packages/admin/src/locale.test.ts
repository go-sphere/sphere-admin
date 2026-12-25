import { ApiError } from "@sphere/client";
import { afterEach, expect, it } from "vitest";
import { setLocale } from "./locale";
import { en } from "./locales/en";
import { zhCN } from "./locales/zh-CN";
import { errorMessage } from "./parts/error-message";
import { formatDate } from "./parts/format";

afterEach(() => setLocale(en));

/** Noon in every time zone that the tests may run in falls on this day or the next. */
const day = Date.UTC(2026, 2, 5, 12) / 1000;

it("writes dates in the language of the app", () => {
  expect(formatDate(day)).toMatch(/^Mar \d, 2026$/);
  setLocale(zhCN);
  expect(formatDate(day)).toMatch(/^2026年3月\d日$/);
});

it("translates what the client says, but not what the server says", () => {
  setLocale(zhCN);
  const offline = new ApiError(0, 0, "Cannot reach the server", "unreachable");
  expect(errorMessage(offline)).toBe(zhCN.messages.unreachable);
  expect(errorMessage(new ApiError(409, 1004, "Name is taken"))).toBe("Name is taken");
});
