import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Calendar, Check, ChevronLeft, Clock, RefreshCw } from 'lucide-react';
import { CLINIC_MEDIA } from '../../config/media';
import {
  addDaysToCalendarDate,
  formatCalendarDateDisplay,
  formatCurrency,
  formatDuration,
  formatSlotTimeInTimeZone,
  generateAvailableSlots,
  getTodayCalendarDateInTimeZone,
  getWeekdayForCalendarDate,
  getWeekdayShort,
  isValidIanaTimeZone,
  parseCalendarDate,
  type NormalizedSlot,
} from '../../lib/availability';
import { isOverlapError, type SetupIssue } from '../../lib/dbErrors';
import { supabase } from '../../lib/supabase';
import type {
  BlockedDate,
  BookedSlot,
  BusinessHour,
  ClinicSettings,
  Service,
} from '../../types/database';
import { ClinicImage } from '../ClinicImage';
import { SetupBanner } from '../SetupBanner';

interface BookingSectionProps {
  loading: boolean;
  services: Service[];
  settings: ClinicSettings | null;
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  bookedSlots: BookedSlot[];
  slotsLoading: boolean;
  slotsError: string | null;
  setupIssue: SetupIssue | null;
  selectedServiceId: string | null;
  onSelectServiceId: (id: string | null) => void;
  onRefreshAll: () => Promise<void>;
  onRefreshSlots: () => Promise<void>;
  stepTrigger: number;
}

interface SubmittedBookingSummary {
  serviceName: string;
  durationMinutes: number;
  price: number;
  appointmentDate: string;
  startTimeLabel: string;
  endTimeLabel: string;
  fullName: string;
  email: string;
  phone: string;
  notes: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
}

const BOOKING_STEPS = [
  { id: 1, label: 'Service' },
  { id: 2, label: 'Date & time' },
  { id: 3, label: 'Your details' },
  { id: 4, label: 'Request received' },
] as const;

