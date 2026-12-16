import { useRef, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatCalendarDateDisplay } from '../../lib/availability';
import type { BlockedDate } from '../../types/database';
import { ConfirmDialog } from './ConfirmDialog';

interface BlockedDatesTabProps {
  blockedDates: BlockedDate[];
  onAddBlockedDate: (payload: { blocked_date: string; reason: string | null }) => Promise<boolean>;
  onRemoveBlockedDate: (id: string) => Promise<void>;
}

export function BlockedDatesTab({
  blockedDates,
  onAddBlockedDate,
  onRemoveBlockedDate,
}: BlockedDatesTabProps) {
  const [dateValue, setDateValue] = useState('');
  const [reason, setReason] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [removeTarget, setRemoveTarget] = useState<BlockedDate | null>(null);
  const [removing, setRemoving] = useState(false);

  const dateInputRef = useRef<HTMLInputElement>(null);

  const sortedDates = [...blockedDates].sort((a, b) =>
    a.blocked_date.localeCompare(b.blocked_date)
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setDateError(null);

    if (!dateValue) {
      setDateError('Please choose a date to block.');
      dateInputRef.current?.focus();
      return;
    }

    if (blockedDates.some((b) => b.blocked_date === dateValue)) {
      setDateError('This date is already blocked.');
      dateInputRef.current?.focus();
      return;
    }

    setSaving(true);
    const ok = await onAddBlockedDate({
      blocked_date: dateValue,
      reason: reason.trim() || null,
    });
    setSaving(false);

    if (ok) {
      setDateValue('');
      setReason('');
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    await onRemoveBlockedDate(removeTarget.id);
    setRemoving(false);
    setRemoveTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-medium tracking-tight text-[#12263A]">
          Blocked Dates
        </h1>
        <p className="mt-1 text-sm text-[#4A5D70]">
          Block holidays, staff training days, or temporary closures so patients cannot
          request slots on those dates.
        </p>
      </div>

      {/* Add Blocked Date Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg border border-[#12263A]/10 bg-white p-5"
      >
        <h2 className="font-heading text-base font-medium text-[#12263A]">
          Add a blocked date
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <label
              htmlFor="blocked-date-input"
              className="block text-sm font-medium text-[#12263A]"
            >
              Date <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              ref={dateInputRef}
              id="blocked-date-input"
              type="date"
              value={dateValue}
              onChange={(e) => {
                setDateValue(e.target.value);
                if (dateError) setDateError(null);
              }}
              aria-invalid={Boolean(dateError)}
              className={`mt-1.5 min-h-[44px] w-full rounded-md border px-3 py-2 text-sm text-[#12263A] tabular-nums ${
                dateError ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
              }`}
            />
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="blocked-date-reason"
              className="block text-sm font-medium text-[#12263A]"
            >
              Reason (optional)
            </label>
            <input
              id="blocked-date-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Public holiday or clinic closure"
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#12263A]/20 px-3 py-2 text-sm text-[#12263A]"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Adding...' : 'Block date'}</span>
            </button>
          </div>
        </div>
        {dateError && (
          <p role="alert" className="mt-2 text-sm text-[#B91C1C]">
            {dateError}
          </p>
        )}
      </form>

      {/* Blocked Dates List */}
      {sortedDates.length === 0 ? (
        <div className="rounded-lg border border-[#12263A]/10 bg-white p-8 text-center">
          <p className="text-base text-[#12263A]">No blocked dates added yet.</p>
          <p className="mt-1 text-sm text-[#4A5D70]">
            Use the form above to block holidays or unavailable clinic days.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#12263A]/10 bg-white">
          <ul className="divide-y divide-[#12263A]/10">
            {sortedDates.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5"
              >
                <div>
                  <p className="font-heading text-base font-medium text-[#12263A]">
                    {formatCalendarDateDisplay(item.blocked_date, {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                  <p className="mt-0.5 text-sm text-[#4A5D70]">
                    {item.reason || 'Closed to online booking'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setRemoveTarget(item)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-md border border-[#B91C1C]/25 bg-white px-3.5 py-2 text-sm font-medium text-[#991B1B] hover:bg-[#FEF2F2] sm:self-auto"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove blocked date?"
        description={
          removeTarget
            ? `Removing ${formatCalendarDateDisplay(
                removeTarget.blocked_date
              )} will reopen online booking for that day according to your regular business hours.`
            : ''
        }
        confirmLabel="Remove blocked date"
        cancelLabel="Keep blocked"
        destructive
        busy={removing}
        onConfirm={() => void handleConfirmRemove()}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
