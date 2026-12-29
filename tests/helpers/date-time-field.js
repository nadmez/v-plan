import { createElement } from "react";
import { expect } from "vitest";
import { field, visibleText } from "./screen";
const twoDigits = (value) => String(value).padStart(2, "0");
/** The local day as the mocked field shows it: `2027-01-05`. */
export function dayText(date) {
  return [
    date.getFullYear(),
    twoDigits(date.getMonth() + 1),
    twoDigits(date.getDate()),
  ].join("-");
}
/** The local time as the mocked field shows it: `19:30`. */
export function timeText(date) {
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}
/**
 * Stands in for the native picker field. `field(label)?.value` is made from
 * the `value` prop only, and is empty for null. Use in the test file:
 *
 *   vi.mock("../src/components/date-time-field", async () =>
 *     (await import("./helpers/date-time-field")).dateTimeFieldMock()
 *   );
 */
export function dateTimeFieldMock() {
  function DateTimeField({ label, value, mode, onChange }) {
    const shown = value && (mode === "date" ? dayText : timeText)(value);
    return createElement(
      "div",
      null,
      createElement("span", null, label),
      createElement("input", {
        "aria-label": label,
        "data-mode": mode,
        readOnly: true,
        value: shown ?? "",
        onClick: (event) =>
          onChange(new Date(Number(event.currentTarget.dataset.choice))),
      })
    );
  }
  return { default: DateTimeField };
}
async function choose(label, mode, choice) {
  const input = field(label);
  expect(input, `"${label}" alanı yok: ${visibleText()}`).toBeDefined();
  expect(input.dataset.mode, `"${label}" alanının türü`).toBe(mode);
  input.dataset.choice = String(choice.getTime());
  input.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
}
/** Picks the local day of `date`. Like a picker, adds an unrelated time. */
export function chooseDate(label, date) {
  const day = [date.getFullYear(), date.getMonth(), date.getDate()];
  return choose(label, "date", new Date(...day, 4, 17, 42, 123));
}
/** Picks the local hour and minute of `date`, on an unrelated day. */
export function chooseTime(label, date) {
  const time = [date.getHours(), date.getMinutes()];
  return choose(label, "time", new Date(2001, 1, 3, ...time, 42, 123));
}
/** A local time on a whole day relative to today; negative is in the past. */
export function localTime(days, hour, minute) {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + days,
    hour,
    minute
  );
}
