import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, ShieldCheck, X } from 'lucide-react';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const secretName = 'OPENAI_API_KEY';

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const copySecretName = async () => {
    await navigator.clipboard.writeText(secretName);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 id="settings-title" className="text-lg font-semibold text-slate-900">Analysis settings</h2>
              <p className="mt-1 text-sm text-slate-500">Connect OpenAI securely through Supabase.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-6">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-emerald-900">Your key stays private</p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                  Save it as a server secret. Never paste it into this app, the browser address bar, or frontend code.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Add your OpenAI key</h3>
            <ol className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">1</span><span>Open your project in the <strong className="font-semibold text-slate-800">Supabase Dashboard</strong>.</span></li>
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">2</span><span>Go to <strong className="font-semibold text-slate-800">Edge Functions</strong>, then open <strong className="font-semibold text-slate-800">Secrets</strong>.</span></li>
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">3</span><span>Add a new secret with this exact name:</span></li>
            </ol>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
              <code className="text-sm font-semibold tracking-wide text-slate-800">{secretName}</code>
              <button
                type="button"
                onClick={copySecretName}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy name'}
              </button>
            </div>

            <ol start={4} className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">4</span><span>Paste your OpenAI key as the secret value, then save it.</span></li>
              <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">5</span><span>Return here and run the analysis again.</span></li>
            </ol>
          </div>

          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
            The app uses OpenAI for the candidate analysis. If you see an API-key error, confirm the secret name is exactly <strong>{secretName}</strong> and that the key is active.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ExternalLink className="h-3.5 w-3.5" /> Supabase project settings
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition"
          >
            Done
          </button>
        </div>
      </section>
    </div>
  );
}
