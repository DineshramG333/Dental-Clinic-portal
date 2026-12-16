import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { isValidIanaTimeZone } from '../../lib/availability';
import type { ClinicSettings } from '../../types/database';

interface SettingsTabProps {
  settings: ClinicSettings | null;
  onSaveSettings: (payload: {
    clinic_name: string;
    clinic_email: string;
    clinic_phone: string;
    clinic_address: string;
    slot_interval_minutes: number;
    booking_notice_hours: number;
    time_zone: string;
  }) => Promise<boolean>;
}

const FALLBACK_TIME_ZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Pacific/Auckland',
  'UTC',
];

function getSupportedIanaTimeZones(): string[] {
  const intlWithSupported = Intl as unknown as {
    supportedValuesOf?: (key: string) => string[];
  };
  if (typeof intlWithSupported.supportedValuesOf === 'function') {
    try {
      const list = intlWithSupported.supportedValuesOf('timeZone');
      if (Array.isArray(list) && list.length > 0) {
        return list;
      }
    } catch {
      // Fallback below
    }
  }
  return FALLBACK_TIME_ZONES;
}

const SAMPLE_DEFAULT_ZONES = new Set(['UTC', 'Etc/UTC', 'America/New_York']);

interface SettingsErrors {
  clinicName?: string;
  clinicEmail?: string;
  slotInterval?: string;
  bookingNotice?: string;
  timeZone?: string;
}

