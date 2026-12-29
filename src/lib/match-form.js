import { atTimeOfDay } from "./local-time";
const VENUE_REQUIRED_ERROR = "Salon gerekli.";
const START_NOT_FUTURE_ERROR = "Başlangıç gelecekte olmalı.";
const DEADLINE_NOT_BEFORE_START_ERROR = "Son ayrılma başlangıçtan önce olmalı.";
export const emptyMatchForm = {
  date: null,
  time: null,
  venue: "",
  leaveDate: null,
  leaveTime: null,
};
/** Returns the match that the form describes, or every error in it. */
export function readMatchForm(values) {
  const { date, time, leaveDate, leaveTime } = values;
  const venue = values.venue.trim();
  const startsAt = date && time && atTimeOfDay(date, time);
  const leaveDeadline =
    leaveDate && leaveTime && atTimeOfDay(leaveDate, leaveTime);
  const errors = {};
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
export function rejectionErrors(code) {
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
