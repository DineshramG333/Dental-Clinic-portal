import type { BlockedDate, BookedSlot, BusinessHour } from '../types/database';

export interface NormalizedSlot {
  start: Date;
  end: Date;
  label: string;
  startTimeValue: string; // HH:MM:SS
  endTimeValue: string; // HH:MM:SS
}

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

// Display order Monday -> Sunday
export const WEEKDAY_DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export function getWeekdayName(weekday: number): string {
  return WEEKDAY_NAMES[weekday] ?? 'Day';
}

export function getWeekdayShort(weekday: number): string {
  return WEEKDAY_SHORT[weekday] ?? '';
}

export function isValidIanaTimeZone(timeZone: string | null | undefined): boolean {
  if (!timeZone || typeof timeZone !== 'string' || !timeZone.trim()) {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timeZone.trim() }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function parseCalendarDate(ymd: string): { year: number; month: number; day: number } {
  const parts = ymd.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  return { year, month, day };
}

export function formatCalendarDateParts(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToCalendarDate(ymd: string, deltaDays: number): string {
  const { year, month, day } = parseCalendarDate(ymd);
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays, 12, 0, 0));
  return formatCalendarDateParts(
    utc.getUTCFullYear(),
    utc.getUTCMonth() + 1,
    utc.getUTCDate()
  );
}

export function getWeekdayForCalendarDate(ymd: string): number {
  const { year, month, day } = parseCalendarDate(ymd);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
}

export function formatCalendarDateDisplay(
  ymd: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }
): string {
  const { year, month, day } = parseCalendarDate(ymd);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return ymd;
  }
  const safeUtcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    ...options,
  }).format(safeUtcDate);
}

export function getTodayCalendarDateInTimeZone(timeZone: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === 'year')?.value ?? '1970');
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '1');
  return formatCalendarDateParts(year, month, day);
}

export function parseTimeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  const hours = Number(parts[0] ?? 0);
  const minutes = Number(parts[1] ?? 0);
  return hours * 60 + minutes;
}

export function minutesToTimeValue(totalMinutes: number): string {
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
}

export function minutesToShortTimeInput(timeStr: string): string {
  const parts = timeStr.split(':');
  const hh = String(Number(parts[0] ?? 0)).padStart(2, '0');
  const mm = String(Number(parts[1] ?? 0)).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatStoredTimeDisplay(timeStr: string): string {
  const totalMinutes = parseTimeToMinutes(timeStr);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  const period = hh >= 12 ? 'PM' : 'AM';
  const displayHour = hh % 12 === 0 ? 12 : hh % 12;
  return `${displayHour}:${String(mm).padStart(2, '0')} ${period}`;
}

function getWallClockInTimeZoneMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === 'year')?.value ?? '1970');
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '1');
  let hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  if (hour === 24) hour = 0;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const second = Number(parts.find((p) => p.type === 'second')?.value ?? '0');

  return Date.UTC(year, month - 1, day, hour, minute, second);
}

/**
 * Converts a wall-clock calendar date (YYYY-MM-DD) and time (minutes from midnight)
 * in the clinic's IANA time zone into an exact real Date object.
 */
export function buildDateInTimeZone(
  ymd: string,
  totalMinutes: number,
  timeZone: string
): Date {
  const { year, month, day } = parseCalendarDate(ymd);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  const targetWallMs = Date.UTC(year, month - 1, day, hh, mm, 0);

  const firstOffset = getWallClockInTimeZoneMs(new Date(targetWallMs), timeZone) - targetWallMs;
  const candidate = targetWallMs - firstOffset;
  const secondOffset = getWallClockInTimeZoneMs(new Date(candidate), timeZone) - candidate;
  return new Date(targetWallMs - secondOffset);
}

export function formatSlotTimeInTimeZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export interface GenerateSlotsInput {
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  intervalMinutes: number;
  bookingNoticeHours: number;
  timeZone: string;
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  bookedSlots: BookedSlot[];
  now?: Date;
}

export function generateAvailableSlots({
  date,
  durationMinutes,
  intervalMinutes,
  bookingNoticeHours,
  timeZone,
  businessHours,
  blockedDates,
  bookedSlots,
  now = new Date(),
}: GenerateSlotsInput): NormalizedSlot[] {
  if (!isValidIanaTimeZone(timeZone)) return [];
  if (durationMinutes <= 0 || intervalMinutes <= 0) return [];

  // Check if date is blocked
  const isBlocked = blockedDates.some((b) => b.blocked_date === date);
  if (isBlocked) return [];

  // Check business hours for this weekday
  const weekday = getWeekdayForCalendarDate(date);
  const hours = businessHours.find((h) => h.weekday === weekday);
  if (!hours || !hours.is_open) return [];

  const openMinutes = parseTimeToMinutes(hours.start_time);
  const closeMinutes = parseTimeToMinutes(hours.end_time);
  if (closeMinutes <= openMinutes) return [];

  // Busy intervals on this date
  const dayBusy = bookedSlots
    .filter((b) => b.appointment_date === date)
    .map((b) => ({
      start: parseTimeToMinutes(b.start_time),
      end: parseTimeToMinutes(b.end_time),
    }));

  // Minimum allowed start instant (measured in real UTC aligned with clinic TZ)
  const minAllowedMs = now.getTime() + Math.max(0, bookingNoticeHours) * 60 * 60 * 1000;

  const slots: NormalizedSlot[] = [];

  for (
    let startMin = openMinutes;
    startMin + durationMinutes <= closeMinutes;
    startMin += intervalMinutes
  ) {
    const endMin = startMin + durationMinutes;

    // Overlap rule: new_start < existing_end AND new_end > existing_start
    const overlaps = dayBusy.some((busy) => startMin < busy.end && endMin > busy.start);
    if (overlaps) continue;

    const startDate = buildDateInTimeZone(date, startMin, timeZone);
    if (startDate.getTime() < minAllowedMs) continue;

    const endDate = buildDateInTimeZone(date, endMin, timeZone);

    slots.push({
      start: startDate,
      end: endDate,
      label: formatSlotTimeInTimeZone(startDate, timeZone),
      startTimeValue: minutesToTimeValue(startMin),
      endTimeValue: minutesToTimeValue(endMin),
    });
  }

  return slots;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs} hr` : `${hrs} hr ${mins} min`;
}
