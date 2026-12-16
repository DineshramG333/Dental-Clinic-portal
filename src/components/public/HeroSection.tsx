import { Phone } from 'lucide-react';
import { CLINIC_MEDIA } from '../../config/media';
import { ClinicImage } from '../ClinicImage';

interface HeroSectionProps {
  clinicName: string;
  clinicPhone?: string | null;
  onBookClick: () => void;
}

export function HeroSection({ clinicName, clinicPhone, onBookClick }: HeroSectionProps) {
  const cleanPhoneHref = clinicPhone ? `tel:${clinicPhone.replace(/[^\d+]/g, '')}` : null;

  return (
    <section
      id="top"
      className="border-b border-[#12263A]/10 bg-[#F8FBFD] py-10 sm:py-14 lg:py-20"
    >
      <div className="mx-auto grid max-w-6xl items-stretch gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-sm font-medium text-[#1B5E8C]">{clinicName}</p>
          <h1 className="font-heading mt-3 text-[2rem] leading-[1.15] font-medium tracking-tight text-[#12263A] sm:text-[2.6rem] lg:text-[3.1rem]">
            Calm, unhurried dental care built around your comfort
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4A5D70] sm:text-lg">
            Routine checkups, gentle cleanings, and restorative treatments explained in
            plain language. Choose a treatment and request an appointment time online.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <button
              type="button"
              onClick={onBookClick}
              className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-[#1B5E8C] px-6 py-3 text-base font-medium text-white transition-colors hover:bg-[#154B70] whitespace-nowrap shrink-0"
            >
              Book your appointment
            </button>

            {clinicPhone && cleanPhoneHref && (
              <a
                href={cleanPhoneHref}
                className="inline-flex min-h-[44px] items-center gap-2 text-base font-medium text-[#12263A] transition-colors hover:text-[#1B5E8C] tabular-nums"
              >
                <Phone className="h-4 w-4 text-[#1B5E8C]" aria-hidden="true" />
                <span>{clinicPhone}</span>
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <ClinicImage
            src={CLINIC_MEDIA.heroSuite.src}
            alt={CLINIC_MEDIA.heroSuite.alt}
            loading="eager"
            aspectClassName="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[380px]"
            className="rounded-xl border border-[#12263A]/10"
          />
        </div>
      </div>
    </section>
  );
}
