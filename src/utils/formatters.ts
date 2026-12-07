import { BatteryPack, BatteryStatus, SimStatus } from '../types/battery';

/**
 * Format an ISO timestamp in DD-MM-YYYY (IST, UTC+5:30).
 */
export function formatDateIST(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);

  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  return `${day}-${month}-${year}`;
}

/**
 * Format an ISO timestamp in 24-hour HH:mm IST format.
 */
export function formatTimeIST(iso: string, includeSeconds = false): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
    hour12: false,
  }).format(date);
  return `${timeStr} IST`;
}

/**
 * Combined DD-MM-YYYY, HH:mm IST
 */
export function formatDateTimeIST(iso: string): string {
  return `${formatDateIST(iso)}, ${formatTimeIST(iso)}`;
}

/**
 * Relative time label against a reference "now" timestamp so demo data stays consistent.
 */
export function formatRelativeTime(iso: string, referenceNowIso: string): string {
  const diffMs = new Date(referenceNowIso).getTime() - new Date(iso).getTime();
  const diffMins = Math.max(0, Math.round(diffMs / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  const remMins = diffMins % 60;
  if (diffHours < 24) {
    return remMins > 0 ? `${diffHours}h ${remMins}m ago` : `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

/**
 * Derive effective status applying the configurable low-battery threshold
 * and the 10-minute offline rule.
 */
export function getEffectiveStatus(
  battery: BatteryPack,
  lowThresholdPct: number
): BatteryStatus {
  if (battery.rawStatus === 'offline') return 'offline';
  if (battery.rawStatus === 'fault') return 'fault';
  if (battery.soc < lowThresholdPct && battery.rawStatus !== 'charging') {
    return 'low';
  }
  return battery.rawStatus;
}

export function getSimStatus(daysRemaining: number, warningDays: number): SimStatus {
  if (daysRemaining <= 0) return 'expired';
  if (daysRemaining <= warningDays) return 'due_soon';
  return 'active';
}

export function formatCurrent(current: number): string {
  const sign = current > 0 ? '+' : '';
  return `${sign}${current.toFixed(1)} A`;
}

export function formatVoltage(voltage: number): string {
  return `${voltage.toFixed(1)} V`;
}

export function formatKm(km: number): string {
  return `${km.toLocaleString('en-IN', { maximumFractionDigits: 1 })} km`;
}

export const STATUS_HEX: Record<BatteryStatus, string> = {
  charging: '#10B981',
  discharging: '#3B82F6',
  idle: '#94A3B8',
  low: '#F59E0B',
  fault: '#EF4444',
  offline: '#64748B',
};

export const STATUS_META: Record<
  BatteryStatus,
  {
    label: string;
    description: string;
    badgeBg: string;
    badgeText: string;
    dotColor: string;
    borderColor: string;
  }
> = {
  charging: {
    label: 'Charging',
    description: 'Charge current is flowing into the pack',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-300',
    dotColor: 'bg-[#10B981]',
    borderColor: 'border-emerald-500/25',
  },
  discharging: {
    label: 'Discharging',
    description: 'Current is flowing out of the pack',
    badgeBg: 'bg-blue-500/15',
    badgeText: 'text-blue-300',
    dotColor: 'bg-[#3B82F6]',
    borderColor: 'border-blue-500/25',
  },
  idle: {
    label: 'Idle',
    description: 'No significant current, vehicle not moving',
    badgeBg: 'bg-slate-500/15',
    badgeText: 'text-slate-300',
    dotColor: 'bg-[#94A3B8]',
    borderColor: 'border-slate-500/25',
  },
  low: {
    label: 'Low',
    description: 'Battery percentage below configured threshold',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-300',
    dotColor: 'bg-[#F59E0B]',
    borderColor: 'border-amber-500/25',
  },
  fault: {
    label: 'Fault',
    description: 'BMS or sensor fault reported',
    badgeBg: 'bg-red-500/15',
    badgeText: 'text-red-300',
    dotColor: 'bg-[#EF4444]',
    borderColor: 'border-red-500/25',
  },
  offline: {
    label: 'Offline',
    description: 'No report for 10 minutes or more',
    badgeBg: 'bg-slate-600/20',
    badgeText: 'text-slate-400',
    dotColor: 'bg-[#64748B]',
    borderColor: 'border-slate-600/30',
  },
};
