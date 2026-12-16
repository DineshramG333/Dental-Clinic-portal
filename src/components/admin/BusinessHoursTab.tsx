import { useEffect, useState, type FormEvent } from 'react';
import {
  WEEKDAY_DISPLAY_ORDER,
  getWeekdayName,
  minutesToShortTimeInput,
  parseTimeToMinutes,
} from '../../lib/availability';
import type { BusinessHour } from '../../types/database';

interface BusinessHoursTabProps {
  businessHours: BusinessHour[];
  onSaveHours: (
    rows: Array<{
      id?: string;
      weekday: number;
      is_open: boolean;
      start_time: string;
      end_time: string;
    }>
  ) => Promise<boolean>;
}

interface EditableHourRow {
  id?: string;
  weekday: number;
  is_open: boolean;
  start_time: string; // HH:MM
  end_time: string; // HH:MM
}

function buildEditableHours(hours: BusinessHour[]): EditableHourRow[] {
  const byDay = new Map(hours.map((h) => [h.weekday, h]));
  return WEEKDAY_DISPLAY_ORDER.map((weekday) => {
    const existing = byDay.get(weekday);
    if (existing) {
      return {
        id: existing.id,
        weekday,
        is_open: existing.is_open,
        start_time: minutesToShortTimeInput(existing.start_time),
        end_time: minutesToShortTimeInput(existing.end_time),
      };
    }
    const defaultOpen = weekday >= 1 && weekday <= 5;
    return {
      weekday,
      is_open: defaultOpen,
      start_time: '09:00',
      end_time: '17:00',
    };
  });
}

export function BusinessHoursTab({ businessHours, onSaveHours }: BusinessHoursTabProps) {
  const [rows, setRows] = useState<EditableHourRow[]>(() =>
    buildEditableHours(businessHours)
  );
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setRows(buildEditableHours(businessHours));
  }, [businessHours]);

  const updateRow = (weekday: number, patch: Partial<EditableHourRow>) => {
    setRows((prev) =>
      prev.map((row) => (row.weekday === weekday ? { ...row, ...patch } : row))
    );
    setRowErrors((prev) => {
      if (!prev[weekday]) return prev;
      const copy = { ...prev };
      delete copy[weekday];
      return copy;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<number, string> = {};

    for (const row of rows) {
      if (row.is_open) {
        const startMin = parseTimeToMinutes(row.start_time);
        const endMin = parseTimeToMinutes(row.end_time);
        if (endMin <= startMin) {
          errors[row.weekday] = 'Closing time must be after opening time.';
        }
      }
    }

    setRowErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    const payload = rows.map((row) => ({
      id: row.id,
      weekday: row.weekday,
      is_open: row.is_open,
      start_time: `${row.start_time}:00`,
      end_time: `${row.end_time}:00`,
    }));

    await onSaveHours(payload);
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-medium tracking-tight text-[#12263A]">
          Business Hours
        </h1>
        <p className="mt-1 text-sm text-[#4A5D70]">
          Set which days the clinic is open and the daily hours available for online booking.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg border border-[#12263A]/10 bg-white"
      >
        <div className="divide-y divide-[#12263A]/10">
          {rows.map((row) => {
            const openId = `hours-open-${row.weekday}`;
            const startId = `hours-start-${row.weekday}`;
            const endId = `hours-end-${row.weekday}`;
            const err = rowErrors[row.weekday];

            return (
              <div key={row.weekday} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 sm:w-48">
                    <input
                      id={openId}
                      type="checkbox"
                      checked={row.is_open}
                      onChange={(e) =>
                        updateRow(row.weekday, { is_open: e.target.checked })
                      }
                      className="h-5 w-5 rounded border-[#12263A]/30 accent-[#1B5E8C]"
                    />
                    <label
                      htmlFor={openId}
                      className="font-heading text-base font-medium text-[#12263A]"
                    >
                      {getWeekdayName(row.weekday)}
                    </label>
                  </div>

                  {row.is_open ? (
                    <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center sm:gap-4">
                      <div>
                        <label
                          htmlFor={startId}
                          className="block text-xs font-medium text-[#4A5D70]"
                        >
                          Opens
                        </label>
                        <input
                          id={startId}
                          type="time"
                          value={row.start_time}
                          onChange={(e) =>
                            updateRow(row.weekday, { start_time: e.target.value })
                          }
                          className="mt-1 min-h-[44px] w-full rounded-md border border-[#12263A]/20 bg-white px-3 py-2 text-sm text-[#12263A] tabular-nums"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={endId}
                          className="block text-xs font-medium text-[#4A5D70]"
                        >
                          Closes
                        </label>
                        <input
                          id={endId}
                          type="time"
                          value={row.end_time}
                          onChange={(e) =>
                            updateRow(row.weekday, { end_time: e.target.value })
                          }
                          className="mt-1 min-h-[44px] w-full rounded-md border border-[#12263A]/20 bg-white px-3 py-2 text-sm text-[#12263A] tabular-nums"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[#4A5D70]">Closed all day</p>
                  )}
                </div>

                {err && (
                  <p role="alert" className="mt-2 text-sm text-[#B91C1C]">
                    {err}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-[#12263A]/10 bg-[#F8FBFD] px-5 py-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#1B5E8C] px-5 py-2 text-sm font-medium text-white hover:bg-[#154B70] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save business hours'}
          </button>
        </div>
      </form>
    </div>
  );
}
