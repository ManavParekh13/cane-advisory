import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Sparkles,
  Droplets,
  Layers,
  Calendar,
  Thermometer,
  Wind,
  ArrowRight,
  Info
} from 'lucide-react';
import FarmMap from '../components/FarmMap';
import api from '../services/api';
import { getStatusColor, formatDate } from '../utils/formatters';

const FarmMapPage = () => {
  const [plots, setPlots] = useState([]);
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPlots = async () => {
      try {
        setLoading(true);
        const res = await api.get('/plots');
        if (res.data.success) {
          setPlots(res.data.data);
          if (res.data.data.length > 0) {
            setSelectedPlot(res.data.data[0]);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlots();
  }, []);

  const handleGenerateAdvisory = (plotId) => {
    navigate(`/advisory?plotId=${plotId}`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Interactive Geospatial Farm Map
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Visual plot polygons, IoT sensor telemetry overlays, and real-time moisture stress zones.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Healthy
          </span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Need Water
          </span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Stress
          </span>
        </div>
      </div>

      {/* Map & Plot Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leaflet Map Canvas */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden min-h-[500px] flex flex-col">
          <FarmMap
            plots={plots}
            onSelectPlot={(plot) => setSelectedPlot(plot)}
            onGenerateAdvisory={handleGenerateAdvisory}
          />
        </div>

        {/* Selected Plot Inspector Side Panel */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
          {selectedPlot ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    {selectedPlot.plotName}
                  </h3>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getStatusColor(selectedPlot.status)}`}>
                    {selectedPlot.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {selectedPlot.farmId?.farmName || 'Sugarcane Farm'} • {selectedPlot.area} Acres
                </p>
              </div>

              {/* Moisture Gauge Box */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1 text-agri-900">
                    <Droplets className="w-4 h-4 text-blue-500" /> Soil Moisture Level
                  </span>
                  <span className="text-sm font-extrabold text-agri-900">
                    {selectedPlot.latestSensors?.soilMoisture || 34}%
                  </span>
                </div>
                <div className="w-full bg-emerald-200/60 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="h-2.5 bg-agri-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, selectedPlot.latestSensors?.soilMoisture || 34))}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  {selectedPlot.latestSensors?.soilMoisture < 28
                    ? '⚠️ Moisture deficit critical. Stalk growth will decelerate.'
                    : '✅ Root-zone water availability is adequate for stomatal conductance.'}
                </p>
              </div>

              {/* Environmental Telemetry Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase block">Air Temp</span>
                  <strong className="text-slate-800 text-sm mt-0.5 block">
                    {selectedPlot.latestSensors?.temperature || 29.5}°C
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase block">Relative Humidity</span>
                  <strong className="text-slate-800 text-sm mt-0.5 block">
                    {selectedPlot.latestSensors?.humidity || 65}%
                  </strong>
                </div>
              </div>

              {/* Agronomic Details */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Sugarcane Variety:</span>
                  <strong className="text-slate-800">{selectedPlot.cropVariety}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Growth Stage:</span>
                  <strong className="text-slate-800">{selectedPlot.cropStage}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Soil Type:</span>
                  <strong className="text-slate-800">{selectedPlot.soilType}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">GPS Coordinates:</span>
                  <strong className="text-slate-800 font-mono text-[11px]">
                    {selectedPlot.latitude?.toFixed(4)}, {selectedPlot.longitude?.toFixed(4)}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-400 text-xs">
              Click on any plot marker on the map to inspect telemetry
            </div>
          )}

          {selectedPlot && (
            <button
              onClick={() => handleGenerateAdvisory(selectedPlot._id)}
              className="w-full mt-6 py-3 px-4 rounded-xl bg-agri-800 hover:bg-agri-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-agri-800/25 transition-all hover:scale-[1.02]"
            >
              <Sparkles className="w-4 h-4 text-limeGreen" />
              Generate AI Irrigation Advisory
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FarmMapPage;
