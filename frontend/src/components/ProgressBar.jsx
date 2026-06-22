export default function ProgressBar({ spent, allocated }) {
  const percent = allocated > 0 ? Math.min((spent / allocated) * 100, 100) : spent > 0 ? 100 : 0;
  const ratio = allocated > 0 ? spent / allocated : spent > 0 ? 1 : 0;

  let color = 'bg-green-500';
  if (ratio > 0.9) color = 'bg-red-500';
  else if (ratio > 0.7) color = 'bg-amber-500';

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>{percent.toFixed(0)}% used</span>
        {ratio > 1 && <span className="text-red-600 font-medium">Over budget!</span>}
      </div>
      <div className="h-2.5 w-full rounded-full bg-gray-200 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
    </div>
  );
}
