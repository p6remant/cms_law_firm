import { Mail, Phone } from 'lucide-react';

function normalizePhoneHref(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function InquiryContactCell({ email, phone }: { email: string; phone: string }) {
  const trimmedEmail = email.trim();
  const trimmedPhone = phone.trim();

  if (!trimmedEmail && !trimmedPhone) {
    return <span className="text-slate-400">—</span>;
  }

  return (
    <div className="flex flex-col gap-0.5">
      {trimmedEmail && <span className="text-slate-700">{trimmedEmail}</span>}
      {trimmedPhone && <span className="text-xs text-slate-500">{trimmedPhone}</span>}
    </div>
  );
}

export function InquiryStatusCell({
  name,
  replied,
  isUpdating,
  onToggle,
}: {
  name: string;
  replied: boolean;
  isUpdating: boolean;
  onToggle: (nextReplied: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={replied}
        disabled={isUpdating}
        aria-label={`Mark inquiry from ${name || 'visitor'} as ${replied ? 'pending' : 'replied'}`}
        onClick={() => {
          onToggle(!replied);
        }}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-60 ${
          replied ? 'bg-emerald-600' : 'bg-slate-300'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
            replied ? 'translate-x-4.5' : 'translate-x-1'
          }`}
        />
      </button>
      <span className={`text-xs font-medium ${replied ? 'text-emerald-700' : 'text-slate-500'}`}>
        {replied ? 'Replied' : 'Pending'}
      </span>
    </div>
  );
}

export function InquiryActionsCell({
  name,
  email,
  phone,
}: {
  name: string;
  email: string;
  phone: string;
}) {
  const trimmedEmail = email.trim();
  const trimmedPhone = phone.trim();
  const telHref = normalizePhoneHref(trimmedPhone);

  if (!trimmedEmail && (!trimmedPhone || !telHref)) {
    return <span className="text-slate-400">—</span>;
  }

  return (
    <div className="flex items-center gap-1.5">
      {trimmedEmail && (
        <a
          href={`mailto:${trimmedEmail}`}
          title={`Email ${trimmedEmail}`}
          aria-label={`Email ${name || trimmedEmail}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <Mail className="h-4 w-4" />
        </a>
      )}
      {trimmedPhone && telHref && (
        <a
          href={`tel:${telHref}`}
          title={`Call ${trimmedPhone}`}
          aria-label={`Call ${name || trimmedPhone}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <Phone className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}
