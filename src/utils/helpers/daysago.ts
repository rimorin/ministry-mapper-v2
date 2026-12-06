const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

// How many whole days ago a time was, by the reader's calendar.
export const daysAgo = (time: Date | string, now = new Date()) =>
  Math.round((startOfDay(now) - startOfDay(new Date(time))) / DAY_MS);
