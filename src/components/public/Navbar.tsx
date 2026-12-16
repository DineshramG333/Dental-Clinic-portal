import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  clinicName: string;
  onBookClick: () => void;
}

export function Navbar({ clinicName, onBookClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleMobileLink = () => {
    setMobileOpen(false);
  };

  const handleMobileBook = () => {
    setMobileOpen(false);
    onBookClick();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#12263A]/10 bg-[#F8FBFD]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="font-heading min-w-0 truncate text-lg font-medium tracking-tight text-[#12263A] whitespace-nowrap"
        >
          {clinicName}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm text-[#4A5D70] md:flex"
        >
          <a
            href="#services"
            className="whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#12263A] hover:underline underline-offset-4"
          >
            Services
          </a>
          <a
            href="#first-visit"
            className="whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#12263A] hover:underline underline-offset-4"
          >
            First Visit
          </a>
          <a
            href="#hours-location"
            className="whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#12263A] hover:underline underline-offset-4"
          >
            Hours &amp; Location
          </a>
          <Link
            to="/admin"
            className="whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#12263A] hover:underline underline-offset-4"
          >
            Staff Portal
          </Link>
        </nav>

        {/* Zone 3: Single primary action + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBookClick}
            className="hidden min-h-[44px] items-center justify-center rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#154B70] whitespace-nowrap shrink-0 sm:inline-flex"
          >
            Book your appointment
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#12263A]/15 text-[#12263A] hover:bg-[#EAF3F8] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#12263A]/10 bg-[#F8FBFD] px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <a
              href="#services"
              onClick={handleMobileLink}
              className="flex min-h-[44px] items-center rounded-md px-3 text-base text-[#12263A] hover:bg-[#EAF3F8]"
            >
              Services
            </a>
            <a
              href="#first-visit"
              onClick={handleMobileLink}
              className="flex min-h-[44px] items-center rounded-md px-3 text-base text-[#12263A] hover:bg-[#EAF3F8]"
            >
              First Visit
            </a>
            <a
              href="#hours-location"
              onClick={handleMobileLink}
              className="flex min-h-[44px] items-center rounded-md px-3 text-base text-[#12263A] hover:bg-[#EAF3F8]"
            >
              Hours &amp; Location
            </a>
            <Link
              to="/admin"
              onClick={handleMobileLink}
              className="flex min-h-[44px] items-center rounded-md px-3 text-base text-[#4A5D70] hover:bg-[#EAF3F8]"
            >
              Staff Portal
            </Link>
            <button
              type="button"
              onClick={handleMobileBook}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#1B5E8C] px-4 py-2.5 text-base font-medium text-white hover:bg-[#154B70]"
            >
              Book your appointment
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
