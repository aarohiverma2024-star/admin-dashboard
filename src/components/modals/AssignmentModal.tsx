import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, ShieldAlert, UserCheck, UserMinus, X } from 'lucide-react';
import { BatteryPack, CustomerAccount } from '../../types/battery';

interface AssignmentModalProps {
  battery: BatteryPack | null;
  customers: CustomerAccount[];
  onClose: () => void;
  onConfirmChange: (
    batteryId: string,
    targetCustomer: { id: string | null; name: string | null; email: string | null }
  ) => void;
}

export function AssignmentModal({
  battery,
  customers,
  onClose,
  onConfirmChange,
}: AssignmentModalProps) {
  const [mode, setMode] = useState<'existing' | 'custom' | 'unassign'>('existing');
  const [selectedEmail, setSelectedEmail] = useState<string>('');
  const [customEmail, setCustomEmail] = useState<string>('');
  const [customName, setCustomName] = useState<string>('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!battery) return;
    setMode(battery.customerEmail ? 'existing' : 'existing');
    setSelectedEmail(battery.customerEmail ?? customers[0]?.email ?? '');
    setCustomEmail('');
    setCustomName('');
    setConfirmStep(false);
    setError(null);
  }, [battery, customers]);

  if (!battery) return null;

  const resolveTarget = (): {
    id: string | null;
    name: string | null;
    email: string | null;
  } | null => {
    if (mode === 'unassign') {
      return { id: null, name: null, email: null };
    }
    if (mode === 'existing') {
      const found = customers.find((c) => c.email === selectedEmail);
      if (!found) {
        setError('Please select a customer account.');
        return null;
      }
      return { id: found.id, name: found.name, email: found.email };
    }
    // custom email
    const trimmedEmail = customEmail.trim().toLowerCase();
    const trimmedName = customName.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid customer email address.');
      return null;
    }
    return {
      id: `cust-custom-${Date.now()}`,
      name: trimmedName || trimmedEmail.split('@')[0],
      email: trimmedEmail,
    };
  };

  const handleProceedToConfirm = () => {
    setError(null);
    const target = resolveTarget();
    if (!target) return;

    if (target.email === battery.customerEmail) {
      setError('This battery is already assigned to that customer.');
      return;
    }
    setConfirmStep(true);
  };

  const handleFinalConfirm = () => {
    const target = resolveTarget();
    if (!target) return;
    onConfirmChange(battery.id, target);
    onClose();
  };

  const targetPreview = (() => {
    if (mode === 'unassign') return 'Unassigned';
    if (mode === 'existing') {
      const found = customers.find((c) => c.email === selectedEmail);
      return found ? `${found.name} (${found.email})` : '—';
    }
    return customName.trim()
      ? `${customName.trim()} (${customEmail.trim()})`
      : customEmail.trim();
  })();

  const actionLabel =
    mode === 'unassign'
      ? 'Unassign Battery'
      : battery.customerEmail
      ? 'Reassign Battery'
      : 'Assign Battery';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#0D1626]/55 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="animate-popover-in relative z-10 w-full max-w-lg bg-[#0E1420] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden text-slate-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">
              Manage Customer Assignment
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Battery <span className="font-mono font-semibold text-white">{battery.id}</span> ·{' '}
              {battery.nickname}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Current assignment */}
          <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">Current Customer:</span>
            {battery.customerEmail ? (
              <span className="font-medium text-white">
                {battery.customerName}{' '}
                <span className="text-slate-400 font-normal">({battery.customerEmail})</span>
              </span>
            ) : (
              <span className="italic text-slate-500">Unassigned</span>
            )}
          </div>

          {!confirmStep ? (
            <>
              {/* Action mode selector */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('existing');
                    setError(null);
                  }}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'existing'
                      ? 'bg-[#EFF4FF] border-[#356AE6] text-[#2958C7]'
                      : 'bg-white border-[#E4E9F1] text-[#5B6B82] hover:bg-slate-50'
                  }`}
                >
                  Existing Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('custom');
                    setError(null);
                  }}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'custom'
                      ? 'bg-[#EFF4FF] border-[#356AE6] text-[#2958C7]'
                      : 'bg-white border-[#E4E9F1] text-[#5B6B82] hover:bg-slate-50'
                  }`}
                >
                  New Email
                </button>
                <button
                  type="button"
                  disabled={!battery.customerEmail}
                  onClick={() => {
                    setMode('unassign');
                    setError(null);
                  }}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    !battery.customerEmail
                      ? 'opacity-40 cursor-not-allowed bg-slate-50 border-[#E4E9F1] text-slate-400'
                      : mode === 'unassign'
                      ? 'bg-red-50 border-red-300 text-red-700 cursor-pointer'
                      : 'bg-white border-[#E4E9F1] text-[#5B6B82] hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  Unassign
                </button>
              </div>

              {mode === 'existing' && (
                <div>
                  <label className="block text-xs font-medium text-[#172338] mb-1.5">
                    Select Customer Account
                  </label>
                  <select
                    value={selectedEmail}
                    onChange={(e) => setSelectedEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-white border border-[#E4E9F1] text-sm text-[#172338] focus:outline-none focus:border-[#356AE6] focus:ring-2 focus:ring-[#356AE6]/15"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.email}>
                        {c.name} — {c.email} ({c.company})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {mode === 'custom' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#172338] mb-1">
                      Customer Email *
                    </label>
                    <input
                      type="email"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      placeholder="fleet.operator@company.in"
                      className="w-full h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-sm text-[#172338] focus:outline-none focus:border-[#356AE6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#172338] mb-1">
                      Customer Name (optional)
                    </label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. Siddharth Rao"
                      className="w-full h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-sm text-[#172338] focus:outline-none focus:border-[#356AE6]"
                    />
                  </div>
                </div>
              )}

              {mode === 'unassign' && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                  <UserMinus className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    Unassigning removes <strong>{battery.customerEmail}</strong> from{' '}
                    <strong className="font-mono">{battery.id}</strong> and immediately revokes
                    their simulated access.
                  </div>
                </div>
              )}

              {error && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}
            </>
          ) : (
            /* Confirmation Step */
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Confirm Assignment Change</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#172338] flex-wrap">
                  <span className="px-2 py-1 rounded bg-white border border-amber-200 font-medium">
                    {battery.customerEmail ?? 'Unassigned'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-700" />
                  <span className="px-2 py-1 rounded bg-white border border-amber-300 font-semibold">
                    {targetPreview}
                  </span>
                </div>
                <p className="text-[11.5px] text-amber-900/90 leading-snug">
                  An audit entry will be recorded with battery ID, previous customer, new customer,
                  and IST timestamp.
                  {battery.customerEmail &&
                    ' The previous customer immediately loses access in the simulated state.'}
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-[#F5F7FA] border border-[#E4E9F1] flex items-start gap-2 text-[11px] text-[#5B6B82]">
                <ShieldAlert className="w-3.5 h-3.5 text-[#356AE6] shrink-0 mt-0.5" />
                <span>
                  Security note: In production, customer battery access must be enforced server-side
                  via API authorization, not only in the frontend UI.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/[0.07] bg-white/[0.02] flex items-center justify-end gap-2">
          {confirmStep ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmStep(false)}
                className="px-3.5 py-2 rounded-lg border border-[#E4E9F1] bg-white text-xs font-medium text-[#5B6B82] hover:text-[#172338] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleFinalConfirm}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer ${
                  mode === 'unassign'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#356AE6] hover:bg-[#2958C7]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Confirm {actionLabel}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg border border-[#E4E9F1] bg-white text-xs font-medium text-[#5B6B82] hover:text-[#172338] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProceedToConfirm}
                className="px-4 py-2 rounded-lg bg-[#356AE6] hover:bg-[#2958C7] text-xs font-semibold text-white cursor-pointer"
              >
                Review &amp; Confirm
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
