import React from 'react';

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendPositive,
  colorScheme = 'emerald'
}) => {
  const getColors = () => {
    switch (colorScheme) {
      case 'blue':
        return {
          iconBg: 'bg-blue-50 text-blue-600',
          border: 'border-blue-100',
          accent: 'text-blue-600'
        };
      case 'amber':
        return {
          iconBg: 'bg-amber-50 text-amber-600',
          border: 'border-amber-100',
          accent: 'text-amber-600'
        };
      case 'rose':
        return {
          iconBg: 'bg-rose-50 text-rose-600',
          border: 'border-rose-100',
          accent: 'text-rose-600'
        };
      case 'indigo':
        return {
          iconBg: 'bg-indigo-50 text-indigo-600',
          border: 'border-indigo-100',
          accent: 'text-indigo-600'
        };
      default:
        return {
          iconBg: 'bg-emerald-50 text-emerald-600',
          border: 'border-emerald-100',
          accent: 'text-emerald-600'
        };
    }
  };

  const scheme = getColors();

  return (
    <div className={`bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
          <h4 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tracking-tight">{value}</h4>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl ${scheme.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-3 pt-2.5 border-t border-slate-50 flex items-center justify-between text-xs">
          {subtitle && <span className="text-slate-500 font-medium">{subtitle}</span>}
          {trend && (
            <span
              className={`font-semibold px-1.5 py-0.5 rounded text-[11px] ${
                trendPositive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default StatCard;
