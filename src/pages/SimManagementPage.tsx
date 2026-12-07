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
      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-200">
        <AlertCircle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-100">Carrier API Integration Pending:</span>{' '}
          All SIM balances, recharge dates, and monthly data figures below are illustrative demo
          records until telecom M2M APIs are integrated.
        </div>
      </div>

      <section className="nmc-panel rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            <span>Active SIMs (&gt;{simWarningDays}d remaining)</span>
          </div>
          <div className="text-[26px] font-semibold text-white mt-1.5 leading-none tabular-nums">
            {stats.active}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
            <span>Recharge Due (≤{simWarningDays} days)</span>
          </div>
          <div className="text-[26px] font-semibold text-[#FBBF24] mt-1.5 leading-none tabular-nums">
            {stats.dueSoon}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
            <span>Expired SIMs</span>
          </div>
          <div className="text-[26px] font-semibold text-[#F87171] mt-1.5 leading-none tabular-nums">
            {stats.expired}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>
      </section>

      <section className="nmc-panel rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-white">
              Fleet SIM Inventory ({filtered.length})
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#356AE6]/20 text-[#93C5FD] text-[10px] font-semibold">
              <Shield className="w-2.5 h-2.5" />
              Admin Only
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | SimStatus)}
              className="h-8 px-2.5 rounded-md bg-[#0D1320] border border-white/[0.08] text-xs text-slate-200"
            >
              <option value="all">All SIM statuses</option>
              <option value="expired">Expired</option>
              <option value="due_soon">Due soon (≤{simWarningDays}d)</option>
              <option value="active">Active</option>
            </select>
            <select
              value={carrierFilter}
              onChange={(e) => setCarrierFilter(e.target.value)}
              className="h-8 px-2.5 rounded-md bg-[#0D1320] border border-white/[0.08] text-xs text-slate-200"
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
              <tr className="bg-white/[0.02] border-b border-white/[0.06] text-[11px] font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Battery ID</th>
                <th className="py-2.5 px-3">Carrier &amp; ICCID</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Recharge Date</th>
                <th className="py-2.5 px-3">Expiry Date</th>
                <th className="py-2.5 px-3">Balance</th>
                <th className="py-2.5 pl-3 pr-5">Data Used (Month)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.045] text-xs">
              {filtered.slice(0, 30).map((b) => {
                const simStatus = getSimStatus(b.sim.daysRemaining, simWarningDays);
                return (
                  <tr key={b.id} className="hover:bg-white/[0.03]">
                    <td className="py-2.5 pl-5 pr-3">
                      <button
                        type="button"
                        onClick={() => onSelectBattery(b.id)}
                        className="font-mono font-semibold text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        {b.id}
                      </button>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-white">{b.sim.carrier}</div>
                      <div className="font-mono text-[11px] text-slate-500">{b.sim.iccid}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <SimStatusBadge status={simStatus} daysRemaining={b.sim.daysRemaining} />
                    </td>
                    <td className="py-2.5 px-3 tabular-nums text-slate-400">
                      {formatDateIST(b.sim.rechargeDateIso)}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums font-medium text-white">
                      {formatDateIST(b.sim.expiryDateIso)}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums text-slate-200">
                      ₹{b.sim.balanceInr}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 tabular-nums text-slate-400">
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
