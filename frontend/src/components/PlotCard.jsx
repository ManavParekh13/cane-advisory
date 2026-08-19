import React from 'react';
import {
  Layers,
  Droplets,
  Thermometer,
  Wind,
  Calendar,
  Sparkles,
  MapPin,
  Edit,
  Trash2
} from 'lucide-react';
import { getStatusColor, formatDate } from '../utils/formatters';

const PlotCard = ({ plot, onSelect, onEdit, onDelete, onGenerateRec }) => {
  const moisture = plot.latestSensors?.soilMoisture || 34;
  const temp = plot.latestSensors?.temperature || 29;
  const humidity = plot.latestSensors?.humidity || 65;

  const getMoistureBarColor = (val) => {
    if (val < 25) return 'bg-rose-500';
    if (val < 35) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-extrabold text-slate-900 text-base">{plot.plotName}</h4>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusColor(plot.status)}`}>
                {plot.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-slate-400" />
              {plot.farmId?.farmName || 'Sugarcane Farm'} • {plot.area} Acres
            </p>
          </div>

          {(onEdit || onDelete) && (
            <div className="flex items-center gap-1 text-slate-400">
              {onEdit && (
                <button
                  onClick={() => onEdit(plot)}
                  className="p-1.5 hover:text-agri-700 hover:bg-slate-100 rounded-lg"
                  title="Edit Plot"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(plot._id)}
                  className="p-1.5 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                  title="Delete Plot"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Variety & Stage */}
        <div className="mt-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
          <div className="flex justify-between text-slate-600">
            <span className="text-slate-400 font-medium">Variety:</span>
            <strong className="text-slate-800">{plot.cropVariety || 'Co 86032 (Nira)'}</strong>
          </div>
          <div className="flex justify-between text-slate-600">
            <span className="text-slate-400 font-medium">Crop Stage:</span>
            <strong className="text-slate-800">{plot.cropStage || 'Grand Growth'}</strong>
          </div>
        </div>

        {/* Live Soil Moisture Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between items-center text-xs font-semibold mb-1">
            <span className="text-slate-500 flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-blue-500" /> Soil Moisture
            </span>
            <span className="text-slate-800 font-bold">{moisture}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-2 rounded-full transition-all duration-500 ${getMoistureBarColor(moisture)}`}
              style={{ width: `${Math.min(100, Math.max(5, moisture))}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>20% Wilting</span>
            <span>48% Field Capacity</span>
          </div>
        </div>

        {/* Sensor Chips */}
        <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-50">
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 text-xs">
            <Thermometer className="w-4 h-4 text-amber-500" />
            <div>
              <span className="text-[10px] text-slate-400 block">Soil Temp</span>
              <strong className="text-slate-800">{temp}°C</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 text-xs">
            <Wind className="w-4 h-4 text-blue-400" />
            <div>
              <span className="text-[10px] text-slate-400 block">Humidity</span>
              <strong className="text-slate-800">{humidity}%</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Footer CTA */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
        {onGenerateRec && (
          <button
            onClick={() => onGenerateRec(plot._id)}
            className="flex-1 py-2 px-3 rounded-xl bg-agri-800 hover:bg-agri-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm shadow-agri-800/20 transition-all hover:scale-[1.02]"
          >
            <Sparkles className="w-3.5 h-3.5 text-limeGreen" />
            Get AI Advisory
          </button>
        )}
        {onSelect && (
          <button
            onClick={() => onSelect(plot)}
            className="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            Details
          </button>
        )}
      </div>
    </div>
  );
};

export default PlotCard;
