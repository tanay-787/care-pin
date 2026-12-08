export const DEFAULT_WORKPLACE_TIME_ZONE = "Asia/Kolkata";

const DAY_MS = 24 * 60 * 60 * 1000;
const SEARCH_WINDOW_MS = 36 * 60 * 60 * 1000;
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

export function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

function getDateFormatter(timeZone: string) {
  let formatter = dateFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    dateFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function getLocalDateOrdinal(formatter: Intl.DateTimeFormat, timestamp: number) {
  const parts = formatter.formatToParts(new Date(timestamp));
  const getPart = (type: "year" | "month" | "day") => {
    const value = parts.find((part) => part.type === type)?.value;
    if (!value) throw new Error(`Missing ${type} in formatted date.`);
    return Number(value);
  };

  return Date.UTC(getPart("year"), getPart("month") - 1, getPart("day"));
}

function findStartOfLocalDate(dateOrdinal: number, formatter: Intl.DateTimeFormat) {
  let lowerBound = dateOrdinal - SEARCH_WINDOW_MS;
  let upperBound = dateOrdinal + SEARCH_WINDOW_MS;

  while (upperBound - lowerBound > 1) {
    const midpoint = Math.floor((lowerBound + upperBound) / 2);
    if (getLocalDateOrdinal(formatter, midpoint) < dateOrdinal) {
      lowerBound = midpoint;
    } else {
      upperBound = midpoint;
    }
  }

  return new Date(upperBound);
}

export function getWorkplaceDayRange(timeZone: string, now = new Date()) {
  const formatter = getDateFormatter(timeZone);
  const currentDate = getLocalDateOrdinal(formatter, now.getTime());

  return {
    start: findStartOfLocalDate(currentDate, formatter),
    end: findStartOfLocalDate(currentDate + DAY_MS, formatter),
  };
}
