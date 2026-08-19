export const formatLiters = (liters) => {
  if (!liters && liters !== 0) return '0 L';
  if (liters >= 1000000) return `${(liters / 1000000).toFixed(1)}M L`;
  if (liters >= 1000) return `${(liters / 1000).toFixed(1)}k L`;
  return `${liters.toLocaleString()} L`;
};

export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

export const formatDateTime = (dateString) => {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const getStatusColor = (status) => {
  switch (status) {
    case 'Healthy':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'Irrigation Required':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'Water Stress':
      return 'bg-rose-100 text-rose-800 border-rose-300';
    case 'Recently Irrigated':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'Scheduled':
      return 'bg-indigo-100 text-indigo-800 border-indigo-300';
    case 'Completed':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'Pending':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'Accepted':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'Rejected':
      return 'bg-slate-100 text-slate-700 border-slate-300';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-300';
  }
};
