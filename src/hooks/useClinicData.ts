import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getDatabaseIssue, type SetupIssue } from '../lib/dbErrors';
import {
  addDaysToCalendarDate,
  getTodayCalendarDateInTimeZone,
  isValidIanaTimeZone,
} from '../lib/availability';
import type {
  BlockedDate,
  BookedSlot,
  BusinessHour,
  ClinicSettings,
  Service,
} from '../types/database';

const ROUTINE_KEYWORDS = ['checkup', 'exam', 'cleaning', 'hygiene', 'scale', 'polish'];

function sortServicesRoutineFirst(list: Service[]): Service[] {
  return [...list].sort((a, b) => {
    const aRoutine = ROUTINE_KEYWORDS.some((kw) => a.name.toLowerCase().includes(kw));
    const bRoutine = ROUTINE_KEYWORDS.some((kw) => b.name.toLowerCase().includes(kw));
    if (aRoutine && !bRoutine) return -1;
    if (!aRoutine && bRoutine) return 1;
    return 0;
  });
}

export interface ClinicDataState {
  loading: boolean;
  services: Service[];
  settings: ClinicSettings | null;
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  bookedSlots: BookedSlot[];
  slotsLoading: boolean;
  slotsError: string | null;
  dataError: string | null;
  setupIssue: SetupIssue | null;
  dateRange: { from: string; to: string } | null;
  refreshAll: () => Promise<void>;
  refreshSlots: () => Promise<void>;
}

export function useClinicData(): ClinicDataState {
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<Service[]>([]);
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [setupIssue, setSetupIssue] = useState<SetupIssue | null>(null);
  const [dateRange, setDateRange] = useState<{ from: string; to: string } | null>(null);

  const loadBookedSlots = useCallback(
    async (tz: string) => {
      if (!supabase) return;
      if (!isValidIanaTimeZone(tz)) {
        setBookedSlots([]);
        setDateRange(null);
        return;
      }

      const from = getTodayCalendarDateInTimeZone(tz);
      // 30-day window (well within the 62-day RPC limit)
      const to = addDaysToCalendarDate(from, 29);
      setDateRange({ from, to });
      setSlotsLoading(true);
      setSlotsError(null);

      const { data, error } = await supabase.rpc('get_booked_slots', {
        p_from: from,
        p_to: to,
      });

      setSlotsLoading(false);

      if (error) {
        const dbIssue = getDatabaseIssue(error);
        if (dbIssue) {
          setSetupIssue(dbIssue);
        } else {
          setSlotsError("We couldn't load the available times. Please try again.");
        }
        setBookedSlots([]);
        return;
      }

      setBookedSlots((data as BookedSlot[] | null) ?? []);
    },
    []
  );

  const refreshAll = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setSetupIssue({
        kind: 'missing_env',
        visitorMessage: "Online booking isn't connected yet.",
        ownerMessage:
          'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.',
      });
      return;
    }

    setLoading(true);
    setDataError(null);
    setSetupIssue(null);
    setSlotsError(null);

    const [servicesRes, settingsRes, hoursRes, blockedRes] = await Promise.all([
      supabase
        .from('services')
        .select('id, name, description, duration_minutes, price, is_active, created_at')
        .eq('is_active', true)
        .order('created_at', { ascending: true }),
      supabase
        .from('clinic_settings')
        .select(
          'id, clinic_name, clinic_email, clinic_phone, clinic_address, slot_interval_minutes, booking_notice_hours, time_zone, created_at'
        )
        .limit(1)
        .maybeSingle(),
      supabase
        .from('business_hours')
        .select('id, weekday, is_open, start_time, end_time')
        .order('weekday', { ascending: true }),
      supabase
        .from('blocked_dates')
        .select('id, blocked_date, reason, created_at')
        .order('blocked_date', { ascending: true }),
    ]);

    const firstError =
      servicesRes.error || settingsRes.error || hoursRes.error || blockedRes.error;

    if (firstError) {
      const dbIssue = getDatabaseIssue(firstError);
      if (dbIssue) {
        setSetupIssue(dbIssue);
      } else {
        setDataError('Unable to load clinic information right now. Please try again.');
      }
      setLoading(false);
      return;
    }

    const loadedServices = sortServicesRoutineFirst(
      (servicesRes.data as Service[] | null) ?? []
    );
    const loadedSettings = (settingsRes.data as ClinicSettings | null) ?? null;
    const loadedHours = (hoursRes.data as BusinessHour[] | null) ?? [];
    const loadedBlocked = (blockedRes.data as BlockedDate[] | null) ?? [];

    setServices(loadedServices);
    setSettings(loadedSettings);
    setBusinessHours(loadedHours);
    setBlockedDates(loadedBlocked);

    if (!loadedSettings) {
      setSetupIssue({
        kind: 'new_database',
        visitorMessage: "Online booking isn't set up yet.",
        ownerMessage: 'Run the Full Setup SQL from the guide in the Supabase SQL Editor.',
      });
      setLoading(false);
      return;
    }

    if (!loadedSettings.time_zone || loadedSettings.time_zone.trim() === '') {
      setSetupIssue({
        kind: 'update_needed',
        visitorMessage: 'Online booking needs a database update.',
        ownerMessage:
          "This database was set up with an earlier version of the guide. Don't run the Full Setup SQL again: it can't update existing tables.",
      });
      setLoading(false);
      return;
    }

    if (!isValidIanaTimeZone(loadedSettings.time_zone)) {
      setSetupIssue({
        kind: 'missing_timezone',
        visitorMessage: "Online booking isn't set up yet.",
        ownerMessage: 'Choose your business time zone in the dashboard Settings.',
      });
      setLoading(false);
      return;
    }

    setLoading(false);
    await loadBookedSlots(loadedSettings.time_zone);
  }, [loadBookedSlots]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const refreshSlots = useCallback(async () => {
    if (settings?.time_zone) {
      await loadBookedSlots(settings.time_zone);
    }
  }, [loadBookedSlots, settings?.time_zone]);

  return {
    loading,
    services,
    settings,
    businessHours,
    blockedDates,
    bookedSlots,
    slotsLoading,
    slotsError,
    dataError,
    setupIssue,
    dateRange,
    refreshAll,
    refreshSlots,
  };
}
