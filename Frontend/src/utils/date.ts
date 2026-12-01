// The one way dates are written, in the reader's own language and time zone.
type When = string | number | Date;

export const formatDate = (when: When) =>
  new Date(when).toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const formatTime = (when: When) =>
  new Date(when).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

export const formatDateTime = (when: When) =>
  `${formatDate(when)}, ${formatTime(when)}`;

// A day without a time, as the server sends it ("2026-12-01").
export const formatDay = (day: string) => formatDate(`${day}T12:00:00`);
