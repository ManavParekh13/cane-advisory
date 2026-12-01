import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Droplets,
  CloudSun,
  Thermometer,
  Wind,
  Layers,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RefreshCw,
  Info
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES } from '../utils/languages';
import RecommendationCard from '../components/RecommendationCard';
import { formatLiters, formatDate, getStatusColor } from '../utils/formatters';

const Advisory = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [language, setLanguage] = useState(user?.preferredLanguage || 'en');
  const initialPlotId = searchParams.get('plotId');

  const [plots, setPlots] = useState([]);
  const [selectedPlotId, setSelectedPlotId] = useState('');
  const [latestSensors, setLatestSensors] = useState(null);
  const [weather, setWeather] = useState(null);
  const [activeRecommendation, setActiveRecommendation] = useState(null);
  const [recommendationHistory, setRecommendationHistory] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState({ type: '', text: '' });

  // 1. Fetch plots on mount
  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        const [plotsRes, weatherRes] = await Promise.all([
          api.get('/plots'),
          api.get('/weather')
        ]);

        if (plotsRes.data.success && plotsRes.data.data.length > 0) {
          setPlots(plotsRes.data.data);
          const chosenId = initialPlotId && plotsRes.data.data.some(p => p._id === initialPlotId)
            ? initialPlotId
            : plotsRes.data.data[0]._id;
          setSelectedPlotId(chosenId);
        }

        if (weatherRes.data.success) {
          setWeather(weatherRes.data.data.current);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [initialPlotId]);

  // 2. Fetch sensors and recommendations whenever selectedPlotId changes
  useEffect(() => {
    if (!selectedPlotId) return;

    const fetchPlotAdvisoryData = async () => {
      try {
        const [sensorsRes, recsRes] = await Promise.all([
          api.get(`/sensors/${selectedPlotId}/latest`),
          api.get(`/recommendations/${selectedPlotId}`)
        ]);

        if (sensorsRes.data.success) {
          setLatestSensors(sensorsRes.data.data);
        }

        if (recsRes.data.success) {
          setRecommendationHistory(recsRes.data.data);
          // Set active recommendation to first pending or latest
          const pending = recsRes.data.data.find(r => r.status === 'Pending') || recsRes.data.data[0] || null;
          setActiveRecommendation(pending);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchPlotAdvisoryData();
  }, [selectedPlotId]);

  // 3. Generate recommendation via backend engine
  const handleGenerate = async () => {
    if (!selectedPlotId) return;
    try {
      setGenerating(true);
      setNotification({ type: '', text: '' });

      const res = await api.post('/recommendations/generate', { plotId: selectedPlotId, language });
      if (res.data.success) {
        setActiveRecommendation(res.data.data);
        setRecommendationHistory(prev => [res.data.data, ...prev]);
        setNotification({
          type: 'success',
          text: res.data.data.advisorySource === 'gemini'
            ? '✨ New recommendation generated, with an advisory written by Gemini.'
            : '✨ New recommendation generated (advisory from the rule-based fallback).'
        });
      }
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.response?.data?.message || 'Failed to generate recommendation'
      });
    } finally {
      setGenerating(false);
    }
  };

  const selectedPlot = plots.find(p => p._id === selectedPlotId);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Notification banner */}
      {notification.text && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
            notification.type === 'success'
              ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
              : 'bg-rose-100 text-rose-900 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{notification.text}</span>
          </div>
          <button onClick={() => setNotification({ type: '', text: '' })} className="text-slate-500 hover:text-slate-700">✕</button>
        </div>
      )}

      {/* Header & Plot Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              AI Irrigation Advisory Workbench
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
              Engine + Gemini
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            The agronomic engine decides when and how much to irrigate; Gemini explains it in your language.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-600">Select Plot:</label>
            <select
              value={selectedPlotId}
              onChange={(e) => setSelectedPlotId(e.target.value)}
              className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-agri-500"
            >
              {plots.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.plotName} ({p.area} ac - {p.cropStage?.split(' ')[0]})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="advisory-language" className="text-xs font-bold text-slate-600">Language:</label>
            <select
              id="advisory-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-agri-500"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="py-2.5 px-4 rounded-xl bg-agri-800 hover:bg-agri-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-agri-800/20 transition-all hover:scale-105"
          >
            <Sparkles className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Processing Engine...' : 'Generate New Recommendation'}</span>
          </button>
        </div>
      </div>

      {/* Current Real-Time Conditions Grid */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" /> Telemetry & Environmental Inputs for Algorithm
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
            <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              <Droplets className="w-3 h-3 text-blue-500" /> Soil Moisture
            </span>
            <strong className="text-base font-extrabold text-agri-900 mt-1 block">
              {latestSensors?.['Soil Moisture']?.value || 32.5}%
            </strong>
            <span className="text-[10px] text-slate-400">Root-zone probe</span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              <Thermometer className="w-3 h-3 text-amber-500" /> Soil Temp
            </span>
            <strong className="text-base font-extrabold text-slate-800 mt-1 block">
              {latestSensors?.['Soil Temperature']?.value || 24.5}°C
            </strong>
            <span className="text-[10px] text-slate-400">Under-canopy</span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              <CloudSun className="w-3 h-3 text-amber-500" /> Air Temp
            </span>
            <strong className="text-base font-extrabold text-slate-800 mt-1 block">
              {weather?.temperature || 30}°C
            </strong>
            <span className="text-[10px] text-slate-400">Ambient</span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              <Wind className="w-3 h-3 text-blue-400" /> Humidity
            </span>
            <strong className="text-base font-extrabold text-slate-800 mt-1 block">
              {weather?.humidity || 62}%
            </strong>
            <span className="text-[10px] text-slate-400">Vapor Pressure</span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              <CloudSun className="w-3 h-3 text-blue-600" /> Rain Prob.
            </span>
            <strong className="text-base font-extrabold text-slate-800 mt-1 block">
              {weather?.rainProbability || 15}%
            </strong>
            <span className="text-[10px] text-slate-400">Next 48 Hours</span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-limeGreen" /> Crop Stage
            </span>
            <strong className="text-xs font-bold text-slate-800 mt-1 truncate block" title={selectedPlot?.cropStage}>
              {selectedPlot?.cropStage?.split(' ')[0] || 'Grand'}
            </strong>
            <span className="text-[10px] text-slate-400">Kc ~ 1.25</span>
          </div>
        </div>
      </div>

      {/* Active AI Recommendation */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-agri-600" />
          Active Recommendation
        </h2>

        {activeRecommendation ? (
          <RecommendationCard
            recommendation={activeRecommendation}
            onStatusChange={(updated) => {
              setActiveRecommendation(updated);
              setRecommendationHistory(prev => prev.map(r => r._id === updated._id ? updated : r));
            }}
          />
        ) : (
          <div className="p-10 text-center bg-white rounded-3xl border border-slate-100">
            <p className="text-slate-500 text-sm">No recommendation active for this plot.</p>
            <button
              onClick={handleGenerate}
              className="mt-3 px-5 py-2 rounded-xl bg-agri-800 text-white text-xs font-bold"
            >
              Generate Recommendation
            </button>
          </div>
        )}
      </div>

      {/* Recommendation History Table */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-3">
          Recommendation Audit History for {selectedPlot?.plotName}
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3 rounded-l-xl">Generated Date</th>
                <th className="p-3">Action</th>
                <th className="p-3">Target Date</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Water (L)</th>
                <th className="p-3">Soil Moisture</th>
                <th className="p-3">Risk Level</th>
                <th className="p-3 rounded-r-xl">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recommendationHistory.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-6 text-center text-slate-400">
                    No past recommendations generated yet for this plot.
                  </td>
                </tr>
              ) : (
                recommendationHistory.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-medium text-slate-700">{formatDate(rec.createdAt)}</td>
                    <td className="p-3 font-semibold text-slate-900">{rec.actionTitle}</td>
                    <td className="p-3">{formatDate(rec.recommendedDate)} ({rec.recommendedTime || '06:00 AM'})</td>
                    <td className="p-3 font-semibold text-amber-600">{rec.duration} hrs</td>
                    <td className="p-3 font-semibold text-blue-600">{formatLiters(rec.waterRequirement)}</td>
                    <td className="p-3">{rec.soilMoisture}%</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        rec.yieldLossRisk === 'High' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {rec.yieldLossRisk || 'Low'}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusColor(rec.status)}`}>
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Advisory;
