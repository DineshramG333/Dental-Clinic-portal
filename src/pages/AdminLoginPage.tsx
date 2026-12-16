import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AdminLoginPageProps {
  onSuccess?: () => void;
}

export function AdminLoginPage({ onSuccess }: AdminLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setEmailError(null);
    setPasswordError(null);

    const trimmedEmail = email.trim();
    let hasError = false;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      emailRef.current?.focus();
      hasError = true;
    }

    if (!password) {
      setPasswordError('Please enter your password.');
      if (!hasError) {
        passwordRef.current?.focus();
      }
      hasError = true;
    }

    if (hasError) return;

    if (!supabase) {
      setAuthError('Supabase connection is not configured.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    setSubmitting(false);

    if (error) {
      setAuthError(error.message || 'Sign in failed. Please check your credentials.');
      return;
    }

    onSuccess?.();
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8FBFD] px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#1B5E8C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to clinic website
        </Link>

        <div className="mt-4 rounded-xl border border-[#12263A]/10 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3F8] text-[#1B5E8C]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-medium text-[#12263A]">
                Clinic admin sign in
              </h1>
              <p className="text-sm text-[#4A5D70]">
                Sign in to manage appointments, services, and hours.
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-[#B91C1C]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-[#12263A]"
              >
                Email address
              </label>
              <input
                ref={emailRef}
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(null);
                }}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'admin-email-error' : undefined}
                className={`mt-1.5 block min-h-[44px] w-full rounded-md border bg-white px-3.5 py-2.5 text-base text-[#12263A] ${
                  emailError
                    ? 'border-[#B91C1C]'
                    : 'border-[#12263A]/20 focus:border-[#1B5E8C]'
                }`}
                placeholder="manager@clinic.com"
              />
              {emailError && (
                <p id="admin-email-error" role="alert" className="mt-1.5 text-sm text-[#B91C1C]">
                  {emailError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#12263A]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={passwordRef}
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? 'admin-password-error' : undefined}
                  className={`block min-h-[44px] w-full rounded-md border bg-white py-2.5 pr-12 pl-3.5 text-base text-[#12263A] ${
                    passwordError
                      ? 'border-[#B91C1C]'
                      : 'border-[#12263A]/20 focus:border-[#1B5E8C]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#4A5D70] hover:text-[#12263A]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {passwordError && (
                <p
                  id="admin-password-error"
                  role="alert"
                  className="mt-1.5 text-sm text-[#B91C1C]"
                >
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-md bg-[#1B5E8C] px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-[#154B70] disabled:cursor-wait disabled:opacity-70"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
