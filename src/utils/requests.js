export const HOURS_PER_DAY = 8;

export const REQUEST_TYPES = [
  { value: "leave", label: "Чөлөө", limit: 4, unit: "hour" },
  { value: "paid", label: "Цалинтай чөлөө", limit: 4, unit: "day" },
  { value: "remote", label: "Зайнаас ажиллах", limit: 3, unit: "day" },
];

export const getRequestType = (value) =>
  REQUEST_TYPES.find((t) => t.value === value);

export const unitLabel = (unit) => (unit === "hour" ? "цаг" : "хоног");

export const pad = (n) => String(n).padStart(2, "0");

export const toDate = (value) => {
  if (!value) return new Date();
  if (typeof value.toDate === "function") return value.toDate();
  return new Date(value);
};

export const startOfDay = (d) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const daysBetween = (start, end) =>
  Math.round((startOfDay(end) - startOfDay(start)) / 86400000) + 1;

// Parses "YYYY-MM-DD" from <input type="date"> as local time (not UTC).
export const parseDateInput = (value) => new Date(`${value}T00:00`);

export const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// How much of the type's limit a request uses, in that type's unit.
export const getUsedAmount = (request) => {
  const type = getRequestType(request.requestType);
  if (!type) return 0;

  const start = toDate(request.startTime);
  const end = toDate(request.endTime);

  if (type.unit === "hour") {
    if (request.durationType === "day") {
      return daysBetween(start, end) * HOURS_PER_DAY;
    }
    return Math.max(0, (end - start) / 3600000);
  }

  return Math.max(1, daysBetween(start, end));
};

export const getRemaining = (requests, typeValue) => {
  const type = getRequestType(typeValue);
  if (!type) return 0;

  const used = requests
    .filter((r) => r.requestType === typeValue && r.status !== "rejected")
    .reduce((sum, r) => sum + getUsedAmount(r), 0);

  return Math.max(0, type.limit - used);
};
