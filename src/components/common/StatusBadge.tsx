import { AlertTriangle } from 'lucide-react';
import { BatteryStatus, SimStatus } from '../../types/battery';
import { STATUS_HEX, STATUS_META } from '../../utils/formatters';

interface StatusBadgeProps {
  status: BatteryStatus;
  size?: 'sm' | 'md';
  variant?: 'pill' | 'inline';
  showTooltip?: boolean;
}

export function StatusBadge({
  status,
  size = 'sm',
  variant = 'pill',
  showTooltip = true,
}: StatusBadgeProps) {
  const meta = STATUS_META[status];
  const hex = STATUS_HEX[status];

  if (variant === 'inline') {
    return (
      <span
        title={showTooltip ? meta.description : undefined}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#101B2D] whitespace-nowrap"
      >
        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: hex }} />
        <span>{meta.label}</span>
      </span>
    );
  }

  const padding = size === 'sm' ? 'px-2 py-0.5 text-[11.5px]' : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      title={showTooltip ? meta.description : undefined}
      className={`inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap ${padding} ${meta.badgeBg} ${meta.badgeText}`}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: hex }} />
      {meta.label}
    </span>
  );
}

interface SimStatusBadgeProps {
  status: SimStatus;
  daysRemaining: number;
}

export function SimStatusBadge({ status, daysRemaining }: SimStatusBadgeProps) {
  if (status === 'expired') {
    return (
      <span
        title="SIM plan expired — recharge required"
        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-medium bg-red-50 text-red-700 whitespace-nowrap tabular-nums"
      >
        <AlertTriangle className="w-3 h-3 text-[#EF4444] shrink-0" />
        Expired
      </span>
    );
  }
  if (status === 'due_soon') {
    return (
      <span
        title="SIM recharge due within warning window"
        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-medium bg-amber-50 text-amber-800 whitespace-nowrap tabular-nums"
      >
        <AlertTriangle className="w-3 h-3 text-[#F59E0B] shrink-0" />
        {daysRemaining}d left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#536278] whitespace-nowrap tabular-nums">
      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
      {daysRemaining}d left
    </span>
  );
}
