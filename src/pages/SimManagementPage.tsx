import { useMemo, useState } from 'react';
import { AlertCircle, Shield, Smartphone } from 'lucide-react';
import { BatteryPack, SimStatus } from '../types/battery';
import { formatDateIST, formatDateTimeIST, getSimStatus } from '../utils/formatters';
import { SimStatusBadge } from '../components/common/StatusBadge';

interface SimManagementPageProps {
  batteries: BatteryPack[];
  simWarningDays: number;
  lastUpdatedIso: string;
  onSelectBattery: (batteryId: string) => void;
}

export function SimManagementPage({
  batteries,
  simWarningDays,
  lastUpdatedIso,
  onSelectBattery,
}: SimManagementPageProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | SimStatus>('all');
  const [carrierFilter, setCarrierFilter] = useState<string>('all');

  const stats = useMemo(() => {
    let active = 0;
    let dueSoon = 0;
    let expired = 0;
    for (const b of batteries) {
      const s = getSimStatus(b.sim.daysRemaining, simWarningDays);
      if (s === 'active') active++;
      else if (s === 'due_soon') dueSoon++;
      else expired++;
    }
    return { active, dueSoon, expired };
  }, [batteries, simWarningDays]);

  const filtered = useMemo(() => {
    return [...batteries]
      .filter((b) => {
        const s = getSimStatus(b.sim.daysRemaining, simWarningDays);
        if (statusFilter !== 'all' && s !== statusFilter) return false;
        if (carrierFilter !== 'all' && b.sim.carrier !== carrierFilter) return false;
        return true;
      })
      .sort((a, b) => a.sim.daysRemaining - b.sim.daysRemaining);
  }, [batteries, simWarningDays, statusFilter, carrierFilter]);

  return (
    <div className="space-y-4">
      {/* Pending Carrier API Notice */}
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Carrier API Integration Pending:</span> All SIM balances,
          recharge dates, and monthly data figures below are illustrative demo records. Automated
          carrier sync and recharge triggers will be enabled once telecom M2M APIs are integrated.
        </div>
      </div>

      {/* Unified SIM Metric Strip */}
      <section className="bg-white border border-[#E6EAF0] rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EFF2F7]">
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            <span>Active SIMs (&gt;{simWarningDays}d remaining)</span>
          </div>
          <div className="text-[26px] font-semibold text-[#101B2D] mt-1.5 leading-none tabular-nums">
            {stats.active}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
            <span>Recharge Due (≤{simWarningDays} days)</span>
          </div>
          <div className="text-[26px] font-semibold text-[#B45309] mt-1.5 leading-none tabular-nums">
            {stats.dueSoon}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
            <span>Expired SIMs</span>
          </div>
          <div className="text-[26px] font-semibold text-[#DC2626] mt-1.5 leading-none tabular-nums">
            {stats.expired}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>
      </section>

      {/* SIM Table */}
      <section className="bg-white border border-[#E4E9F1] rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E9F1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#356AE6]" />
            <h2 className="text-sm font-semibold text-[#172338]">
              Fleet SIM Inventory ({filtered.length})
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF4FF] text-[#2958C7] text-[10px] font-semibold">
              <Shield className="w-2.5 h-2.5" />
              Admin Only
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | SimStatus)}
              className="h-8 px-2.5 rounded-lg bg-white border border-[#E4E9F1] text-xs text-[#172338]"
            >
              <option value="all">All SIM statuses</option>
              <option value="expired">Expired</option>
              <option value="due_soon">Due soon (≤{simWarningDays}d)</option>
              <option value="active">Active</option>
            </select>
            <select
              value={carrierFilter}
              onChange={(e) => setCarrierFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-white border border-[#E4E9F1] text-xs text-[#172338]"
            >
              <option value="all">All carriers</option>
              <option value="Airtel IoT">Airtel IoT</option>
              <option value="Jio IoT">Jio IoT</option>
              <option value="Vi Business M2M">Vi Business M2M</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E4E9F1] text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82]">
                <th className="py-3 pl-5 pr-3">Battery ID</th>
                <th className="py-3 px-3">Carrier &amp; ICCID</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Recharge Date</th>
                <th className="py-3 px-3">Expiry Date</th>
                <th className="py-3 px-3">Balance</th>
                <th className="py-3 pl-3 pr-5">Data Used (Month)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F9] text-xs">
              {filtered.slice(0, 30).map((b) => {
                const simStatus = getSimStatus(b.sim.daysRemaining, simWarningDays);
                return (
                  <tr key={b.id} className="hover:bg-[#FAFBFD]">
                    <td className="py-3 pl-5 pr-3">
                      <button
                        type="button"
                        onClick={() => onSelectBattery(b.id)}
                        className="font-mono font-semibold text-[#356AE6] hover:underline cursor-pointer"
                      >
                        {b.id}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#172338]">{b.sim.carrier}</div>
                      <div className="font-mono text-[11px] text-[#8795A8]">{b.sim.iccid}</div>
                    </td>
                    <td className="py-3 px-3">
                      <SimStatusBadge
                        status={simStatus}
                        daysRemaining={b.sim.daysRemaining}
                      />
                    </td>
                    <td className="py-3 px-3 tabular-nums text-[#5B6B82]">
                      {formatDateIST(b.sim.rechargeDateIso)}
                    </td>
                    <td className="py-3 px-3 tabular-nums font-medium text-[#172338]">
                      {formatDateIST(b.sim.expiryDateIso)}
                    </td>
                    <td className="py-3 px-3 tabular-nums text-[#172338]">
                      ₹{b.sim.balanceInr}
                    </td>
                    <td className="py-3 pl-3 pr-5 tabular-nums text-[#5B6B82]">
                      {b.sim.dataUsedMb} / {b.sim.dataLimitMb} MB
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
