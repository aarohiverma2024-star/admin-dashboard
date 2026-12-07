import {
  Bell,
  ClipboardList,
  Database,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { AdminSettings } from '../types/battery';
import { formatDateTimeIST } from '../utils/formatters';
import { useAuth } from '../contexts/AuthContext';

interface SettingsPageProps {
  settings: AdminSettings;
  onUpdateSettings: (next: AdminSettings) => void;
  onResetDemoData: () => void;
  onOpenAuthModal: () => void;
  lastUpdatedIso: string;
}

const VISIBILITY_MATRIX = [
  { field: 'Battery SOC (%)', customer: 'Yes', admin: 'Yes' },
  { field: 'Charging status', customer: 'Yes', admin: 'Yes' },
  { field: 'Pack voltage (Terminal Voltage)', customer: 'Yes', admin: 'Yes' },
  { field: 'Current (A)', customer: 'Yes', admin: 'Yes' },
  { field: 'Last trip distance', customer: 'Yes', admin: 'Yes' },
  { field: 'Last trip estimated share', customer: 'Yes', admin: 'Yes' },
  { field: 'Lifetime odometer', customer: 'Option (a) draft — Pending', admin: 'Yes' },
  { field: 'GPS location', customer: 'Yes', admin: 'Yes' },
  { field: 'Last charge graph', customer: 'To confirm', admin: 'Yes' },
  { field: 'Last charge time', customer: 'To confirm', admin: 'Yes' },
  { field: 'SIM recharge status', customer: 'No', admin: 'Yes' },
  { field: 'Event log', customer: 'No', admin: 'Yes' },
];

const OPEN_CLIENT_DECISIONS = [
  'Lifetime odometer visibility conflict: Option (a) shows lifetime odometer & estimated share to customers; Option (b) restricts customers to last trip only. Draft assumes option (a) pending confirmation.',
  'Customer portal access to Last Charge Graph and Last Charge Time must be confirmed.',
  'Battery percentage (SOC) coulomb-counting target accuracy must be agreed.',
  'SIM telecom carrier selection and live M2M API integration are pending.',
  'Customer login method is proposed as one-time code (OTP) or magic link via assigned email.',
  'Whether a single battery can be assigned to multiple customer email addresses must be confirmed.',
  'GPS history, charge graph, and trip data retention period must be confirmed.',
  'Location tracking privacy disclosures and driver/customer consent requirements must be confirmed.',
  'Final client branding, colour adjustments, and Hindi/English localization scope must be confirmed.',
];

export function SettingsPage({
  settings,
  onUpdateSettings,
  onResetDemoData,
  onOpenAuthModal,
  lastUpdatedIso,
}: SettingsPageProps) {
  const { isConfigured, session, email, displayName, role } = useAuth();

  const toggleNotif = (key: keyof AdminSettings['notifications']) => {
    onUpdateSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        [key]: !settings.notifications[key],
      },
    });
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <section className="nmc-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.06] pb-3.5">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-white">
              Admin Profile, Authentication &amp; Session Security
            </h2>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
              isConfigured && session
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
            }`}
          >
            {isConfigured && session
              ? 'Supabase Auth Connected'
              : isConfigured
              ? 'Supabase Configured · Signed Out'
              : 'Supabase Env Not Configured (Demo Mode)'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
            <div className="text-[11px] text-slate-500">Admin Profile</div>
            <div className="font-semibold text-white mt-0.5">{displayName}</div>
            <div className="text-slate-400 truncate">{email}</div>
          </div>
          <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
            <div className="text-[11px] text-slate-500">Role &amp; Enforcement</div>
            <div className="font-semibold text-white mt-0.5 uppercase">{role}</div>
            <div className="text-slate-400">PostgreSQL RLS (`supabase/schema.sql`)</div>
          </div>
          <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] flex flex-col justify-between">
            <div className="text-[11px] text-slate-500">Session Controls</div>
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="mt-1.5 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#356AE6] hover:bg-[#4779EC] text-white text-xs font-semibold cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{session ? 'Manage Session / Sign Out' : 'Sign In / Password Reset'}</span>
            </button>
          </div>
        </div>
      </section>

      <section className="nmc-panel rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.06] pb-3.5">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-white">
              Threshold &amp; Alert Configuration
            </h2>
          </div>
          <span className="text-[11px] text-slate-500 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="low-soc-threshold" className="text-sm font-medium text-white">
                Low Battery Threshold (%) — Configurable
              </label>
              <p className="text-xs text-slate-400">
                Online non-charging batteries below this SOC are flagged with the amber{' '}
                <strong className="text-amber-300">Low</strong> status immediately.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-sm font-bold tabular-nums">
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
          <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
            <span>5%</span>
            <span>Default: 20%</span>
            <span>40%</span>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <label htmlFor="sim-warning-days" className="text-sm font-medium text-white">
              SIM Recharge Warning Window (days)
            </label>
            <p className="text-xs text-slate-400">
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
            className="w-24 h-9 px-3 rounded-md bg-[#0D1320] border border-white/[0.1] text-sm font-semibold text-white tabular-nums focus:outline-none focus:border-[#356AE6]"
          />
        </div>

        <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Bell className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>Notification Preferences</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {(
              [
                { key: 'bmsFaultEmail', label: 'BMS Critical Fault alerts (Email)' },
                { key: 'simExpiryEmail', label: 'SIM Recharge Due warnings (Email)' },
                { key: 'offlineAlertEmail', label: 'Battery Offline >10m alerts (Email)' },
                { key: 'lowSocInApp', label: 'Low Battery SOC in-app notifications' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06] cursor-pointer"
              >
                <span className="text-slate-200 font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings.notifications[item.key]}
                  onChange={() => toggleNotif(item.key)}
                  className="rounded border-slate-600 bg-transparent text-[#356AE6] w-4 h-4"
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="nmc-panel rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-white">Role Access &amp; Visibility Policy</h2>
          </div>
          <span className="text-[11px] text-slate-500">
            Enforced server-side via PostgreSQL RLS
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-white/[0.06] text-[11px] font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Telemetry / Data Field</th>
                <th className="py-2.5 px-3">Customer Portal</th>
                <th className="py-2.5 pl-3 pr-5">Admin Dashboard</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.045] text-xs">
              {VISIBILITY_MATRIX.map((row) => (
                <tr key={row.field}>
                  <td className="py-2.5 pl-5 pr-3 font-medium text-slate-200">{row.field}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        row.customer === 'Yes'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : row.customer === 'No'
                          ? 'bg-slate-600/25 text-slate-400'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                      }`}
                    >
                      {row.customer}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 pr-5">
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#356AE6]/20 text-[#93C5FD]">
                      {row.admin}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="nmc-panel rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[#F59E0B]" />
            <h2 className="text-sm font-semibold text-white">
              Open Client Decisions (Pending Confirmation)
            </h2>
          </div>
          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[10.5px] font-semibold">
            {OPEN_CLIENT_DECISIONS.length} items pending
          </span>
        </div>
        <ul className="space-y-1.5 text-xs text-slate-400 list-disc pl-4 leading-relaxed">
          {OPEN_CLIENT_DECISIONS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="nmc-panel rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Reset Local Demo State</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Restore initial 128 illustrative battery packs, assignments, and default thresholds.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDemoData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-red-500/30 bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-semibold cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset demo data
        </button>
      </section>
    </div>
  );
}
