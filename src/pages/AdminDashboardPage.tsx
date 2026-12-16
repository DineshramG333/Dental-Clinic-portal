import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { AdminLayout, type AdminSection } from '../components/admin/AdminLayout';
import { AppointmentsTab } from '../components/admin/AppointmentsTab';
import { BlockedDatesTab } from '../components/admin/BlockedDatesTab';
import { BusinessHoursTab } from '../components/admin/BusinessHoursTab';
import { OverviewTab } from '../components/admin/OverviewTab';
import { ServicesTab } from '../components/admin/ServicesTab';
import { SettingsTab } from '../components/admin/SettingsTab';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { getDatabaseIssue, isOverlapError } from '../lib/dbErrors';
import { supabase } from '../lib/supabase';
import type {
  Appointment,
  AppointmentStatus,
  BlockedDate,
  BusinessHour,
  ClinicSettings,
  Service,
} from '../types/database';
import { AdminLoginPage } from './AdminLoginPage';

function sectionFromPathname(pathname: string): AdminSection {
  if (pathname.endsWith('/appointments')) return 'appointments';
  if (pathname.endsWith('/services')) return 'services';
  if (pathname.endsWith('/hours')) return 'hours';
  if (pathname.endsWith('/blocked-dates')) return 'blocked';
  if (pathname.endsWith('/settings')) return 'settings';
  return 'overview';
}

function pathForSection(section: AdminSection): string {
  switch (section) {
    case 'appointments':
      return '/admin/appointments';
    case 'services':
      return '/admin/services';
    case 'hours':
      return '/admin/hours';
    case 'blocked':
      return '/admin/blocked-dates';
    case 'settings':
      return '/admin/settings';
    default:
      return '/admin';
  }
}

