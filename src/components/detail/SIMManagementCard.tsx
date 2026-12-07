import { AlertCircle, Shield, Smartphone } from 'lucide-react';
import { BatteryPack } from '../../types/battery';
import { formatDateIST, formatDateTimeIST, getSimStatus } from '../../utils/formatters';
import { SimStatusBadge } from '../common/StatusBadge';

interface SIMManagementCardProps {
  battery: BatteryPack;
  simWarningDays: number;
}

export function SIMManagementCard({ battery, simWarningDays }: SIMManagementCardProps) {
  const { sim } = battery;
  const simStatus = getSimStatus(sim.daysRemaining, simWarningDays);
  const dataPct = Math.min(100, Math.round((sim.dataUsedMb / sim.dataLimitMb) * 100));

  return (
    <div className="nmc-panel rounded-xl p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[#60A5FA]" />
          <h4 className="text-[13px] font-semibold text-white">SIM Management</h4>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#356AE6]/20 text-[#93C5FD] text-[10px] font-semibold">
            <Shield className="w-2.5 h-2.5" />
            Admin Only
          </span>
        </div>
        <span className="text-[11px] text-slate-500 tabular-nums">
          Updated {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-start gap-2 text-xs text-amber-200">
        <AlertCircle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-100">Carrier API Integration Pending:</span>{' '}
          Displayed SIM validity, balance, and data usage are illustrative sample records until
          carrier M2M API integration is completed.
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-slate-500">SIM Status</div>
          <div className="mt-1">
            <SimStatusBadge status={simStatus} daysRemaining={sim.daysRemaining} />
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-slate-500">Carrier &amp; ICCID</div>
          <div className="font-semibold text-white mt-0.5">{sim.carrier}</div>
          <div className="text-[10.5px] font-mono text-slate-500 truncate" title={sim.iccid}>
            {sim.iccid}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-slate-500">Balance / Validity</div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            ₹{sim.balanceInr} · {sim.validityDays}d plan
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            {sim.daysRemaining} days remaining
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-slate-500">Last Recharge Date</div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            {formatDateIST(sim.rechargeDateIso)}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-slate-500">Expiry Date</div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            {formatDateIST(sim.expiryDateIso)}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-slate-500">Data Used This Month</div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            {sim.dataUsedMb} MB / {sim.dataLimitMb} MB
          </div>
          <div className="mt-1.5 h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <div className="h-full bg-[#356AE6] rounded-full" style={{ width: `${dataPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
