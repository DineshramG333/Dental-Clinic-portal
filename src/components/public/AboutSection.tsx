import { CLINIC_MEDIA } from '../../config/media';
import { ClinicImage } from '../ClinicImage';

const FIRST_VISIT_STEPS = [
  {
    number: '01.',
    title: 'Calm arrival and conversation',
    body: 'Check in at a quiet reception area and share any questions, sensitivities, or past concerns before entering the treatment room.',
  },
  {
    number: '02.',
    title: 'Clear, unhurried checkup',
    body: 'Your dentist walks through every step of your examination at your pace and explains findings in plain, everyday terms.',
  },
  {
    number: '03.',
    title: 'Practical care plan',
    body: 'Receive transparent timing, treatment options, and fee details so you can decide what works best for you without pressure.',
  },
] as const;

export function AboutSection() {
  return (
    <section
      id="first-visit"
      className="border-b border-[#12263A]/10 bg-[#F8FBFD] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
          <ClinicImage
            src={CLINIC_MEDIA.consultation.src}
            alt={CLINIC_MEDIA.consultation.alt}
            aspectClassName="aspect-[4/3]"
            className="rounded-xl border border-[#12263A]/10"
          />
          <ClinicImage
            src={CLINIC_MEDIA.reception.src}
            alt={CLINIC_MEDIA.reception.alt}
            aspectClassName="aspect-[4/3] sm:block lg:hidden"
            className="rounded-xl border border-[#12263A]/10"
          />
        </div>

        <div className="lg:col-span-6">
          <h2 className="font-heading text-2xl font-medium tracking-tight text-[#12263A] sm:text-3xl">
            What to expect on your first visit
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#4A5D70]">
            A visit to the dentist should feel predictable and calm. Here is how we approach
            every appointment.
          </p>

          <ol className="mt-8 divide-y divide-[#12263A]/10 border-t border-b border-[#12263A]/10">
            {FIRST_VISIT_STEPS.map((step) => (
              <li key={step.number} className="py-5">
                <h3 className="font-heading text-base font-medium text-[#12263A] sm:text-lg">
                  <span className="mr-2 text-[#1B5E8C] tabular-nums">{step.number}</span>
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A5D70] sm:text-base">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
