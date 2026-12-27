const STATUS_MAP = {
  // Task statuses
  Assigned: 'bg-slate-100 text-slate-700 border-slate-200',
  'In Progress': 'bg-violet-50 text-violet-700 border-violet-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',

  // Change statuses
  'Submitted for Verification': 'bg-amber-50 text-amber-800 border-amber-200',
  'Approved / Completed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Needs More Improvement': 'bg-rose-50 text-rose-700 border-rose-200',

  // Priority
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
  Medium: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  High: 'bg-rose-50 text-rose-700 border-rose-200',

  // Account status
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function StatusBadge({ value }) {
  const classes = STATUS_MAP[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${classes}`}
    >
      {value}
    </span>
  );
}
