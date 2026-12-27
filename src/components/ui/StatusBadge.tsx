import { cn } from "@/lib/utils";
import type { DebtStatus, PaymentStatus } from "@/lib/types";

type StatusValue = DebtStatus | PaymentStatus;

const STATUS_MAP: Record<StatusValue, { label: string; className: string }> = {
  PAID: {
    label: "Paid",
    className: "bg-paid-soft text-paid-deep",
  },
  APPROVED: {
    label: "Approved",
    className: "bg-paid-soft text-paid-deep",
  },
  PARTIAL: {
    label: "Partial",
    className: "bg-surface-cream text-ink",
  },
  PENDING_REVIEW: {
    label: "Pending Review",
    className: "bg-pending-soft text-pending",
  },
  PENDING: {
    label: "Pending",
    className: "bg-pending-soft text-pending",
  },
  UNPAID: {
    label: "Unpaid",
    className: "bg-rejected-soft text-rejected",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-rejected-soft text-rejected",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: StatusValue;
  className?: string;
}) {
  const info = STATUS_MAP[status] || STATUS_MAP.UNPAID;
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold leading-none whitespace-nowrap",
        info.className,
        className
      )}
    >
      {info.label}
    </span>
  );
}
