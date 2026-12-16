import { Link } from 'react-router-dom';
import type { ClinicSettings } from '../../types/database';

interface FooterProps {
  settings: ClinicSettings | null;
}

export function Footer({ settings }: FooterProps) {
  const clinicName = settings?.clinic_name || 'Dental Clinic';

  return (
    <footer className="border-t border-[#12263A]/10 bg-[#F8FBFD] py-10">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="space-y-1">
          <p className="font-heading text-base font-medium text-[#12263A]">{clinicName}</p>
          {settings?.clinic_address && (
            <p className="text-sm text-[#4A5D70]">{settings.clinic_address}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#4A5D70]">
            {settings?.clinic_phone && (
              <a
                href={`tel:${settings.clinic_phone.replace(/[^\d+]/g, '')}`}
                className="hover:text-[#12263A] tabular-nums"
              >
                {settings.clinic_phone}
              </a>
            )}
            {settings?.clinic_email && (
              <a href={`mailto:${settings.clinic_email}`} className="hover:text-[#12263A]">
                {settings.clinic_email}
              </a>
            )}
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#4A5D70]"
        >
          <a href="#services" className="py-1 hover:text-[#12263A]">
            Services
          </a>
          <a href="#first-visit" className="py-1 hover:text-[#12263A]">
            First Visit
          </a>
          <a href="#book" className="py-1 hover:text-[#12263A]">
            Book Visit
          </a>
          <Link to="/admin" className="py-1 text-[#1B5E8C] hover:underline">
            Admin sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
