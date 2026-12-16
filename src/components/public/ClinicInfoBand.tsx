import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import {
  WEEKDAY_DISPLAY_ORDER,
  formatStoredTimeDisplay,
  getWeekdayName,
} from '../../lib/availability';
import type { BusinessHour, ClinicSettings } from '../../types/database';

interface ClinicInfoBandProps {
  settings: ClinicSettings | null;
  businessHours: BusinessHour[];
  loading: boolean;
}

export function ClinicInfoBand({ settings, businessHours, loading }: ClinicInfoBandProps) {
  const hoursByDay = new Map(businessHours.map((h) => [h.weekday, h]));

  return (
    <section
      id="hours-location"
      aria-label="Clinic address, contact details, and opening hours"
      className="border-b border-[#12263A]/10 bg-[#EAF3F8] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-4">
            <div className="flex items-center gap-2 text-sm font-medium text-[#1B5E8C]">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Clinic address</span>
            </div>
            {loading ? (
              <div className="h-12 w-56 rounded bg-white/70" />
            ) : (
              <p className="text-base leading-relaxed text-[#12263A]">
                {settings?.clinic_address || 'Address available upon inquiry'}
              </p>
            )}
          </div>

          <div className="space-y-3 md:col-span-4">
            <div className="flex items-center gap-2 text-sm font-medium text-[#1B5E8C]">
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Phone &amp; email</span>
            </div>
            {loading ? (
              <div className="space-y-2">
                <div className="h-5 w-40 rounded bg-white/70" />
                <div className="h-5 w-48 rounded bg-white/70" />
              </div>
            ) : (
              <div className="space-y-1.5 text-base text-[#12263A]">
                {settings?.clinic_phone && (
                  <p>
                    <a
                      href={`tel:${settings.clinic_phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex min-h-[32px] items-center gap-2 hover:text-[#1B5E8C] tabular-nums"
                    >
                      {settings.clinic_phone}
                    </a>
                  </p>
                )}
                {settings?.clinic_email && (
                  <p>
                    <a
                      href={`mailto:${settings.clinic_email}`}
                      className="inline-flex min-h-[32px] items-center gap-2 break-all text-[#4A5D70] hover:text-[#1B5E8C]"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-[#1B5E8C]" aria-hidden="true" />
                      <span>{settings.clinic_email}</span>
                    </a>
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3 md:col-span-4">
            <div className="flex items-center gap-2 text-sm font-medium text-[#1B5E8C]">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Opening hours</span>
            </div>
            {loading ? (
              <div className="space-y-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-4 w-full rounded bg-white/70" />
                ))}
              </div>
            ) : businessHours.length === 0 ? (
              <p className="text-sm text-[#4A5D70]">Opening hours not configured yet.</p>
            ) : (
              <dl className="grid grid-cols-1 gap-1 text-sm">
                {WEEKDAY_DISPLAY_ORDER.map((dayIndex) => {
                  const row = hoursByDay.get(dayIndex);
                  return (
                    <div key={dayIndex} className="flex items-center justify-between gap-4">
                      <dt className="text-[#4A5D70]">{getWeekdayName(dayIndex)}</dt>
                      <dd className="text-[#12263A] tabular-nums">
                        {row && row.is_open
                          ? `${formatStoredTimeDisplay(row.start_time)} – ${formatStoredTimeDisplay(row.end_time)}`
                          : 'Closed'}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
