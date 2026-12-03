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
