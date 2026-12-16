import { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import {
  formatCalendarDateDisplay,
  formatStoredTimeDisplay,
  getTodayCalendarDateInTimeZone,
  isValidIanaTimeZone,
} from '../../lib/availability';
import type { Appointment, ClinicSettings, Service } from '../../types/database';
import type { AdminSection } from './AdminLayout';
import { StatusBadge } from './StatusBadge';

interface OverviewTabProps {
  appointments: Appointment[];
  services: Service[];
  settings: ClinicSettings | null;
  onNavigate: (section: AdminSection) => void;
  onUpdateStatus: (appointment: Appointment, nextStatus: 'confirmed' | 'cancelled') => Promise<void>;
}

export function OverviewTab({
  appointments,
  services,
  settings,
  onNavigate,
  onUpdateStatus,
}: OverviewTabProps) {
  const [copied, setCopied] = useState(false);

  const tz =
    settings?.time_zone && isValidIanaTimeZone(settings.time_zone)
      ? settings.time_zone
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const today = getTodayCalendarDateInTimeZone(tz);

  const upcomingAppointments = appointments
    .filter(
      (a) =>
        (a.status === 'pending' || a.status === 'confirmed') &&
        a.appointment_date >= today
    )
    .sort((a, b) => {
      const dateCmp = a.appointment_date.localeCompare(b.appointment_date);
      return dateCmp !== 0 ? dateCmp : a.start_time.localeCompare(b.start_time);
    });

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const activeServicesCount = services.filter((s) => s.is_active).length;

  const serviceMap = new Map(services.map((s) => [s.id, s.name]));

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-2xl font-medium tracking-tight text-[#12263A]">
            Overview
          </h1>
          <p className="mt-1 text-sm text-[#4A5D70]">
            Summary of incoming booking requests, upcoming visits, and active treatments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('appointments')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70] whitespace-nowrap shrink-0"
        >
          <span>Manage appointments</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-[#12263A]/10 bg-white p-5">
          <p className="text-sm text-[#4A5D70]">Upcoming visits</p>
          <p className="font-heading mt-2 text-3xl font-medium text-[#12263A] tabular-nums">
            {upcomingAppointments.length}
          </p>
        </div>

        <div className="rounded-lg border border-[#12263A]/10 bg-white p-5">
          <p className="text-sm text-[#4A5D70]">Pending requests</p>
          <p className="font-heading mt-2 text-3xl font-medium text-[#1B5E8C] tabular-nums">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-lg border border-[#12263A]/10 bg-white p-5">
          <p className="text-sm text-[#4A5D70]">Completed visits</p>
          <p className="font-heading mt-2 text-3xl font-medium text-[#12263A] tabular-nums">
            {completedCount}
          </p>
        </div>

        <div className="rounded-lg border border-[#12263A]/10 bg-white p-5">
          <p className="text-sm text-[#4A5D70]">Active services</p>
          <p className="font-heading mt-2 text-3xl font-medium text-[#12263A] tabular-nums">
            {activeServicesCount}
          </p>
        </div>
      </div>

      {/* Upcoming / Pending Queue */}
      <section aria-labelledby="overview-upcoming-heading">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="overview-upcoming-heading"
            className="font-heading text-lg font-medium text-[#12263A]"
          >
            Next upcoming &amp; pending visits
          </h2>
          {appointments.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="text-sm font-medium text-[#1B5E8C] hover:underline"
            >
              View all
            </button>
          )}
        </div>

        {appointments.length === 0 ? (
          <div className="mt-4 rounded-lg border border-[#12263A]/10 bg-white p-6">
            <p className="text-base text-[#12263A]">
              No requests yet. Share your booking page link.
            </p>
            <p className="mt-1 text-sm text-[#4A5D70]">
              When patients submit a request online, it appears here for your confirmation.
            </p>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#1B5E8C]/30 bg-white px-4 py-2 text-sm font-medium text-[#1B5E8C] hover:bg-[#EAF3F8]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Booking link copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy booking page link</span>
                </>
              )}
            </button>
          </div>
        ) : upcomingAppointments.length === 0 ? (
          <div className="mt-4 rounded-lg border border-[#12263A]/10 bg-white p-6 text-sm text-[#4A5D70]">
            No upcoming appointments on the calendar right now.
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-lg border border-[#12263A]/10 bg-white">
            <ul className="divide-y divide-[#12263A]/10">
              {upcomingAppointments.slice(0, 6).map((appt) => (
                <li
                  key={appt.id}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-heading text-base font-medium text-[#12263A]">
                        {appt.full_name}
                      </span>
                      <StatusBadge status={appt.status} />
                    </div>
                    <p className="text-sm text-[#4A5D70]">
                      {serviceMap.get(appt.service_id) ?? 'Dental service'}
                      <span aria-hidden="true"> · </span>
                      <span>
                        {formatCalendarDateDisplay(appt.appointment_date, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">
                        {formatStoredTimeDisplay(appt.start_time)}
                      </span>
                    </p>
                  </div>

                  {appt.status === 'pending' && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void onUpdateStatus(appt, 'confirmed')}
                        className="inline-flex min-h-[44px] items-center rounded-md bg-[#1B5E8C] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#154B70]"
                      >
                        Confirm
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
