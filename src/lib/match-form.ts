import { atTimeOfDay } from "./local-time";

export type MatchDetails = {
  venue: string;
  startsAt: Date;
  leaveDeadline: Date;
};

/** Days and times are separate: each uses only its own part of the Date. */
export type MatchFormValues = {
  date: Date | null;
  time: Date | null;
  venue: string;
  leaveDate: Date | null;
  leaveTime: Date | null;
};

/** Messages by field; `form` is about the whole form. */
export type MatchFormErrors = Partial<
  Record<keyof MatchFormValues | "form", string>
>;

type MatchFormResult =
  { ok: true; details: MatchDetails } | { ok: false; errors: MatchFormErrors };

const VENUE_REQUIRED_ERROR = "Salon gerekli.";
const START_NOT_FUTURE_ERROR = "Başlangıç gelecekte olmalı.";
const DEADLINE_NOT_BEFORE_START_ERROR = "Son ayrılma başlangıçtan önce olmalı.";

export const emptyMatchForm: MatchFormValues = {
  date: null,
  time: null,
  venue: "",
  leaveDate: null,
  leaveTime: null,
};

/** Returns the match that the form describes, or every error in it. */
export function readMatchForm(values: MatchFormValues): MatchFormResult {
  const { date, time, leaveDate, leaveTime } = values;
  const venue = values.venue.trim();
  const startsAt = date && time && atTimeOfDay(date, time);
  const leaveDeadline =
    leaveDate && leaveTime && atTimeOfDay(leaveDate, leaveTime);
  const errors: MatchFormErrors = {};

  if (!date) {
    errors.date = "Tarih gerekli.";
  }
  if (!time) {
    errors.time = "Saat gerekli.";
  }
  if (!venue) {
    errors.venue = VENUE_REQUIRED_ERROR;
  }
  if (!leaveDate) {
    errors.leaveDate = "Son ayrılma tarihi gerekli.";
  }
  if (!leaveTime) {
    errors.leaveTime = "Son ayrılma saati gerekli.";
  }
  if (startsAt && startsAt.getTime() <= Date.now()) {
    errors.time = START_NOT_FUTURE_ERROR;
  }
  if (startsAt && leaveDeadline && leaveDeadline >= startsAt) {
    errors.leaveTime = DEADLINE_NOT_BEFORE_START_ERROR;
  }

  return startsAt && leaveDeadline && Object.keys(errors).length === 0
    ? { ok: true, details: { venue, startsAt, leaveDeadline } }
    : { ok: false, errors };
}

/** Places the reason of a server rejection, if the form can show it. */
export function rejectionErrors(code: unknown): MatchFormErrors | null {
  switch (code) {
    case "venue_required":
      return { venue: VENUE_REQUIRED_ERROR };
    case "starts_at_not_future":
      return { time: START_NOT_FUTURE_ERROR };
    case "leave_deadline_not_before_start":
      return { leaveTime: DEADLINE_NOT_BEFORE_START_ERROR };
    default:
      return null;
  }
}
