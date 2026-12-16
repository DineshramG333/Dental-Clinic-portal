import heroDentalSuite from '../assets/images/hero_dental_suite_1797401280081.jpg';
import aboutConsultation from '../assets/images/about_consultation_1797401281243.jpg';
import clinicReception from '../assets/images/clinic_reception_1797401281451.jpg';

export interface MediaAsset {
  src: string;
  alt: string;
}

export const CLINIC_MEDIA = {
  heroSuite: {
    src: heroDentalSuite,
    alt: 'Bright modern dental treatment room with natural daylight and calm slate-blue cabinetry',
  },
  consultation: {
    src: aboutConsultation,
    alt: 'Dentist having a calm, reassuring consultation with a relaxed patient in a sunlit office',
  },
  reception: {
    src: clinicReception,
    alt: 'Serene dental clinic reception and patient lounge with oak seating and natural daylight',
  },
} as const satisfies Record<string, MediaAsset>;
