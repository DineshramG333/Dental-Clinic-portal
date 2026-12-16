import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  formatCalendarDateDisplay,
  formatStoredTimeDisplay,
  getTodayCalendarDateInTimeZone,
  isValidIanaTimeZone,
} from '../../lib/availability';
import type {
  Appointment,
  AppointmentStatus,
  ClinicSettings,
  Service,
} from '../../types/database';
import { ConfirmDialog } from './ConfirmDialog';
import { StatusBadge } from './StatusBadge';

interface AppointmentsTabProps {
  appointments: Appointment[];
  services: Service[];
  settings: ClinicSettings | null;
  onUpdateStatus: (appointment: Appointment, nextStatus: AppointmentStatus) => Promise<void>;
}

const FILTER_OPTIONS: Array<{ value: 'all' | AppointmentStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function AppointmentsTab({
  appointments,
  services,
  settings,
  onUpdateStatus,
}: AppointmentsTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);

  const tz =
    settings?.time_zone && isValidIanaTimeZone(settings.time_zone)
      ? settings.time_zone
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const today = getTodayCalendarDateInTimeZone(tz);

  const serviceMap = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services]
  );

  // Upcoming appointments first (ascending), then past appointments (descending)
  const filteredAppointments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matches = appointments.filter((appt) => {
      if (statusFilter !== 'all' && appt.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        appt.full_name.toLowerCase().includes(query) ||
        appt.email.toLowerCase().includes(query) ||
        appt.phone.toLowerCase().includes(query)
      );
    });

    const upcoming = matches
      .filter((a) => a.appointment_date >= today)
      .sort((a, b) => {
        const d = a.appointment_date.localeCompare(b.appointment_date);
        return d !== 0 ? d : a.start_time.localeCompare(b.start_time);
      });

    const past = matches
      .filter((a) => a.appointment_date < today)
      .sort((a, b) => {
        const d = b.appointment_date.localeCompare(a.appointment_date);
        return d !== 0 ? d : b.start_time.localeCompare(a.start_time);
      });

    return [...upcoming, ...past];
  }, [appointments, searchQuery, statusFilter, today]);

  const handleStatusSelection = async (
    appt: Appointment,
    nextStatus: AppointmentStatus
  ) => {
    if (nextStatus === appt.status) return;
    if (nextStatus === 'cancelled') {
      setCancelTarget(appt);
      return;
    }

    setUpdatingId(appt.id);
    await onUpdateStatus(appt, nextStatus);
    setUpdatingId(null);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setUpdatingId(cancelTarget.id);
    await onUpdateStatus(cancelTarget, 'cancelled');
    setUpdatingId(null);
    setCancelTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-medium tracking-tight text-[#12263A]">
          Appointments
        </h1>
        <p className="mt-1 text-sm text-[#4A5D70]">
          Upcoming visits appear first. Review pending requests and update visit statuses.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-4 rounded-lg border border-[#12263A]/10 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter appointments by status"
          className="flex flex-wrap gap-1.5"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(opt.value)}
                className={`min-h-[44px] rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1B5E8C] text-white'
                    : 'bg-[#F8FBFD] text-[#4A5D70] hover:bg-[#EAF3F8] hover:text-[#12263A]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="w-full lg:max-w-xs">
          <label htmlFor="appointments-search" className="sr-only">
            Search appointments by patient name, email, or phone
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A5D70]"
              aria-hidden="true"
            />
            <input
              id="appointments-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, or phone"
              className="min-h-[44px] w-full rounded-md border border-[#12263A]/20 bg-white py-2 pr-3 pl-9 text-sm text-[#12263A] focus:border-[#1B5E8C]"
            />
          </div>
        </div>
      </div>

      {/* List / Empty States */}
      {appointments.length === 0 ? (
        <div className="rounded-lg border border-[#12263A]/10 bg-white p-8 text-center">
          <p className="text-base text-[#12263A]">
            No requests yet. Share your booking page link.
          </p>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="rounded-lg border border-[#12263A]/10 bg-white p-8 text-center">
          <p className="text-base text-[#4A5D70]">
            No appointments match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setSearchQuery('');
            }}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-md border border-[#1B5E8C]/30 px-4 py-2 text-sm font-medium text-[#1B5E8C] hover:bg-[#EAF3F8]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-lg border border-[#12263A]/10 bg-white md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#12263A]/10 bg-[#F8FBFD] text-xs font-medium text-[#4A5D70]">
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Date &amp; time</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Update status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12263A]/10">
                {filteredAppointments.map((appt) => {
                  const service = serviceMap.get(appt.service_id);
                  const selectId = `appt-status-${appt.id}`;
                  return (
                    <tr key={appt.id} className="align-top hover:bg-[#F8FBFD]/70">
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#12263A]">{appt.full_name}</p>
                        {appt.notes && (
                          <p className="mt-1 max-w-xs text-xs text-[#4A5D70]">
                            Note: {appt.notes}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-[#12263A]">
                        {service?.name ?? 'Dental service'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-medium text-[#12263A]">
                          {formatCalendarDateDisplay(appt.appointment_date, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </p>
                        <p className="mt-0.5 text-xs text-[#4A5D70] tabular-nums">
                          {formatStoredTimeDisplay(appt.start_time)} –{' '}
                          {formatStoredTimeDisplay(appt.end_time)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-[#12263A] tabular-nums">{appt.phone}</p>
                        <p className="mt-0.5 text-xs text-[#4A5D70]">{appt.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <label htmlFor={selectId} className="sr-only">
                          Status for {appt.full_name}
                        </label>
                        <select
                          id={selectId}
                          disabled={updatingId === appt.id}
                          value={appt.status}
                          onChange={(e) =>
                            void handleStatusSelection(
                              appt,
                              e.target.value as AppointmentStatus
                            )
                          }
                          className="min-h-[40px] rounded-md border border-[#12263A]/20 bg-white px-2.5 py-1.5 text-sm text-[#12263A] focus:border-[#1B5E8C] disabled:opacity-60"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {filteredAppointments.map((appt) => {
              const service = serviceMap.get(appt.service_id);
              const selectId = `mobile-appt-status-${appt.id}`;
              return (
                <div
                  key={appt.id}
                  className="rounded-lg border border-[#12263A]/10 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-heading text-base font-medium text-[#12263A]">
                        {appt.full_name}
                      </p>
                      <p className="text-sm text-[#4A5D70]">
                        {service?.name ?? 'Dental service'}
                      </p>
                    </div>
                    <StatusBadge status={appt.status} />
                  </div>

                  <div className="space-y-1 border-t border-[#12263A]/10 pt-3 text-sm">
                    <p className="font-medium text-[#12263A]">
                      {formatCalendarDateDisplay(appt.appointment_date, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      <span className="font-normal text-[#4A5D70] tabular-nums">
                        · {formatStoredTimeDisplay(appt.start_time)} –{' '}
                        {formatStoredTimeDisplay(appt.end_time)}
                      </span>
                    </p>
                    <p className="text-[#4A5D70] tabular-nums">{appt.phone}</p>
                    <p className="break-all text-[#4A5D70]">{appt.email}</p>
                    {appt.notes && (
                      <p className="pt-1 text-xs text-[#4A5D70]">Note: {appt.notes}</p>
                    )}
                  </div>

                  <div className="pt-1">
                    <label
                      htmlFor={selectId}
                      className="block text-xs font-medium text-[#4A5D70]"
                    >
                      Appointment status
                    </label>
                    <select
                      id={selectId}
                      disabled={updatingId === appt.id}
                      value={appt.status}
                      onChange={(e) =>
                        void handleStatusSelection(
                          appt,
                          e.target.value as AppointmentStatus
                        )
                      }
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#12263A]/20 bg-white px-3 py-2 text-sm text-[#12263A]"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this appointment?"
        description={
          cancelTarget
            ? `Cancelling the appointment for ${cancelTarget.full_name} on ${formatCalendarDateDisplay(
                cancelTarget.appointment_date
              )} will free that time slot for other patients.`
            : ''
        }
        confirmLabel="Cancel appointment"
        cancelLabel="Keep appointment"
        destructive
        busy={Boolean(cancelTarget && updatingId === cancelTarget.id)}
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