export function BookingSection({
  loading,
  services,
  settings,
  businessHours,
  blockedDates,
  bookedSlots,
  slotsLoading,
  slotsError,
  setupIssue,
  selectedServiceId,
  onSelectServiceId,
  onRefreshAll,
  onRefreshSlots,
  stepTrigger,
}: BookingSectionProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<NormalizedSlot | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedBooking, setSubmittedBooking] = useState<SubmittedBookingSummary | null>(null);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  // Jump to step 2 when user picks a service from the Services menu
  useEffect(() => {
    if (stepTrigger > 0 && selectedService) {
      setSubmittedBooking(null);
      setSubmitError(null);
      setSelectedSlot(null);
      setStep(2);
    }
  }, [stepTrigger, selectedService]);

  const timeZone = settings?.time_zone ?? '';
  const hasValidTimeZone = isValidIanaTimeZone(timeZone);

  const calendarDays = useMemo(() => {
    if (!hasValidTimeZone) return [];
    const startDay = getTodayCalendarDateInTimeZone(timeZone);
    const hoursMap = new Map(businessHours.map((h) => [h.weekday, h]));
    const blockedSet = new Set(blockedDates.map((b) => b.blocked_date));

    return Array.from({ length: 30 }, (_, index) => {
      const ymd = addDaysToCalendarDate(startDay, index);
      const weekday = getWeekdayForCalendarDate(ymd);
      const hours = hoursMap.get(weekday);
      const isClosed = !hours || !hours.is_open;
      const isBlocked = blockedSet.has(ymd);
      const { day } = parseCalendarDate(ymd);

      return {
        ymd,
        weekdayShort: getWeekdayShort(weekday),
        dayNumber: day,
        monthShort: formatCalendarDateDisplay(ymd, { month: 'short' }),
        isClosed,
        isBlocked,
        isAvailableDay: !isClosed && !isBlocked,
      };
    });
  }, [hasValidTimeZone, timeZone, businessHours, blockedDates]);

  // Select first open date automatically if none chosen yet
  useEffect(() => {
    if (step === 2 && !selectedDate && calendarDays.length > 0) {
      const firstOpen = calendarDays.find((d) => d.isAvailableDay);
      if (firstOpen) {
        setSelectedDate(firstOpen.ymd);
      }
    }
  }, [step, selectedDate, calendarDays]);

  const availableSlots = useMemo(() => {
    if (!selectedService || !selectedDate || !settings || !hasValidTimeZone) {
      return [];
    }
    return generateAvailableSlots({
      date: selectedDate,
      durationMinutes: selectedService.duration_minutes,
      intervalMinutes: settings.slot_interval_minutes || 30,
      bookingNoticeHours: settings.booking_notice_hours ?? 0,
      timeZone: settings.time_zone,
      businessHours,
      blockedDates,
      bookedSlots,
    });
  }, [
    selectedService,
    selectedDate,
    settings,
    hasValidTimeZone,
    businessHours,
    blockedDates,
    bookedSlots,
  ]);

  // Clear selectedSlot if it disappears after slots refresh
  useEffect(() => {
    if (selectedSlot) {
      const stillAvailable = availableSlots.some(
        (s) => s.startTimeValue === selectedSlot.startTimeValue
      );
      if (!stillAvailable) {
        setSelectedSlot(null);
      }
    }
  }, [availableSlots, selectedSlot]);

  const handleChooseService = (service: Service) => {
    onSelectServiceId(service.id);
    setSelectedSlot(null);
    setSubmitError(null);
    setStep(2);
  };

  const handleChooseDate = (ymd: string) => {
    setSelectedDate(ymd);
    setSelectedSlot(null);
    setSubmitError(null);
  };

  const validateDetailsForm = (): boolean => {
    const errors: FormErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      errors.fullName = 'Please enter your full name.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    const digitCount = trimmedPhone.replace(/\D/g, '').length;
    if (digitCount < 7) {
      errors.phone = 'Please enter a valid phone number.';
    }

    setFormErrors(errors);

    if (errors.fullName) {
      fullNameRef.current?.focus();
      return false;
    }
    if (errors.email) {
      emailRef.current?.focus();
      return false;
    }
    if (errors.phone) {
      phoneRef.current?.focus();
      return false;
    }

    return true;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (!validateDetailsForm()) return;
    if (!supabase || !selectedService || !selectedDate || !selectedSlot || !settings) {
      setSubmitError('Please select a treatment, date, and time before submitting.');
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.from('appointments').insert({
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      service_id: selectedService.id,
      appointment_date: selectedDate,
      start_time: selectedSlot.startTimeValue,
      end_time: selectedSlot.endTimeValue,
      status: 'pending',
      notes: notes.trim() || null,
    });

    setSubmitting(false);

    if (error) {
      if (isOverlapError(error)) {
        setSubmitError('That time was just booked. Please choose another time.');
        setSelectedSlot(null);
        setStep(2);
        await onRefreshSlots();
      } else {
        setSubmitError(error.message || 'Could not submit your booking request. Please try again.');
      }
      return;
    }

    const endLabel = formatSlotTimeInTimeZone(selectedSlot.end, settings.time_zone);

    setSubmittedBooking({
      serviceName: selectedService.name,
      durationMinutes: selectedService.duration_minutes,
      price: Number(selectedService.price),
      appointmentDate: selectedDate,
      startTimeLabel: selectedSlot.label,
      endTimeLabel: endLabel,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      notes: notes.trim(),
    });

    setStep(4);
    await onRefreshSlots();
  };

  const handleResetBooking = () => {
    setSubmittedBooking(null);
    setSelectedSlot(null);
    setSubmitError(null);
    setFormErrors({});
    setNotes('');
    setStep(1);
  };

  return (
    <section id="book" className="bg-[#F8FBFD] py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-heading text-2xl font-medium tracking-tight text-[#12263A] sm:text-3xl">
            Request an appointment
          </h2>
          <p className="mt-2 text-base text-[#4A5D70]">
            Choose a service, pick an open time, and send your request. Requests stay pending
            until our clinic confirms them by email or phone.
          </p>
        </div>

        {/* Step Indicator */}
        <nav aria-label="Booking progress" className="mt-8">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {BOOKING_STEPS.map((item) => {
              const isCurrent = step === item.id;
              const isCompleted = step > item.id && step !== 4;
              const canJump =
                step !== 4 &&
                ((item.id === 1 && step > 1) ||
                  (item.id === 2 && Boolean(selectedService) && step > 2));

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={!canJump && !isCurrent}
                    onClick={() => {
                      if (canJump) {
                        setSubmitError(null);
                        setStep(item.id);
                      }
                    }}
                    className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                      isCurrent
                        ? 'border-[#1B5E8C] bg-[#1B5E8C] font-medium text-white'
                        : isCompleted
                        ? 'border-[#1B5E8C]/30 bg-[#EAF3F8] font-medium text-[#12263A] hover:border-[#1B5E8C]'
                        : 'border-[#12263A]/10 bg-white text-[#4A5D70]'
                    } ${!canJump && !isCurrent ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : isCompleted
                          ? 'bg-[#1B5E8C] text-white'
                          : 'bg-[#EAF3F8] text-[#4A5D70]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        item.id
                      )}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="mt-6 rounded-xl border border-[#12263A]/10 bg-white p-5 sm:p-8">
          {loading ? (
            <div className="space-y-4" aria-label="Loading booking calendar">
              <div className="h-6 w-48 rounded bg-[#EAF3F8]" />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="h-20 rounded-lg bg-[#EAF3F8]" />
                <div className="h-20 rounded-lg bg-[#EAF3F8]" />
              </div>
            </div>
          ) : setupIssue ? (
            <SetupBanner issue={setupIssue} onRetry={onRefreshAll} />
          ) : (
            <>
              {submitError && (
                <div
                  role="alert"
                  className="mb-6 rounded-md border border-[#B91C1C]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
                >
                  {submitError}
                </div>
              )}

              {/* STEP 1: SERVICE SELECTION */}
              {step === 1 && (
                <div className="booking-step-fade space-y-5">
                  <div>
                    <h3 className="font-heading text-xl font-medium text-[#12263A]">
                      1. Select a dental service
                    </h3>
                    <p className="mt-1 text-sm text-[#4A5D70]">
                      Appointment length adjusts automatically based on your chosen visit.
                    </p>
                  </div>

                  {services.length === 0 ? (
                    <div className="rounded-lg border border-[#12263A]/10 bg-[#F8FBFD] p-6 text-sm text-[#4A5D70]">
                      No services are currently available for online booking. Please contact
                      the clinic directly.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {services.map((service) => {
                        const isSelected = selectedServiceId === service.id;
                        return (
                          <button
                            key={service.id}
                            type="button"
                            onClick={() => handleChooseService(service)}
                            aria-pressed={isSelected}
                            className={`flex min-h-[44px] flex-col justify-between gap-3 rounded-lg border p-4 text-left transition-colors ${
                              isSelected
                                ? 'border-[#1B5E8C] bg-[#EAF3F8]'
                                : 'border-[#12263A]/12 bg-[#F8FBFD] hover:border-[#1B5E8C]/50'
                            }`}
                          >
                            <div className="flex w-full items-start justify-between gap-3">
                              <span className="font-heading text-base font-medium text-[#12263A]">
                                {service.name}
                              </span>
                              <span className="shrink-0 text-sm font-medium text-[#1B5E8C] tabular-nums">
                                {formatCurrency(Number(service.price))}
                              </span>
                            </div>
                            {service.description && (
                              <p className="text-sm text-[#4A5D70]">{service.description}</p>
                            )}
                            <div className="flex w-full items-center justify-between text-xs text-[#4A5D70] tabular-nums">
                              <span>{formatDuration(service.duration_minutes)}</span>
                              <span className="font-medium text-[#1B5E8C]">
                                Choose time →
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: DATE & TIME */}
              {step === 2 && selectedService && (
                <div className="booking-step-fade space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#12263A]/10 pb-4">
                    <div>
                      <p className="text-xs text-[#4A5D70]">Selected service</p>
                      <h3 className="font-heading text-lg font-medium text-[#12263A]">
                        {selectedService.name}{' '}
                        <span className="text-sm font-normal text-[#4A5D70] tabular-nums">
                          · {formatDuration(selectedService.duration_minutes)} ·{' '}
                          {formatCurrency(Number(selectedService.price))}
                        </span>
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#12263A]/15 px-3 py-2 text-sm text-[#12263A] hover:bg-[#EAF3F8]"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Change service
                    </button>
                  </div>

                  {/* Date Picker */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-heading flex items-center gap-2 text-base font-medium text-[#12263A]">
                        <Calendar className="h-4 w-4 text-[#1B5E8C]" aria-hidden="true" />
                        <span>Select a date</span>
                      </h4>
                      {settings?.time_zone && (
                        <span className="text-xs text-[#4A5D70]">
                          Times in {settings.time_zone.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>

                    {/* Mobile horizontal day strip + Desktop compact grid */}
                    <div className="mt-3 flex gap-2 overflow-x-auto pb-2 sm:grid sm:grid-cols-5 sm:overflow-visible sm:pb-0 md:grid-cols-6 lg:grid-cols-10">
                      {calendarDays.map((day) => {
                        const isSelected = selectedDate === day.ymd;
                        return (
                          <button
                            key={day.ymd}
                            type="button"
                            disabled={!day.isAvailableDay}
                            aria-pressed={isSelected}
                            onClick={() => handleChooseDate(day.ymd)}
                            className={`flex min-h-[68px] min-w-[74px] shrink-0 flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors sm:min-w-0 ${
                              !day.isAvailableDay
                                ? 'cursor-not-allowed border-[#12263A]/8 bg-[#F8FBFD] text-[#4A5D70]/50'
                                : isSelected
                                ? 'border-[#1B5E8C] bg-[#1B5E8C] text-white'
                                : 'border-[#12263A]/15 bg-white text-[#12263A] hover:border-[#1B5E8C] hover:bg-[#EAF3F8]/60'
                            }`}
                          >
                            <span
                              className={`text-xs ${
                                isSelected ? 'text-white/90' : 'text-[#4A5D70]'
                              }`}
                            >
                              {day.weekdayShort}
                            </span>
                            <span className="font-heading text-lg font-medium tabular-nums">
                              {day.dayNumber}
                            </span>
                            <span
                              className={`text-[11px] ${
                                isSelected ? 'text-white/90' : 'text-[#4A5D70]'
                              }`}
                            >
                              {day.isBlocked
                                ? 'Unavailable'
                                : day.isClosed
                                ? 'Closed'
                                : day.monthShort}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Available Time Slots */}
                  <div>
                    <h4 className="font-heading flex items-center gap-2 text-base font-medium text-[#12263A]">
                      <Clock className="h-4 w-4 text-[#1B5E8C]" aria-hidden="true" />
                      <span>
                        Available times{' '}
                        {selectedDate
                          ? `for ${formatCalendarDateDisplay(selectedDate, {
                              weekday: 'long',
                              month: 'short',
                              day: 'numeric',
                            })}`
                          : ''}
                      </span>
                    </h4>

                    <div className="mt-3">
                      {slotsLoading ? (
                        <div
                          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6"
                          aria-label="Loading available times"
                        >
                          {[1, 2, 3, 4, 5, 6].map((idx) => (
                            <div
                              key={idx}
                              className="h-11 rounded-md bg-[#EAF3F8]"
                            />
                          ))}
                        </div>
                      ) : slotsError ? (
                        <div
                          role="alert"
                          className="rounded-lg border border-[#B91C1C]/20 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
                        >
                          <p>{slotsError}</p>
                          <button
                            type="button"
                            onClick={() => void onRefreshSlots()}
                            className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#991B1B]/30 bg-white px-4 py-2 text-sm font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                          >
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            Try again
                          </button>
                        </div>
                      ) : !selectedDate ? (
                        <p className="text-sm text-[#4A5D70]">
                          Please select an open date above to view available times.
                        </p>
                      ) : availableSlots.length === 0 ? (
                        <div className="rounded-lg border border-[#12263A]/10 bg-[#F8FBFD] p-4 text-sm text-[#4A5D70]">
                          No open times are available on this date. Please choose another day.
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                          {availableSlots.map((slot) => {
                            const isSelected =
                              selectedSlot?.startTimeValue === slot.startTimeValue;
                            return (
                              <button
                                key={slot.startTimeValue}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setSelectedSlot(slot)}
                                className={`min-h-[44px] rounded-md border px-3 py-2 text-sm font-medium transition-colors tabular-nums ${
                                  isSelected
                                    ? 'border-[#1B5E8C] bg-[#1B5E8C] text-white'
                                    : 'border-[#12263A]/15 bg-white text-[#12263A] hover:border-[#1B5E8C] hover:bg-[#EAF3F8]/60'
                                }`}
                              >
                                {slot.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-[#12263A]/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#12263A]/15 px-4 py-2 text-sm font-medium text-[#12263A] hover:bg-[#F8FBFD]"
                    >
                      Back to services
                    </button>

                    <button
                      type="button"
                      disabled={!selectedSlot || Boolean(slotsError)}
                      onClick={() => {
                        setSubmitError(null);
                        setStep(3);
                      }}
                      className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-[#1B5E8C] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#154B70] disabled:cursor-not-allowed disabled:bg-[#1B5E8C]/40"
                    >
                      Continue to your details
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: PATIENT DETAILS */}
              {step === 3 && selectedService && selectedDate && selectedSlot && (
                <div className="booking-step-fade grid gap-8 lg:grid-cols-12">
                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-5 lg:col-span-7"
                  >
                    <div>
                      <h3 className="font-heading text-xl font-medium text-[#12263A]">
                        3. Enter your details
                      </h3>
                      <p className="mt-1 text-sm text-[#4A5D70]">
                        We will use these details to confirm your appointment request.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-full-name"
                        className="block text-sm font-medium text-[#12263A]"
                      >
                        Full name <span className="text-[#B91C1C]">*</span>
                      </label>
                      <input
                        ref={fullNameRef}
                        id="booking-full-name"
                        name="full_name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (formErrors.fullName) {
                            setFormErrors((prev) => ({ ...prev, fullName: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(formErrors.fullName)}
                        aria-describedby={
                          formErrors.fullName ? 'booking-full-name-error' : undefined
                        }
                        className={`mt-1.5 block min-h-[44px] w-full rounded-md border bg-white px-3.5 py-2.5 text-base text-[#12263A] ${
                          formErrors.fullName
                            ? 'border-[#B91C1C]'
                            : 'border-[#12263A]/20 focus:border-[#1B5E8C]'
                        }`}
                        placeholder="Jordan Taylor"
                      />
                      {formErrors.fullName && (
                        <p
                          id="booking-full-name-error"
                          role="alert"
                          className="mt-1.5 text-sm text-[#B91C1C]"
                        >
                          {formErrors.fullName}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="booking-email"
                          className="block text-sm font-medium text-[#12263A]"
                        >
                          Email address <span className="text-[#B91C1C]">*</span>
                        </label>
                        <input
                          ref={emailRef}
                          id="booking-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (formErrors.email) {
                              setFormErrors((prev) => ({ ...prev, email: undefined }));
                            }
                          }}
                          aria-invalid={Boolean(formErrors.email)}
                          aria-describedby={
                            formErrors.email ? 'booking-email-error' : undefined
                          }
                          className={`mt-1.5 block min-h-[44px] w-full rounded-md border bg-white px-3.5 py-2.5 text-base text-[#12263A] ${
                            formErrors.email
                              ? 'border-[#B91C1C]'
                              : 'border-[#12263A]/20 focus:border-[#1B5E8C]'
                          }`}
                          placeholder="jordan@example.com"
                        />
                        {formErrors.email && (
                          <p
                            id="booking-email-error"
                            role="alert"
                            className="mt-1.5 text-sm text-[#B91C1C]"
                          >
                            {formErrors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="booking-phone"
                          className="block text-sm font-medium text-[#12263A]"
                        >
                          Phone number <span className="text-[#B91C1C]">*</span>
                        </label>
                        <input
                          ref={phoneRef}
                          id="booking-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (formErrors.phone) {
                              setFormErrors((prev) => ({ ...prev, phone: undefined }));
                            }
                          }}
                          aria-invalid={Boolean(formErrors.phone)}
                          aria-describedby={
                            formErrors.phone ? 'booking-phone-error' : undefined
                          }
                          className={`mt-1.5 block min-h-[44px] w-full rounded-md border bg-white px-3.5 py-2.5 text-base text-[#12263A] ${
                            formErrors.phone
                              ? 'border-[#B91C1C]'
                              : 'border-[#12263A]/20 focus:border-[#1B5E8C]'
                          }`}
                          placeholder="(555) 234-5678"
                        />
                        {formErrors.phone && (
                          <p
                            id="booking-phone-error"
                            role="alert"
                            className="mt-1.5 text-sm text-[#B91C1C]"
                          >
                            {formErrors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-notes"
                        className="block text-sm font-medium text-[#12263A]"
                      >
                        Notes for the clinic (optional)
                      </label>
                      <textarea
                        id="booking-notes"
                        name="notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="mt-1.5 block w-full rounded-md border border-[#12263A]/20 bg-white px-3.5 py-2.5 text-base text-[#12263A] focus:border-[#1B5E8C]"
                        placeholder="Any sensitivities, questions, or accessibility preferences"
                      />
                    </div>

                    <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#12263A]/15 px-4 py-2 text-sm font-medium text-[#12263A] hover:bg-[#F8FBFD]"
                      >
                        Back to date &amp; time
                      </button>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-[#1B5E8C] px-6 py-2.5 text-base font-medium text-white transition-colors hover:bg-[#154B70] disabled:cursor-wait disabled:opacity-70"
                      >
                        {submitting ? 'Submitting request...' : 'Submit booking request'}
                      </button>
                    </div>
                  </form>

                  {/* Appointment Summary Panel */}
                  <aside className="lg:col-span-5">
                    <div className="rounded-lg border border-[#12263A]/10 bg-[#F8FBFD] p-5">
                      <ClinicImage
                        src={CLINIC_MEDIA.reception.src}
                        alt={CLINIC_MEDIA.reception.alt}
                        aspectClassName="aspect-[16/9]"
                        className="mb-4 rounded-md border border-[#12263A]/10"
                      />
                      <h4 className="font-heading text-base font-medium text-[#12263A]">
                        Appointment summary
                      </h4>
                      <dl className="mt-4 space-y-3 border-t border-[#12263A]/10 pt-4 text-sm">
                        <div className="flex justify-between gap-4">
                          <dt className="text-[#4A5D70]">Treatment</dt>
                          <dd className="text-right font-medium text-[#12263A]">
                            {selectedService.name}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-[#4A5D70]">Date</dt>
                          <dd className="text-right font-medium text-[#12263A]">
                            {formatCalendarDateDisplay(selectedDate, {
                              weekday: 'short',
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-[#4A5D70]">Time</dt>
                          <dd className="text-right font-medium text-[#12263A] tabular-nums">
                            {selectedSlot.label}
                            {settings?.time_zone
                              ? ` – ${formatSlotTimeInTimeZone(
                                  selectedSlot.end,
                                  settings.time_zone
                                )}`
                              : ''}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-[#4A5D70]">Duration</dt>
                          <dd className="text-right text-[#12263A] tabular-nums">
                            {formatDuration(selectedService.duration_minutes)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-t border-[#12263A]/10 pt-3">
                          <dt className="text-[#4A5D70]">Estimated fee</dt>
                          <dd className="text-right font-medium text-[#12263A] tabular-nums">
                            {formatCurrency(Number(selectedService.price))}
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-4 text-xs leading-relaxed text-[#4A5D70]">
                        Your appointment remains pending until our clinic team confirms it by
                        email or phone.
                      </p>
                    </div>
                  </aside>
                </div>
              )}

              {/* STEP 4: REQUEST RECEIVED */}
              {step === 4 && submittedBooking && (
                <div role="status" className="booking-step-fade mx-auto max-w-2xl py-4">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#7FD1B9]/30 text-[#12263A]">
                      <Check className="h-5 w-5 text-[#1B5E8C]" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-heading text-2xl font-medium text-[#12263A]">
                        Booking request received
                      </h3>
                      <p className="mt-2 text-base text-[#4A5D70]">
                        Your appointment request is pending confirmation. Our team will
                        confirm your visit by email or phone.
                      </p>
                    </div>
                  </div>

                  <dl className="mt-6 divide-y divide-[#12263A]/10 rounded-lg border border-[#12263A]/10 bg-[#F8FBFD] px-5 text-sm">
                    <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:gap-4">
                      <dt className="text-[#4A5D70]">Status</dt>
                      <dd className="font-medium text-[#1B5E8C]">Pending confirmation</dd>
                    </div>
                    <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:gap-4">
                      <dt className="text-[#4A5D70]">Treatment</dt>
                      <dd className="font-medium text-[#12263A]">
                        {submittedBooking.serviceName} (
                        <span className="tabular-nums">
                          {formatDuration(submittedBooking.durationMinutes)} ·{' '}
                          {formatCurrency(submittedBooking.price)}
                        </span>
                        )
                      </dd>
                    </div>
                    <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:gap-4">
                      <dt className="text-[#4A5D70]">Date</dt>
                      <dd className="font-medium text-[#12263A]">
                        {formatCalendarDateDisplay(submittedBooking.appointmentDate, {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </dd>
                    </div>
                    <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:gap-4">
                      <dt className="text-[#4A5D70]">Time</dt>
                      <dd className="font-medium text-[#12263A] tabular-nums">
                        {submittedBooking.startTimeLabel} – {submittedBooking.endTimeLabel}
                      </dd>
                    </div>
                    <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:gap-4">
                      <dt className="text-[#4A5D70]">Patient</dt>
                      <dd className="text-[#12263A]">{submittedBooking.fullName}</dd>
                    </div>
                    <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:gap-4">
                      <dt className="text-[#4A5D70]">Contact</dt>
                      <dd className="text-[#12263A]">
                        {submittedBooking.email} · {submittedBooking.phone}
                      </dd>
                    </div>
                    {submittedBooking.notes && (
                      <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:gap-4">
                        <dt className="text-[#4A5D70]">Notes</dt>
                        <dd className="text-[#12263A]">{submittedBooking.notes}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={handleResetBooking}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#1B5E8C]/30 bg-white px-5 py-2.5 text-sm font-medium text-[#1B5E8C] hover:bg-[#EAF3F8]"
                    >
                      Request another appointment
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
