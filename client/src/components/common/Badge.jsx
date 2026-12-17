const TONES = {
  success: 'bg-green-100 text-green-700',
  danger: 'bg-red-100 text-red-700',
  brand: 'bg-brand-50 text-brand-700',
  neutral: 'bg-slate-100 text-slate-600',
};

/** Small pill label. @param {{tone?:'success'|'danger'|'brand'|'neutral'}} props */
export default function Badge({ tone = 'brand', children }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}
