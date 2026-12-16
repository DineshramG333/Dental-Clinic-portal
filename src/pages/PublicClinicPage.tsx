import { useState } from 'react';
import { AboutSection } from '../components/public/AboutSection';
import { BookingSection } from '../components/public/BookingSection';
import { ClinicInfoBand } from '../components/public/ClinicInfoBand';
import { Footer } from '../components/public/Footer';
import { HeroSection } from '../components/public/HeroSection';
import { Navbar } from '../components/public/Navbar';
import { ServicesSection } from '../components/public/ServicesSection';
import { useClinicData } from '../hooks/useClinicData';
import type { Service } from '../types/database';

export function PublicClinicPage() {
  const clinic = useClinicData();
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [stepTrigger, setStepTrigger] = useState(0);

  const clinicName = clinic.settings?.clinic_name || 'Harbourview Dental Clinic';

  const scrollToBooking = () => {
    const el = document.getElementById('book');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectServiceFromList = (service: Service) => {
    setSelectedServiceId(service.id);
    setStepTrigger((n) => n + 1);
    scrollToBooking();
  };

  return (
    <div className="min-h-screen bg-[#F8FBFD] text-[#12263A]">
      <Navbar clinicName={clinicName} onBookClick={scrollToBooking} />

      <main>
        <HeroSection
          clinicName={clinicName}
          clinicPhone={clinic.settings?.clinic_phone}
          onBookClick={scrollToBooking}
        />

        <ServicesSection
          loading={clinic.loading}
          services={clinic.services}
          dataError={clinic.dataError}
          setupIssue={clinic.setupIssue}
          selectedServiceId={selectedServiceId}
          onSelectService={handleSelectServiceFromList}
          onRetry={clinic.refreshAll}
        />

        <AboutSection />

        <ClinicInfoBand
          settings={clinic.settings}
          businessHours={clinic.businessHours}
          loading={clinic.loading}
        />

        <BookingSection
          loading={clinic.loading}
          services={clinic.services}
          settings={clinic.settings}
          businessHours={clinic.businessHours}
          blockedDates={clinic.blockedDates}
          bookedSlots={clinic.bookedSlots}
          slotsLoading={clinic.slotsLoading}
          slotsError={clinic.slotsError}
          setupIssue={clinic.setupIssue}
          selectedServiceId={selectedServiceId}
          onSelectServiceId={setSelectedServiceId}
          onRefreshAll={clinic.refreshAll}
          onRefreshSlots={clinic.refreshSlots}
          stepTrigger={stepTrigger}
        />
      </main>

      <Footer settings={clinic.settings} />
    </div>
  );
}
