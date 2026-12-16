import { ArrowRight } from 'lucide-react';
import { formatCurrency, formatDuration } from '../../lib/availability';
import type { SetupIssue } from '../../lib/dbErrors';
import type { Service } from '../../types/database';
import { SetupBanner } from '../SetupBanner';

interface ServicesSectionProps {
  loading: boolean;
  services: Service[];
  dataError: string | null;
  setupIssue: SetupIssue | null;
  selectedServiceId: string | null;
  onSelectService: (service: Service) => void;
  onRetry: () => void;
}

export function ServicesSection({
  loading,
  services,
  dataError,
  setupIssue,
  selectedServiceId,
  onSelectService,
  onRetry,
}: ServicesSectionProps) {
  return (
    <section
      id="services"
      className="border-b border-[#12263A]/10 bg-[#F8FBFD] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-heading text-2xl font-medium tracking-tight text-[#12263A] sm:text-3xl">
              Dental treatments &amp; visits
            </h2>
            <p className="mt-2 max-w-2xl text-base text-[#4A5D70]">
              Routine visits are listed first. Select any treatment to check open times.
            </p>
          </div>
          <p className="text-sm text-[#4A5D70]">Durations and fees shown upfront</p>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid gap-x-10 gap-y-4 md:grid-cols-2" aria-label="Loading treatments">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-4 border-b border-[#12263A]/10 py-5"
                >
                  <div className="w-2/3 space-y-2">
                    <div className="h-5 w-44 rounded bg-[#EAF3F8]" />
                    <div className="h-4 w-full rounded bg-[#EAF3F8]" />
                  </div>
                  <div className="h-5 w-20 rounded bg-[#EAF3F8]" />
                </div>
              ))}
            </div>
          ) : setupIssue ? (
            <SetupBanner issue={setupIssue} onRetry={onRetry} />
          ) : dataError ? (
            <div
              role="alert"
              className="rounded-lg border border-[#12263A]/15 bg-white p-6 text-[#12263A]"
            >
              <p className="text-base font-medium">{dataError}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70]"
              >
                Try again
              </button>
            </div>
          ) : services.length === 0 ? (
            <div className="rounded-lg border border-[#12263A]/10 bg-white p-6 text-[#4A5D70]">
              <p className="text-base">
                No treatments are currently listed for online requests. Please call the clinic
                to schedule your visit.
              </p>
            </div>
          ) : (
            <div className="grid gap-x-12 md:grid-cols-2">
              {services.map((service) => {
                const isSelected = selectedServiceId === service.id;
                return (
                  <div
                    key={service.id}
                    className={`flex flex-col justify-between gap-4 border-b border-[#12263A]/10 py-5 transition-colors sm:flex-row sm:items-start ${
                      isSelected ? 'bg-[#EAF3F8]/60 -mx-3 px-3 rounded-md' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <h3 className="font-heading text-lg font-medium text-[#12263A]">
                          {service.name}
                        </h3>
                        <div className="flex items-center gap-3 text-sm font-medium text-[#12263A] tabular-nums sm:hidden">
                          <span>{formatDuration(service.duration_minutes)}</span>
                          <span aria-hidden="true" className="text-[#4A5D70]">
                            ·
                          </span>
                          <span>{formatCurrency(Number(service.price))}</span>
                        </div>
                      </div>
                      {service.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D70]">
                          {service.description}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-5 sm:flex-col sm:items-end sm:gap-2">
                      <div className="hidden items-center gap-2.5 text-sm font-medium text-[#12263A] tabular-nums sm:flex">
                        <span className="text-[#4A5D70]">
                          {formatDuration(service.duration_minutes)}
                        </span>
                        <span aria-hidden="true" className="text-[#4A5D70]/50">
                          ·
                        </span>
                        <span>{formatCurrency(Number(service.price))}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectService(service)}
                        aria-pressed={isSelected}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-[#1B5E8C] text-white'
                            : 'border border-[#1B5E8C]/30 bg-white text-[#1B5E8C] hover:bg-[#EAF3F8]'
                        }`}
                      >
                        <span>{isSelected ? 'Selected' : 'Select'}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
