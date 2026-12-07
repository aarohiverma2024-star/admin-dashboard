import { LucideIcon } from 'lucide-react';
import { formatTimeIST } from '../../utils/formatters';

export type KPIAccent = 'brand' | 'green' | 'blue' | 'red' | 'amber';

interface KPICardProps {
  label: string;
  value: number | string;
  description: string;
  subBadge?: string;
  icon: LucideIcon;
  accent: KPIAccent;
  lastUpdatedIso: string;
  onClick?: () => void;
}

const ACCENT_STYLES: Record<
  KPIAccent,
  { iconBg: string; iconText: string; badgeBg: string; badgeText: string; hoverBorder: string }
> = {
  brand: {
    iconBg: 'bg-[#EFF4FF]',
    iconText: 'text-[#356AE6]',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-600',
    hoverBorder: 'hover:border-[#356AE6]/40',
  },
  green: {
    iconBg: 'bg-emerald-50',
    iconText: 'text-emerald-600',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    hoverBorder: 'hover:border-emerald-300',
  },
  blue: {
    iconBg: 'bg-blue-50',
    iconText: 'text-[#356AE6]',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-[#2958C7]',
    hoverBorder: 'hover:border-blue-300',
  },
  red: {
    iconBg: 'bg-red-50',
    iconText: 'text-red-600',
    badgeBg: 'bg-red-50',
    badgeText: 'text-red-700',
    hoverBorder: 'hover:border-red-300',
  },
  amber: {
    iconBg: 'bg-amber-50',
    iconText: 'text-amber-600',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-700',
    hoverBorder: 'hover:border-amber-300',
  },
};

export function KPICard({
  label,
  value,
  description,
  subBadge,
  icon: Icon,
  accent,
  lastUpdatedIso,
  onClick,
}: KPICardProps) {
  const styles = ACCENT_STYLES[accent];
  const interactive = Boolean(onClick);

  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (interactive && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick?.();
        }
      }}
      className={`bg-white border border-[#E4E9F1] rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all flex flex-col justify-between ${
        interactive ? `cursor-pointer ${styles.hoverBorder} hover:shadow-sm` : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-medium text-[#5B6B82]">{label}</span>
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${styles.iconBg} ${styles.iconText}`}
        >
          <Icon className="w-[18px] h-[18px]" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
        <span className="text-[28px] font-bold text-[#172338] tracking-tight leading-none tabular-nums">
          {value}
        </span>
        {subBadge && (
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${styles.badgeBg} ${styles.badgeText}`}
          >
            {subBadge}
          </span>
        )}
      </div>

      <div className="mt-2.5 pt-2.5 border-t border-[#F1F4F9] flex items-center justify-between gap-2 text-[11.5px]">
        <span className="text-[#5B6B82] truncate">{description}</span>
        <span className="text-[#8795A8] shrink-0 tabular-nums" title="Last updated">
          {formatTimeIST(lastUpdatedIso)}
        </span>
      </div>
    </div>
  );
}
