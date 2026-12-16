import { useRef, useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { formatCurrency, formatDuration } from '../../lib/availability';
import type { Service } from '../../types/database';
import { ConfirmDialog } from './ConfirmDialog';

interface ServicesTabProps {
  services: Service[];
  onCreateService: (payload: {
    name: string;
    description: string | null;
    duration_minutes: number;
    price: number;
    is_active: boolean;
  }) => Promise<boolean>;
  onUpdateService: (
    id: string,
    payload: {
      name: string;
      description: string | null;
      duration_minutes: number;
      price: number;
      is_active: boolean;
    }
  ) => Promise<boolean>;
  onToggleActive: (service: Service, nextActive: boolean) => Promise<void>;
}

interface ServiceFormErrors {
  name?: string;
  duration?: string;
  price?: string;
}

export function ServicesTab({
  services,
  onCreateService,
  onUpdateService,
  onToggleActive,
}: ServicesTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [price, setPrice] = useState('120');
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<ServiceFormErrors>({});
  const [saving, setSaving] = useState(false);

  const [deactivateTarget, setDeactivateTarget] = useState<Service | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const durationRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);

  const openCreateModal = () => {
    setEditingService(null);
    setName('');
    setDescription('');
    setDurationMinutes('45');
    setPrice('120');
    setIsActive(true);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (service: Service) => {
    setEditingService(service);
    setName(service.name);
    setDescription(service.description ?? '');
    setDurationMinutes(String(service.duration_minutes));
    setPrice(String(service.price));
    setIsActive(service.is_active);
    setErrors({});
    setModalOpen(true);
  };

  const validate = (): boolean => {
    const nextErrors: ServiceFormErrors = {};
    const parsedDuration = Number(durationMinutes);
    const parsedPrice = Number(price);

    if (name.trim().length < 2) {
      nextErrors.name = 'Please enter a service name.';
    }
    if (!Number.isInteger(parsedDuration) || parsedDuration < 5 || parsedDuration > 480) {
      nextErrors.duration = 'Duration must be between 5 and 480 minutes.';
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.price = 'Price must be zero or greater.';
    }

    setErrors(nextErrors);

    if (nextErrors.name) {
      nameRef.current?.focus();
      return false;
    }
    if (nextErrors.duration) {
      durationRef.current?.focus();
      return false;
    }
    if (nextErrors.price) {
      priceRef.current?.focus();
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      duration_minutes: Number(durationMinutes),
      price: Number(price),
      is_active: isActive,
    };

    const ok = editingService
      ? await onUpdateService(editingService.id, payload)
      : await onCreateService(payload);

    setSaving(false);
    if (ok) {
      setModalOpen(false);
    }
  };

  const handleToggleClick = async (service: Service) => {
    if (service.is_active) {
      setDeactivateTarget(service);
      return;
    }
    setTogglingId(service.id);
    await onToggleActive(service, true);
    setTogglingId(null);
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    setTogglingId(deactivateTarget.id);
    await onToggleActive(deactivateTarget, false);
    setTogglingId(null);
    setDeactivateTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-2xl font-medium tracking-tight text-[#12263A]">
            Services
          </h1>
          <p className="mt-1 text-sm text-[#4A5D70]">
            Active services appear on the public website and booking flow. Inactive services
            stay archived here.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add service</span>
        </button>
      </div>

      {services.length === 0 ? (
        <div className="rounded-lg border border-[#12263A]/10 bg-white p-8 text-center">
          <p className="text-base text-[#12263A]">No dental services added yet.</p>
          <p className="mt-1 text-sm text-[#4A5D70]">
            Add your first treatment so patients can request appointments online.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#1B5E8C] px-4 py-2 text-sm font-medium text-white hover:bg-[#154B70]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add first service</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#12263A]/10 bg-white">
          <ul className="divide-y divide-[#12263A]/10">
            {services.map((service) => (
              <li
                key={service.id}
                className={`flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center ${
                  !service.is_active ? 'bg-[#F8FBFD]' : ''
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-heading text-base font-medium text-[#12263A]">
                      {service.name}
                    </h2>
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${
                        service.is_active
                          ? 'border-[#0F766E]/30 bg-[#ECFDF5] text-[#0F766E]'
                          : 'border-[#12263A]/20 bg-[#F1F5F9] text-[#4A5D70]'
                      }`}
                    >
                      {service.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {service.description && (
                    <p className="max-w-2xl text-sm text-[#4A5D70]">{service.description}</p>
                  )}
                  <p className="text-sm font-medium text-[#12263A] tabular-nums">
                    {formatDuration(service.duration_minutes)}
                    <span aria-hidden="true" className="mx-2 text-[#4A5D70]">
                      ·
                    </span>
                    {formatCurrency(Number(service.price))}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(service)}
                    className="inline-flex min-h-[44px] items-center rounded-md border border-[#12263A]/20 bg-white px-3.5 py-2 text-sm font-medium text-[#12263A] hover:bg-[#EAF3F8]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === service.id}
                    onClick={() => void handleToggleClick(service)}
                    className={`inline-flex min-h-[44px] items-center rounded-md border px-3.5 py-2 text-sm font-medium transition-colors ${
                      service.is_active
                        ? 'border-[#B91C1C]/25 bg-white text-[#991B1B] hover:bg-[#FEF2F2]'
                        : 'border-[#1B5E8C]/30 bg-white text-[#1B5E8C] hover:bg-[#EAF3F8]'
                    }`}
                  >
                    {service.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#12263A]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#12263A]/15 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between gap-4 border-b border-[#12263A]/10 pb-4">
              <h2
                id="service-modal-title"
                className="font-heading text-lg font-medium text-[#12263A]"
              >
                {editingService ? 'Edit service' : 'Add dental service'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close service form"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#4A5D70] hover:bg-[#F8FBFD]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="service-name"
                  className="block text-sm font-medium text-[#12263A]"
                >
                  Service name <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  ref={nameRef}
                  id="service-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  aria-invalid={Boolean(errors.name)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-md border px-3.5 py-2 text-base text-[#12263A] ${
                    errors.name ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
                  }`}
                  placeholder="Routine dental checkup"
                />
                {errors.name && (
                  <p role="alert" className="mt-1 text-sm text-[#B91C1C]">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="service-description"
                  className="block text-sm font-medium text-[#12263A]"
                >
                  Description
                </label>
                <textarea
                  id="service-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#12263A]/20 px-3.5 py-2 text-base text-[#12263A]"
                  placeholder="Comprehensive oral examination and gentle treatment plan review."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="service-duration"
                    className="block text-sm font-medium text-[#12263A]"
                  >
                    Duration (minutes) <span className="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    ref={durationRef}
                    id="service-duration"
                    type="number"
                    min={5}
                    max={480}
                    step={5}
                    value={durationMinutes}
                    onChange={(e) => {
                      setDurationMinutes(e.target.value);
                      if (errors.duration) {
                        setErrors((prev) => ({ ...prev, duration: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(errors.duration)}
                    className={`mt-1.5 min-h-[44px] w-full rounded-md border px-3.5 py-2 text-base text-[#12263A] tabular-nums ${
                      errors.duration ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
                    }`}
                  />
                  {errors.duration && (
                    <p role="alert" className="mt-1 text-sm text-[#B91C1C]">
                      {errors.duration}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="service-price"
                    className="block text-sm font-medium text-[#12263A]"
                  >
                    Price (USD) <span className="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    ref={priceRef}
                    id="service-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      if (errors.price) {
                        setErrors((prev) => ({ ...prev, price: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(errors.price)}
                    className={`mt-1.5 min-h-[44px] w-full rounded-md border px-3.5 py-2 text-base text-[#12263A] tabular-nums ${
                      errors.price ? 'border-[#B91C1C]' : 'border-[#12263A]/20'
                    }`}
                  />
                  {errors.price && (
                    <p role="alert" className="mt-1 text-sm text-[#B91C1C]">
                      {errors.price}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <input
                  id="service-active"
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-5 w-5 rounded border-[#12263A]/30 accent-[#1B5E8C]"
                />
                <label htmlFor="service-active" className="text-sm text-[#12263A]">
                  Visible for online booking
                </label>
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-[#12263A]/10 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#12263A]/15 px-4 py-2 text-sm font-medium text-[#12263A] hover:bg-[#F8FBFD]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#1B5E8C] px-5 py-2 text-sm font-medium text-white hover:bg-[#154B70] disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : editingService
                    ? 'Save changes'
                    : 'Create service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title="Deactivate this service?"
        description={
          deactivateTarget
            ? `Deactivating "${deactivateTarget.name}" hides it from new online bookings while preserving past appointment records.`
            : ''
        }
        confirmLabel="Deactivate service"
        cancelLabel="Keep active"
        destructive
        busy={Boolean(deactivateTarget && togglingId === deactivateTarget.id)}
        onConfirm={() => void handleConfirmDeactivate()}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