export function SettingsTab({ settings, onSaveSettings }: SettingsTabProps) {
  const [clinicName, setClinicName] = useState(settings?.clinic_name ?? '');
  const [clinicEmail, setClinicEmail] = useState(settings?.clinic_email ?? '');
  const [clinicPhone, setClinicPhone] = useState(settings?.clinic_phone ?? '');
  const [clinicAddress, setClinicAddress] = useState(settings?.clinic_address ?? '');
  const [slotInterval, setSlotInterval] = useState(
    String(settings?.slot_interval_minutes ?? 30)
  );
  const [bookingNotice, setBookingNotice] = useState(
    String(settings?.booking_notice_hours ?? 2)
  );
  const [timeZone, setTimeZone] = useState(settings?.time_zone ?? '');
  const [tzQuery, setTzQuery] = useState('');
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saving, setSaving] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const intervalRef = useRef<HTMLInputElement>(null);
  const noticeRef = useRef<HTMLInputElement>(null);
  const tzSelectRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!settings) return;
    setClinicName(settings.clinic_name ?? '');
    setClinicEmail(settings.clinic_email ?? '');
    setClinicPhone(settings.clinic_phone ?? '');
    setClinicAddress(settings.clinic_address ?? '');
    setSlotInterval(String(settings.slot_interval_minutes ?? 30));
    setBookingNotice(String(settings.booking_notice_hours ?? 2));
    setTimeZone(settings.time_zone ?? '');
  }, [settings]);

  const allTimeZones = useMemo(() => getSupportedIanaTimeZones(), []);

  const filteredTimeZones = useMemo(() => {
    const q = tzQuery.trim().toLowerCase();
    const matches = q
      ? allTimeZones.filter((tz) => tz.toLowerCase().includes(q))
      : allTimeZones;

    if (timeZone && isValidIanaTimeZone(timeZone) && !matches.includes(timeZone)) {
      return [timeZone, ...matches];
    }
    return matches;
  }, [allTimeZones, tzQuery, timeZone]);

  const validate = (): boolean => {
    const next: SettingsErrors = {};
    const parsedInterval = Number(slotInterval);
    const parsedNotice = Number(bookingNotice);

    if (clinicName.trim().length < 2) {
      next.clinicName = 'Please enter your clinic name.';
    }
    if (clinicEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clinicEmail.trim())) {
      next.clinicEmail = 'Please enter a valid clinic email address.';
    }
    if (!Number.isInteger(parsedInterval) || parsedInterval < 5 || parsedInterval > 120) {
      next.slotInterval = 'Slot interval must be between 5 and 120 minutes.';
    }
    if (!Number.isFinite(parsedNotice) || parsedNotice < 0 || parsedNotice > 168) {
      next.bookingNotice = 'Booking notice must be between 0 and 168 hours.';
    }
    if (!isValidIanaTimeZone(timeZone)) {
      next.timeZone = 'Please select a valid business time zone.';
    }

    setErrors(next);

    if (next.clinicName) {
      nameRef.current?.focus();
      return false;
    }
    if (next.clinicEmail) {
      emailRef.current?.focus();
      return false;
    }
    if (next.slotInterval) {
      intervalRef.current?.focus();
      return false;
    }
    if (next.bookingNotice) {
      noticeRef.current?.focus();
      return false;
    }
    if (next.timeZone) {
      tzSelectRef.current?.focus();
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    await onSaveSettings({
      clinic_name: clinicName.trim(),
      clinic_email: clinicEmail.trim(),
      clinic_phone: clinicPhone.trim(),
      clinic_address: clinicAddress.trim(),
      slot_interval_minutes: Number(slotInterval),
      booking_notice_hours: Number(bookingNotice),
      time_zone: timeZone.trim(),
    });
    setSaving(false);
  };

  const isSampleDefaultTz = !timeZone || SAMPLE_DEFAULT_ZONES.has(timeZone);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-medium tracking-tight text-[#12263A]">
          Clinic Settings
        </h1>
        <p className="mt-1 text-sm text-[#4A5D70]">
          Contact details, booking cadence, and local time zone shown across the public
          website.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg border border-[#12263A]/10 bg-white"
      >
        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <label
              htmlFor="settings-clinic-name"
              className="block text-sm font-medium text-[#12263A]"
            >
              Clinic name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              ref={nameRef}
              id="settings-clinic-name"
              type="text"
              value={clinicName}
              onChange={(e) => {
                setClinicName(e.target.value);
                if (errors.clinicName) setErrors((p) => ({ ...p, clinicName: undefined }));
              }}
              aria-invalid={Boolean(errors.clinicName)}
              className={`mt-1.5 min-h-[44px] w-full rounded-md border px-3.5 py-2 text-base text-[#12263A] ${
                errors.clinicName ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
              }`}
            />
            {errors.clinicName && (
              <p role="alert" className="mt-1 text-sm text-[#B91C1C]">
                {errors.clinicName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="settings-clinic-email"
              className="block text-sm font-medium text-[#12263A]"
            >
              Clinic email
            </label>
            <input
              ref={emailRef}
              id="settings-clinic-email"
              type="email"
              value={clinicEmail}
              onChange={(e) => {
                setClinicEmail(e.target.value);
                if (errors.clinicEmail) setErrors((p) => ({ ...p, clinicEmail: undefined }));
              }}
              aria-invalid={Boolean(errors.clinicEmail)}
              className={`mt-1.5 min-h-[44px] w-full rounded-md border px-3.5 py-2 text-base text-[#12263A] ${
                errors.clinicEmail ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
              }`}
            />
            {errors.clinicEmail && (
              <p role="alert" className="mt-1 text-sm text-[#B91C1C]">
                {errors.clinicEmail}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="settings-clinic-phone"
              className="block text-sm font-medium text-[#12263A]"
            >
              Clinic phone
            </label>
            <input
              id="settings-clinic-phone"
              type="tel"
              value={clinicPhone}
              onChange={(e) => setClinicPhone(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#12263A]/20 px-3.5 py-2 text-base text-[#12263A]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="settings-clinic-address"
              className="block text-sm font-medium text-[#12263A]"
            >
              Clinic address
            </label>
            <input
              id="settings-clinic-address"
              type="text"
              value={clinicAddress}
              onChange={(e) => setClinicAddress(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#12263A]/20 px-3.5 py-2 text-base text-[#12263A]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-slot-interval"
              className="block text-sm font-medium text-[#12263A]"
            >
              Slot interval (minutes) <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              ref={intervalRef}
              id="settings-slot-interval"
              type="number"
              min={5}
              max={120}
              step={5}
              value={slotInterval}
              onChange={(e) => {
                setSlotInterval(e.target.value);
                if (errors.slotInterval) setErrors((p) => ({ ...p, slotInterval: undefined }));
              }}
              aria-invalid={Boolean(errors.slotInterval)}
              className={`mt-1.5 min-h-[44px] w-full rounded-md border px-3.5 py-2 text-base text-[#12263A] tabular-nums ${
                errors.slotInterval ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
              }`}
            />
            {errors.slotInterval && (
              <p role="alert" className="mt-1 text-sm text-[#B91C1C]">
                {errors.slotInterval}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="settings-booking-notice"
              className="block text-sm font-medium text-[#12263A]"
            >
              Minimum booking notice (hours) <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              ref={noticeRef}
              id="settings-booking-notice"
              type="number"
              min={0}
              max={168}
              value={bookingNotice}
              onChange={(e) => {
                setBookingNotice(e.target.value);
                if (errors.bookingNotice) {
                  setErrors((p) => ({ ...p, bookingNotice: undefined }));
                }
              }}
              aria-invalid={Boolean(errors.bookingNotice)}
              className={`mt-1.5 min-h-[44px] w-full rounded-md border px-3.5 py-2 text-base text-[#12263A] tabular-nums ${
                errors.bookingNotice ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
              }`}
            />
            {errors.bookingNotice && (
              <p role="alert" className="mt-1 text-sm text-[#B91C1C]">
                {errors.bookingNotice}
              </p>
            )}
          </div>

          {/* Searchable IANA Time Zone Picker */}
          <div className="space-y-3 border-t border-[#12263A]/10 pt-5 md:col-span-2">
            <div>
              <label
                htmlFor="settings-tz-search"
                className="block text-sm font-medium text-[#12263A]"
              >
                Search business time zone
              </label>
              <input
                id="settings-tz-search"
                type="search"
                value={tzQuery}
                onChange={(e) => setTzQuery(e.target.value)}
                placeholder="Type a city or region (e.g. Toronto, London, Los_Angeles)"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#12263A]/20 px-3.5 py-2 text-sm text-[#12263A]"
              />
            </div>

            <div>
              <label
                htmlFor="settings-time-zone"
                className="block text-sm font-medium text-[#12263A]"
              >
                Business time zone <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                ref={tzSelectRef}
                id="settings-time-zone"
                value={timeZone}
                onChange={(e) => {
                  setTimeZone(e.target.value);
                  if (errors.timeZone) setErrors((p) => ({ ...p, timeZone: undefined }));
                }}
                aria-invalid={Boolean(errors.timeZone)}
                className={`mt-1.5 min-h-[44px] w-full rounded-md border bg-white px-3.5 py-2 text-base text-[#12263A] ${
                  errors.timeZone ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
                }`}
              >
                <option value="">Select an IANA time zone...</option>
                {filteredTimeZones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
              {errors.timeZone && (
                <p role="alert" className="mt-1 text-sm text-[#B91C1C]">
                  {errors.timeZone}
                </p>
              )}
              {isSampleDefaultTz && (
                <p className="mt-2 text-xs text-[#4A5D70]">
                  Please confirm that this time zone matches your clinic&apos;s local
                  location so booking notice times stay accurate.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-[#12263A]/10 bg-[#F8FBFD] px-5 py-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#1B5E8C] px-5 py-2 text-sm font-medium text-white hover:bg-[#154B70] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
