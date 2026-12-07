import { History, Mail, MapPin, Phone, Users } from 'lucide-react';
import {
  AssignmentAuditEntry,
  BatteryPack,
  CustomerAccount,
} from '../types/battery';
import { formatDateIST, formatDateTimeIST } from '../utils/formatters';

interface CustomersPageProps {
  customers: CustomerAccount[];
  batteries: BatteryPack[];
  auditLog: AssignmentAuditEntry[];
  lastUpdatedIso: string;
  onSelectBattery: (batteryId: string) => void;
  onFilterCustomerInInventory: (customerEmail: string) => void;
}

export function CustomersPage({
  customers,
  batteries,
  auditLog,
  lastUpdatedIso,
  onSelectBattery,
  onFilterCustomerInInventory,
}: CustomersPageProps) {
  const unassignedCount = batteries.filter((b) => !b.customerEmail).length;

  return (
    <div className="space-y-5">
      <section className="nmc-panel rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#60A5FA]" />
              <h2 className="text-sm font-semibold text-white">
                Customer Accounts ({customers.length})
              </h2>
              <span className="px-2 py-0.5 rounded bg-white/[0.06] text-slate-300 text-[11px] font-medium tabular-nums">
                {unassignedCount} unassigned packs
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Customers can only access batteries assigned to their authenticated email account.
            </p>
          </div>
          <span className="text-[11px] text-slate-500 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
          {customers.map((customer) => {
            const assigned = batteries.filter((b) => b.customerEmail === customer.email);
            return (
              <div
                key={customer.id}
                className="border border-white/[0.07] rounded-xl p-4 bg-white/[0.02] hover:bg-white/[0.04] hover:border-[#356AE6]/50 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-white">{customer.name}</h3>
                      <p className="text-xs text-slate-400">{customer.company}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#356AE6]/20 text-[#93C5FD] text-xs font-semibold tabular-nums">
                      {assigned.length} {assigned.length === 1 ? 'pack' : 'packs'}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-500" />
                      <span className="truncate">{customer.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span className="tabular-nums">{customer.phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {customer.city} · Joined {formatDateIST(customer.createdAtIso)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06] space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {assigned.slice(0, 4).map((pack) => (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => onSelectBattery(pack.id)}
                        className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] hover:border-[#60A5FA] font-mono text-[11px] font-medium text-slate-200 hover:text-white cursor-pointer"
                      >
                        {pack.id}
                      </button>
                    ))}
                    {assigned.length > 4 && (
                      <span className="px-2 py-0.5 text-[11px] text-slate-500 tabular-nums">
                        +{assigned.length - 4} more
                      </span>
                    )}
                    {assigned.length === 0 && (
                      <span className="text-[11px] text-slate-500 italic">
                        No batteries currently assigned
                      </span>
                    )}
                  </div>

                  {assigned.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onFilterCustomerInInventory(customer.email)}
                      className="text-xs font-medium text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      View all in inventory →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="nmc-panel rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-white">Customer Assignment Audit Trail</h2>
          </div>
          <span className="text-[11px] text-slate-500 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-white/[0.02] border-b border-white/[0.06] text-[11px] font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Battery ID</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Previous Customer</th>
                <th className="py-2.5 px-3">New Customer</th>
                <th className="py-2.5 px-3">Performed By</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Timestamp (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.045] text-xs">
              {auditLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 pl-5 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelectBattery(entry.batteryId)}
                      className="font-mono font-semibold text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      {entry.batteryId}
                    </button>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                        entry.action === 'Unassigned'
                          ? 'bg-red-500/15 text-red-300 border-red-500/25'
                          : entry.action === 'Reassigned'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                      }`}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-400">{entry.previousCustomer}</td>
                  <td className="py-3 px-3 font-medium text-white">{entry.newCustomer}</td>
                  <td className="py-3 px-3 text-slate-400">{entry.performedBy}</td>
                  <td className="py-3 pl-3 pr-5 text-right text-slate-500 tabular-nums">
                    {formatDateTimeIST(entry.timestampIso)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
