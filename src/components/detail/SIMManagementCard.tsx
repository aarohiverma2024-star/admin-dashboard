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
    <div className="bg-white border border-[#E4E9F1] rounded-xl p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[#356AE6]" />
          <h4 className="text-sm font-semibold text-[#172338]">SIM Management</h4>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF4FF] text-[#2958C7] text-[10px] font-semibold">
            <Shield className="w-2.5 h-2.5" />
            Admin Only
          </span>
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      {/* Pending Carrier API Banner */}
      <div className="p-2.5 rounded-lg bg-amber-50/80 border border-amber-200/80 flex items-start gap-2 text-xs text-amber-900">
        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Carrier API Integration Pending:</span> Displayed SIM
          validity, balance, and data usage are illustrative sample records until live carrier API
          integration is completed.
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#8795A8]">SIM Status</div>
          <div className="mt-1">
            <SimStatusBadge status={simStatus} daysRemaining={sim.daysRemaining} />
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#8795A8]">Carrier &amp; ICCID</div>
          <div className="font-semibold text-[#172338] mt-0.5">{sim.carrier}</div>
          <div className="text-[10.5px] font-mono text-[#8795A8] truncate" title={sim.iccid}>
            {sim.iccid}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#8795A8]">Balance / Validity</div>
          <div className="font-semibold text-[#172338] mt-0.5 tabular-nums">
            ₹{sim.balanceInr} · {sim.validityDays}d plan
          </div>
          <div className="text-[11px] text-[#5B6B82] tabular-nums">
            {sim.daysRemaining} days remaining
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#8795A8]">Last Recharge Date</div>
          <div className="font-semibold text-[#172338] mt-0.5 tabular-nums">
            {formatDateIST(sim.rechargeDateIso)}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#8795A8]">Expiry Date</div>
          <div className="font-semibold text-[#172338] mt-0.5 tabular-nums">
            {formatDateIST(sim.expiryDateIso)}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#8795A8]">Data Used This Month</div>
          <div className="font-semibold text-[#172338] mt-0.5 tabular-nums">
            {sim.dataUsedMb} MB / {sim.dataLimitMb} MB
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-[#356AE6] rounded-full" style={{ width: `${dataPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
