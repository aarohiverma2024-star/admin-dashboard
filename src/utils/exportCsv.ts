import { BatteryPack } from '../types/battery';
import {
  formatDateIST,
  formatDateTimeIST,
  getEffectiveStatus,
  getSimStatus,
} from './formatters';

export function exportBatteriesToCsv(
  batteries: BatteryPack[],
  lowThresholdPct: number,
  simWarningDays: number,
  filename = 'nmc-battery-fleet-export.csv'
): void {
  const headers = [
    'Battery ID',
    'Nickname',
    'Status',
    'Customer Name',
    'Customer Email',
    'SOC (%)',
    'Terminal Voltage (V)',
    'Current (A)',
    'Location',
    'Last Trip (km)',
    'Lifetime Odometer (km)',
    'SIM Status',
    'SIM Days Remaining',
    'SIM Expiry (DD-MM-YYYY)',
    'Last Seen (IST)',
  ];

  const rows = batteries.map((b) => {
    const status = getEffectiveStatus(b, lowThresholdPct);
    const simStatus = getSimStatus(b.sim.daysRemaining, simWarningDays);
    return [
      b.id,
      b.nickname,
      status,
      b.customerName ?? 'Unassigned',
      b.customerEmail ?? '',
      b.soc.toString(),
      b.terminalVoltage.toFixed(1),
      b.current.toFixed(1),
      `${b.location.hubName}, ${b.location.city}`,
      b.odometer.lastTripDistanceKm.toFixed(1),
      b.odometer.lifetimeOdometerKm.toFixed(1),
      simStatus,
      b.sim.daysRemaining.toString(),
      formatDateIST(b.sim.expiryDateIso),
      formatDateTimeIST(b.lastSeenIso),
    ];
  });

  const escapeCsv = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
