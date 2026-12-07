import { FormEvent, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const {
    isConfigured,
    session,
    email: currentEmail,
    role,
    signInAdmin,
    sendPasswordReset,
    sendCustomerMagicLink,
    signOut,
  } = useAuth();

  const [tab, setTab] = useState<'admin-login' | 'reset' | 'customer-otp'>('admin-login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    if (tab === 'admin-login') {
      const res = await signInAdmin(email, password);
      if (res.error) setError(res.error);
      else {
        setSuccess('Signed in via Supabase Authentication.');
        window.setTimeout(onClose, 900);
      }
    } else if (tab === 'reset') {
      const res = await sendPasswordReset(email);
      if (res.error) setError(res.error);
      else setSuccess('Password reset link sent if account exists.');
    } else {
      const res = await sendCustomerMagicLink(email);
      if (res.error) setError(res.error);
      else setSuccess('One-time magic link dispatched to customer email.');
    }

    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#0B1324]/60 backdrop-blur-[1px]" onClick={onClose} />
      <div className="animate-popover-in relative z-10 w-full max-w-md bg-[#0E1420] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden text-slate-200">
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#60A5FA]" />
            <h3 className="text-sm font-semibold text-white">
              Authentication &amp; Session Security
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!isConfigured && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Supabase Backend Not Connected:</span> Add{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code>{' '}
                to <code className="font-mono">.env</code> and run{' '}
                <code className="font-mono">supabase/schema.sql</code> to enable live auth &amp; RLS.
              </div>
            </div>
          )}

          {session ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <div className="font-semibold">Active Supabase Session</div>
                <div className="mt-1">Email: {currentEmail}</div>
                <div>Verified DB Role: {role.toUpperCase()}</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  onClose();
                }}
                className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#F4F6FA]">
                {[
                  { id: 'admin-login' as const, label: 'Admin Sign In' },
                  { id: 'reset' as const, label: 'Reset Password' },
                  { id: 'customer-otp' as const, label: 'Customer OTP' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTab(t.id);
                      setError(null);
                      setSuccess(null);
                    }}
                    className={`py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      tab === t.id
                        ? 'bg-white text-[#101B2D] shadow-xs'
                        : 'text-[#5B6B82] hover:text-[#101B2D]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#101B2D] mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#8795A8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={
                        tab === 'customer-otp'
                          ? 'customer@company.in'
                          : 'admin@nmcfleet.in'
                      }
                      className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E4E9F1] text-sm focus:outline-none focus:border-[#356AE6]"
                    />
                  </div>
                </div>

                {tab === 'admin-login' && (
                  <div>
                    <label className="block text-xs font-medium text-[#101B2D] mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8795A8] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E4E9F1] text-sm focus:outline-none focus:border-[#356AE6]"
                      />
                    </div>
                  </div>
                )}

                {tab === 'customer-otp' && (
                  <p className="text-[11px] text-[#5B6B82] leading-snug">
                    Foundation for proposed customer authentication: sends a one-time magic link
                    restricted via PostgreSQL RLS to batteries assigned to that email only.
                  </p>
                )}

                {error && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{success}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-9 rounded-lg bg-[#356AE6] hover:bg-[#2958C7] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : tab === 'admin-login'
                      ? 'Sign In to Admin Portal'
                      : tab === 'reset'
                      ? 'Send Password Reset Link'
                      : 'Send Customer Magic Link'}
                  </span>
                </button>
              </form>

              <p className="text-[11px] text-[#8795A8] text-center">
                Public registration cannot grant Admin or Owner privileges. Admin accounts are
                provisioned via invitation only.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
