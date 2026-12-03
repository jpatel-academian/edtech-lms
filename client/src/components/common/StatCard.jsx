/** Number + label tile used on dashboards. */
export default function StatCard({ label, value }) {
  return (
    <div className="card text-center">
      <p className="text-3xl font-bold text-brand-700">{value}</p>
      <p className="text-sm capitalize text-slate-500">{label}</p>
    </div>
  );
}
