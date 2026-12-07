import { RotateCcw, ShieldCheck, Sliders } from 'lucide-react';
import { AdminSettings } from '../types/battery';
import { formatDateTimeIST } from '../utils/formatters';

interface SettingsPageProps {
  settings: AdminSettings;
  onUpdateSettings: (next: AdminSettings) => void;
  onResetDemoData: () => void;
  lastUpdatedIso: string;
}

const VISIBILITY_MATRIX = [
  { field: 'Battery %', customer: 'Yes', admin: 'Yes' },
  { field: 'Charging status', customer: 'Yes', admin: 'Yes' },
  { field: 'Pack voltage (Terminal Voltage)', customer: 'Yes', admin: 'Yes' },
  { field: 'Current', customer: 'Yes', admin: 'Yes' },
  { field: 'Last trip distance', customer: 'Yes', admin: 'Yes' },
  { field: 'Estimated trip share', customer: 'Yes', admin: 'Yes' },
  { field: 'Lifetime odometer', customer: 'Pending clarification', admin: 'Yes' },
  { field: 'GPS location', customer: 'Yes', admin: 'Yes' },
  { field: 'Last charge graph', customer: 'Pending clarification', admin: 'Yes' },
  { field: 'Last charge time', customer: 'Pending clarification', admin: 'Yes' },
  { field: 'SIM recharge status', customer: 'No', admin: 'Yes' },
  { field: 'Event log', customer: 'No', admin: 'Yes' },
];

export function SettingsPage({
  settings,
  onUpdateSettings,
  onResetDemoData,
  lastUpdatedIso,
}: SettingsPageProps) {
  return (
    <div className="space-y-5 max-w-4xl">
      {/* Configurable Thresholds */}
      <section className="bg-white border border-[#E4E9F1] rounded-xl p-5 space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F1F4F9] pb-3.5">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#356AE6]" />
            <h2 className="text-sm font-semibold text-[#172338]">
              Threshold &amp; Alert Configuration
            </h2>
          </div>
          <span className="text-[11px] text-[#8795A8] tabular-nums">
            Last updated: {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>

        {/* Low Battery Threshold */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <label
                htmlFor="low-soc-threshold"
                className="text-sm font-medium text-[#172338]"
              >
                Low Battery Threshold (%)
              </label>
              <p className="text-xs text-[#5B6B82]">
                Online non-charging batteries below this SOC are flagged with the amber{' '}
                <strong>Low</strong> status immediately.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold tabular-nums">
              {settings.lowBatteryThresholdPct}%
            </span>
          </div>

          <input
            id="low-soc-threshold"
            type="range"
            min={5}
            max={40}
            step={1}
            value={settings.lowBatteryThresholdPct}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                lowBatteryThresholdPct: Number(e.target.value),
              })
            }
            className="w-full accent-[#356AE6] cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[#8795A8] tabular-nums">
            <span>5%</span>
            <span>Default: 20%</span>
            <span>40%</span>
          </div>
        </div>

        {/* SIM Warning Days */}
        <div className="pt-4 border-t border-[#F1F4F9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <label htmlFor="sim-warning-days" className="text-sm font-medium text-[#172338]">
              SIM Recharge Warning Window (days)
            </label>
            <p className="text-xs text-[#5B6B82]">
              Suggested default is 7 days before SIM plan expiry.
            </p>
          </div>
          <input
            id="sim-warning-days"
            type="number"
            min={1}
            max={30}
            value={settings.simWarningDays}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                simWarningDays: Math.max(1, Math.min(30, Number(e.target.value) || 7)),
              })
            }
            className="w-24 h-9 px-3 rounded-lg border border-[#E4E9F1] text-sm font-semibold text-[#172338] tabular-nums focus:outline-none focus:border-[#356AE6]"
          />
        </div>

        {/* Fixed Product Rules */}
        <div className="pt-4 border-t border-[#F1F4F9] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
            <div className="text-[11px] text-[#8795A8]">Offline Rule</div>
            <div className="font-semibold text-[#172338] mt-0.5">
              ≥ {settings.offlineTimeoutMins} minutes without report
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
            <div className="text-[11px] text-[#8795A8]">Date &amp; Time Convention</div>
            <div className="font-semibold text-[#172338] mt-0.5">
              DD-MM-YYYY · 24-hour IST
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
            <div className="text-[11px] text-[#8795A8]">Standard Units</div>
            <div className="font-semibold text-[#172338] mt-0.5">km, %, V, A</div>
          </div>
        </div>
      </section>

      {/* Role Access & Visibility Matrix */}
      <section className="bg-white border border-[#E4E9F1] rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E9F1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#356AE6]" />
            <h2 className="text-sm font-semibold text-[#172338]">
              Role Access &amp; Visibility Policy
            </h2>
          </div>
          <span className="text-[11px] text-[#8795A8]">
            Admin access confirmed · Server-side enforcement required in production
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E4E9F1] text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82]">
                <th className="py-2.5 pl-5 pr-3">Telemetry / Data Field</th>
                <th className="py-2.5 px-3">Customer Portal</th>
                <th className="py-2.5 pl-3 pr-5">Admin Dashboard</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F9] text-xs">
              {VISIBILITY_MATRIX.map((row) => (
                <tr key={row.field}>
                  <td className="py-2.5 pl-5 pr-3 font-medium text-[#172338]">{row.field}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        row.customer === 'Yes'
                          ? 'bg-emerald-50 text-emerald-700'
                          : row.customer === 'No'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {row.customer}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 pr-5">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EFF4FF] text-[#2958C7]">
                      {row.admin}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Demo Data Reset */}
      <section className="bg-white border border-[#E4E9F1] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#172338]">Reset Local Demo State</h3>
          <p className="text-xs text-[#5B6B82] mt-0.5">
            Restore initial 128 illustrative battery packs, assignments, and default thresholds.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDemoData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset demo data
        </button>
      </section>
    </div>
  );
}
