import { BatteryStatus, SimStatus } from '../../types/battery';
import { STATUS_META } from '../../utils/formatters';

interface StatusBadgeProps {
  status: BatteryStatus;
  size?: 'sm' | 'md';
  showTooltip?: boolean;
}

export function StatusBadge({
  status,
  size = 'sm',
  showTooltip = true,
}: StatusBadgeProps) {
  const meta = STATUS_META[status];
  const padding = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span
      title={showTooltip ? meta.description : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full font-medium border whitespace-nowrap ${padding} ${meta.badgeBg} ${meta.badgeText} ${meta.borderColor}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotColor}`} />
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
      <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
        Expired
      </span>
    );
  }
  if (status === 'due_soon') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Due ({daysRemaining}d)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      Active ({daysRemaining}d)
    </span>
  );
}
