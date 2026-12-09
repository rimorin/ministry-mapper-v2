const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];

// "now", "3 minutes ago", "1 day ago", in the reader's language. Units count
// elapsed time, so they stay numeric: "yesterday" would mean the calendar day.
export const timeAgo = (time: number, locale: string, now = Date.now()) => {
  const seconds = (now - time) / 1000;
  const unit = UNITS.find(([, size]) => seconds >= size);
  if (!unit) {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
      0,
      "second"
    );
  }
  return new Intl.RelativeTimeFormat(locale).format(
    -Math.floor(seconds / unit[1]),
    unit[0]
  );
};
