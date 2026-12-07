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
      {/* Customer Directory */}
      <section className="bg-white border border-[#E4E9F1] rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E9F1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#356AE6]" />
              <h2 className="text-sm font-semibold text-[#172338]">
                Customer Accounts ({customers.length})
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#5B6B82] text-[11px] font-medium tabular-nums">
                {unassignedCount} unassigned packs
              </span>
            </div>
            <p className="text-xs text-[#5B6B82] mt-0.5">
              Each customer only has access to batteries assigned to their email account.
            </p>
          </div>
          <span className="text-[11px] text-[#8795A8] tabular-nums">
            Last updated: {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
          {customers.map((customer) => {
            const assigned = batteries.filter((b) => b.customerEmail === customer.email);
            return (
              <div
                key={customer.id}
                className="border border-[#E4E9F1] rounded-xl p-4 bg-[#FAFBFD] hover:bg-white hover:border-[#356AE6]/40 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#172338]">
                        {customer.name}
                      </h3>
                      <p className="text-xs text-[#5B6B82]">{customer.company}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#EFF4FF] text-[#2958C7] text-xs font-semibold tabular-nums">
                      {assigned.length} {assigned.length === 1 ? 'pack' : 'packs'}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-[#5B6B82]">
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#8795A8]" />
                      <span className="truncate">{customer.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#8795A8]" />
                      <span className="tabular-nums">{customer.phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#8795A8]" />
                      <span>
                        {customer.city} · Joined {formatDateIST(customer.createdAtIso)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E4E9F1] space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {assigned.slice(0, 4).map((pack) => (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => onSelectBattery(pack.id)}
                        className="px-2 py-0.5 rounded-md bg-white border border-[#E4E9F1] hover:border-[#356AE6] font-mono text-[11px] font-medium text-[#172338] hover:text-[#356AE6] cursor-pointer"
                      >
                        {pack.id}
                      </button>
                    ))}
                    {assigned.length > 4 && (
                      <span className="px-2 py-0.5 text-[11px] text-[#8795A8] tabular-nums">
                        +{assigned.length - 4} more
                      </span>
                    )}
                    {assigned.length === 0 && (
                      <span className="text-[11px] text-[#8795A8] italic">
                        No batteries currently assigned
                      </span>
                    )}
                  </div>

                  {assigned.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onFilterCustomerInInventory(customer.email)}
                      className="text-xs font-medium text-[#356AE6] hover:underline cursor-pointer"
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

      {/* Assignment Audit Log */}
      <section className="bg-white border border-[#E4E9F1] rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E9F1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#356AE6]" />
            <h2 className="text-sm font-semibold text-[#172338]">
              Customer Assignment Audit Trail
            </h2>
          </div>
          <span className="text-[11px] text-[#8795A8] tabular-nums">
            Last updated: {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E4E9F1] text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82]">
                <th className="py-3 pl-5 pr-3">Battery ID</th>
                <th className="py-3 px-3">Action</th>
                <th className="py-3 px-3">Previous Customer</th>
                <th className="py-3 px-3">New Customer</th>
                <th className="py-3 px-3">Performed By</th>
                <th className="py-3 pl-3 pr-5 text-right">Timestamp (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F9] text-xs">
              {auditLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#FAFBFD]">
                  <td className="py-3 pl-5 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelectBattery(entry.batteryId)}
                      className="font-mono font-semibold text-[#356AE6] hover:underline cursor-pointer"
                    >
                      {entry.batteryId}
                    </button>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        entry.action === 'Unassigned'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : entry.action === 'Reassigned'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[#5B6B82]">{entry.previousCustomer}</td>
                  <td className="py-3 px-3 font-medium text-[#172338]">{entry.newCustomer}</td>
                  <td className="py-3 px-3 text-[#5B6B82]">{entry.performedBy}</td>
                  <td className="py-3 pl-3 pr-5 text-right text-[#8795A8] tabular-nums">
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