export function AdminDashboardPage() {
  const auth = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const activeSection = sectionFromPathname(location.pathname);

  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [settings, setSettings] = useState<ClinicSettings | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showSuccess = (text = 'Saved') => {
    setFeedback({ type: 'success', text });
  };

  const showError = (text: string) => {
    setFeedback({ type: 'error', text });
  };

  const loadDashboardData = useCallback(async () => {
    if (!supabase) return;
    setDataLoading(true);
    setDataError(null);

    const [apptRes, svcRes, hrsRes, blkRes, setRes] = await Promise.all([
      supabase
        .from('appointments')
        .select(
          'id, full_name, email, phone, service_id, appointment_date, start_time, end_time, status, notes, created_at'
        )
        .order('appointment_date', { ascending: true }),
      supabase
        .from('services')
        .select('id, name, description, duration_minutes, price, is_active, created_at')
        .order('created_at', { ascending: true }),
      supabase
        .from('business_hours')
        .select('id, weekday, is_open, start_time, end_time')
        .order('weekday', { ascending: true }),
      supabase
        .from('blocked_dates')
        .select('id, blocked_date, reason, created_at')
        .order('blocked_date', { ascending: true }),
      supabase
        .from('clinic_settings')
        .select(
          'id, clinic_name, clinic_email, clinic_phone, clinic_address, slot_interval_minutes, booking_notice_hours, time_zone, created_at'
        )
        .limit(1)
        .maybeSingle(),
    ]);

    const firstError =
      apptRes.error || svcRes.error || hrsRes.error || blkRes.error || setRes.error;

    if (firstError) {
      const dbIssue = getDatabaseIssue(firstError);
      setDataError(
        dbIssue
          ? `${dbIssue.visitorMessage} ${dbIssue.ownerMessage}`
          : firstError.message || 'Unable to load dashboard data.'
      );
      setDataLoading(false);
      return;
    }

    setAppointments((apptRes.data as Appointment[] | null) ?? []);
    setServices((svcRes.data as Service[] | null) ?? []);
    setBusinessHours((hrsRes.data as BusinessHour[] | null) ?? []);
    setBlockedDates((blkRes.data as BlockedDate[] | null) ?? []);
    setSettings((setRes.data as ClinicSettings | null) ?? null);
    setDataLoading(false);
  }, []);

  useEffect(() => {
    if (auth.status === 'authorized') {
      void loadDashboardData();
    }
  }, [auth.status, loadDashboardData]);

  const handleNavigateSection = (section: AdminSection) => {
    setFeedback(null);
    navigate(pathForSection(section));
  };

  const handleUpdateAppointmentStatus = async (
    appointment: Appointment,
    nextStatus: AppointmentStatus
  ) => {
    if (!supabase) return;
    setFeedback(null);

    const { error } = await supabase
      .from('appointments')
      .update({ status: nextStatus })
      .eq('id', appointment.id);

    if (error) {
      if (isOverlapError(error)) {
        showError('This time overlaps another booking.');
      } else {
        showError(error.message || 'Unable to update appointment status.');
      }
      return;
    }

    setAppointments((prev) =>
      prev.map((a) => (a.id === appointment.id ? { ...a, status: nextStatus } : a))
    );
    showSuccess('Saved');
  };

  const handleCreateService = async (payload: {
    name: string;
    description: string | null;
    duration_minutes: number;
    price: number;
    is_active: boolean;
  }): Promise<boolean> => {
    if (!supabase) return false;
    setFeedback(null);

    const { data, error } = await supabase
      .from('services')
      .insert(payload)
      .select('id, name, description, duration_minutes, price, is_active, created_at')
      .single();

    if (error) {
      showError(error.message || 'Could not create service.');
      return false;
    }

    if (data) {
      setServices((prev) => [...prev, data as Service]);
    }
    showSuccess('Saved');
    return true;
  };

  const handleUpdateService = async (
    id: string,
    payload: {
      name: string;
      description: string | null;
      duration_minutes: number;
      price: number;
      is_active: boolean;
    }
  ): Promise<boolean> => {
    if (!supabase) return false;
    setFeedback(null);

    const { data, error } = await supabase
      .from('services')
      .update(payload)
      .eq('id', id)
      .select('id, name, description, duration_minutes, price, is_active, created_at')
      .single();

    if (error) {
      showError(error.message || 'Could not update service.');
      return false;
    }

    if (data) {
      setServices((prev) => prev.map((s) => (s.id === id ? (data as Service) : s)));
    }
    showSuccess('Saved');
    return true;
  };

  const handleToggleServiceActive = async (service: Service, nextActive: boolean) => {
    if (!supabase) return;
    setFeedback(null);

    const { error } = await supabase
      .from('services')
      .update({ is_active: nextActive })
      .eq('id', service.id);

    if (error) {
      showError(error.message || 'Could not update service status.');
      return;
    }

    setServices((prev) =>
      prev.map((s) => (s.id === service.id ? { ...s, is_active: nextActive } : s))
    );
    showSuccess('Saved');
  };

  const handleSaveBusinessHours = async (
    rows: Array<{
      id?: string;
      weekday: number;
      is_open: boolean;
      start_time: string;
      end_time: string;
    }>
  ): Promise<boolean> => {
    if (!supabase) return false;
    setFeedback(null);

    for (const row of rows) {
      if (row.id) {
        const { error } = await supabase
          .from('business_hours')
          .update({
            is_open: row.is_open,
            start_time: row.start_time,
            end_time: row.end_time,
          })
          .eq('id', row.id);
        if (error) {
          showError(error.message || 'Could not save business hours.');
          return false;
        }
      } else {
        const { error } = await supabase.from('business_hours').insert({
          weekday: row.weekday,
          is_open: row.is_open,
          start_time: row.start_time,
          end_time: row.end_time,
        });
        if (error) {
          showError(error.message || 'Could not save business hours.');
          return false;
        }
      }
    }

    const { data, error } = await supabase
      .from('business_hours')
      .select('id, weekday, is_open, start_time, end_time')
      .order('weekday', { ascending: true });

    if (!error && data) {
      setBusinessHours(data as BusinessHour[]);
    }
    showSuccess('Saved');
    return true;
  };

  const handleAddBlockedDate = async (payload: {
    blocked_date: string;
    reason: string | null;
  }): Promise<boolean> => {
    if (!supabase) return false;
    setFeedback(null);

    const { data, error } = await supabase
      .from('blocked_dates')
      .insert(payload)
      .select('id, blocked_date, reason, created_at')
      .single();

    if (error) {
      showError(error.message || 'Could not add blocked date.');
      return false;
    }

    if (data) {
      setBlockedDates((prev) => [...prev, data as BlockedDate]);
    }
    showSuccess('Saved');
    return true;
  };

  const handleRemoveBlockedDate = async (id: string) => {
    if (!supabase) return;
    setFeedback(null);

    const { error } = await supabase.from('blocked_dates').delete().eq('id', id);

    if (error) {
      showError(error.message || 'Could not remove blocked date.');
      return;
    }

    setBlockedDates((prev) => prev.filter((b) => b.id !== id));
    showSuccess('Saved');
  };

  const handleSaveSettings = async (payload: {
    clinic_name: string;
    clinic_email: string;
    clinic_phone: string;
    clinic_address: string;
    slot_interval_minutes: number;
    booking_notice_hours: number;
    time_zone: string;
  }): Promise<boolean> => {
    if (!supabase) return false;
    setFeedback(null);

    if (settings?.id) {
      const { data, error } = await supabase
        .from('clinic_settings')
        .update(payload)
        .eq('id', settings.id)
        .select(
          'id, clinic_name, clinic_email, clinic_phone, clinic_address, slot_interval_minutes, booking_notice_hours, time_zone, created_at'
        )
        .single();

      if (error) {
        showError(error.message || 'Could not save clinic settings.');
        return false;
      }

      if (data) {
        setSettings(data as ClinicSettings);
      }
      showSuccess('Saved');
      return true;
    } else {
      const { data, error } = await supabase
        .from('clinic_settings')
        .insert(payload)
        .select(
          'id, clinic_name, clinic_email, clinic_phone, clinic_address, slot_interval_minutes, booking_notice_hours, time_zone, created_at'
        )
        .single();

      if (error) {
        showError(error.message || 'Could not save clinic settings.');
        return false;
      }

      if (data) {
        setSettings(data as ClinicSettings);
      }
      showSuccess('Saved');
      return true;
    }
  };

  // 1. Unconfigured environment variables
  if (auth.status === 'unconfigured') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FBFD] p-6">
        <div className="w-full max-w-lg rounded-xl border border-[#12263A]/15 bg-white p-6">
          <h1 className="font-heading text-xl font-medium text-[#12263A]">
            Supabase connection required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5D70]">
            Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to your environment
            variables to enable admin authentication and database management.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70]"
          >
            Return to clinic site
          </Link>
        </div>
      </div>
    );
  }

  // 2. Loading session or admin check (never redirect before finishing!)
  if (auth.status === 'loading') {
    return (
      <div
        role="status"
        className="flex min-h-screen flex-col items-center justify-center bg-[#F8FBFD] p-6"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1B5E8C] border-t-transparent" />
        <p className="mt-3 text-sm text-[#4A5D70]">Checking clinic admin access...</p>
      </div>
    );
  }

  // 3. Not signed in
  if (auth.status === 'unauthenticated') {
    return <AdminLoginPage onSuccess={() => void auth.recheck()} />;
  }

  // 4. Signed in, but user.id is NOT in admin_users.user_id
  if (auth.status === 'unauthorized') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FBFD] p-6">
        <div
          role="alert"
          className="w-full max-w-md rounded-xl border border-[#12263A]/15 bg-white p-6 sm:p-8"
        >
          <h1 className="font-heading text-xl font-medium text-[#12263A]">
            Access restricted
          </h1>
          <p className="mt-2 text-base text-[#12263A]">
            You are signed in, but you are not authorized as an admin.
          </p>
          {auth.user?.email && (
            <p className="mt-2 text-sm text-[#4A5D70]">Signed in as {auth.user.email}</p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void auth.signOut()}
              className="inline-flex min-h-[44px] items-center rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70]"
            >
              Sign out
            </button>
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center rounded-md border border-[#12263A]/15 px-4 py-2 text-sm font-medium text-[#12263A] hover:bg-[#F8FBFD]"
            >
              Public website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 5. Auth check error
  if (auth.status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FBFD] p-6">
        <div
          role="alert"
          className="w-full max-w-md rounded-xl border border-[#12263A]/15 bg-white p-6"
        >
          <h1 className="font-heading text-xl font-medium text-[#12263A]">
            Could not verify access
          </h1>
          <p className="mt-2 text-sm text-[#4A5D70]">
            {auth.errorMessage || 'An unexpected error occurred.'}
          </p>
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => void auth.recheck()}
              className="inline-flex min-h-[44px] items-center rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70]"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => void auth.signOut()}
              className="inline-flex min-h-[44px] items-center rounded-md border border-[#12263A]/15 px-4 py-2 text-sm font-medium text-[#12263A]"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 6. Authorized Admin Dashboard
  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const clinicName = settings?.clinic_name || 'Dental Clinic';

  return (
    <AdminLayout
      clinicName={clinicName}
      userEmail={auth.user?.email}
      activeSection={activeSection}
      onSelectSection={handleNavigateSection}
      onSignOut={() => void auth.signOut()}
      pendingCount={pendingCount}
    >
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mb-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-[#0F766E]/25 bg-[#ECFDF5] text-[#0F766E]'
              : 'border-[#B91C1C]/25 bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="font-medium">{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {dataLoading ? (
        <div className="space-y-4" aria-label="Loading dashboard data">
          <div className="h-8 w-48 rounded bg-[#EAF3F8]" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-lg bg-white border border-[#12263A]/10" />
            ))}
          </div>
          <div className="h-64 rounded-lg bg-white border border-[#12263A]/10" />
        </div>
      ) : dataError ? (
        <div
          role="alert"
          className="rounded-lg border border-[#B91C1C]/25 bg-[#FEF2F2] p-6 text-[#991B1B]"
        >
          <p className="font-medium">{dataError}</p>
          <button
            type="button"
            onClick={() => void loadDashboardData()}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70]"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {activeSection === 'overview' && (
            <OverviewTab
              appointments={appointments}
              services={services}
              settings={settings}
              onNavigate={handleNavigateSection}
              onUpdateStatus={handleUpdateAppointmentStatus}
            />
          )}

          {activeSection === 'appointments' && (
            <AppointmentsTab
              appointments={appointments}
              services={services}
              settings={settings}
              onUpdateStatus={handleUpdateAppointmentStatus}
            />
          )}

          {activeSection === 'services' && (
            <ServicesTab
              services={services}
              onCreateService={handleCreateService}
              onUpdateService={handleUpdateService}
              onToggleActive={handleToggleServiceActive}
            />
          )}

          {activeSection === 'hours' && (
            <BusinessHoursTab
              businessHours={businessHours}
              onSaveHours={handleSaveBusinessHours}
            />
          )}

          {activeSection === 'blocked' && (
            <BlockedDatesTab
              blockedDates={blockedDates}
              onAddBlockedDate={handleAddBlockedDate}
              onRemoveBlockedDate={handleRemoveBlockedDate}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsTab settings={settings} onSaveSettings={handleSaveSettings} />
          )}
        </>
      )}
    </AdminLayout>
  );
}
