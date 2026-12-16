import type { AppointmentStatus } from '../../types/database';

interface StatusBadgeProps {
  status: AppointmentStatus;
}

const STATUS_STYLES: Record<AppointmentStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending',
    className: 'border-[#D97706]/30 bg-[#FFFBEB] text-[#92400E]',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'border-[#1B5E8C]/30 bg-[#EAF3F8] text-[#1B5E8C]',
  },
  completed: {
    label: 'Completed',
    className: 'border-[#0F766E]/30 bg-[#ECFDF5] text-[#0F766E]',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'border-[#B91C1C]/25 bg-[#FEF2F2] text-[#991B1B]',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.pending;
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${style.className}`}
    >
      {style.label}
    </span>
  );
}
