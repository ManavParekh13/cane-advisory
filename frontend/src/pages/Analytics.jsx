import React, { useEffect, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { BarChart3, Droplets, CheckCircle2, Layers, Info, AlertTriangle } from 'lucide-react';
import api from '../services/api';

const AXIS = { fill: '#94a3b8', fontSize: 11 };
const GRID = 'rgba(255,255,255,0.06)';
const TOOLTIP = {
  contentStyle: { background: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#e2e8f0', fontSize: 12 },
  labelStyle: { color: '#ffffff' }
};

const fmtLitres = (l) => (l >= 1e6 ? `${(l / 1e6).toFixed(1)} M L` : l >= 1e3 ? `${Math.round(l / 1e3)} k L` : `${l} L`);
const monthLabel = (m) => new Date(`${m}-01T00:00:00Z`).toLocaleString('en-IN', { month: 'short', timeZone: 'UTC' });

const Kpi = ({ icon: Icon, label, value, hint }) => (
  <div className="glass-panel p-5">
    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
      <Icon className="w-4 h-4 text-agri-500" aria-hidden="true" /> {label}
    </div>
    <p className="text-2xl font-bold text-white mt-2">{value}</p>
    {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
  </div>
);

const Breakdown = ({ title, counts }) => {
  const entries = Object.entries(counts || {}).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  return (
    <div className="glass-panel p-5">
      <h3 className="text-sm font-semibold mb-3">{title}</h3>
      {total === 0 ? (
        <p className="text-xs text-slate-500">No recommendations yet.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map(([k, n]) => (
            <li key={k}>
              <div className="flex justify-between text-xs text-slate-600 mb-1">
                <span>{k === 'gemini' ? 'Gemini' : k === 'rule-based' ? 'Rule-based fallback' : k}</span>
                <span>{n}</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100">
                <div className="h-1.5 rounded-full bg-gradient-to-r from-agri-500 to-cyan-400" style={{ width: `${(n / total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const Analytics = () => {
  const [state, setState] = useState({ loading: true, error: '', data: null });

  useEffect(() => {
    api
      .get('/stats/analytics')
      .then((res) => setState({ loading: false, error: '', data: res.data.data }))
      .catch((err) =>
        setState({ loading: false, error: err.response?.data?.message || 'Could not load analytics.', data: null })
      );
  }, []);

  const { loading, error, data } = state;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold text-gradient flex items-center gap-3">
          <BarChart3 className="w-7 h-7 text-agri-500" aria-hidden="true" /> Analytics
        </h1>
        <p className="text-sm text-slate-500 mt-1">Computed from the irrigations, recommendations and sensor readings stored for your plots.</p>
      </header>

      {loading && <div className="glass-panel h-40 animate-pulse" aria-busy="true" aria-label="Loading analytics" />}
      {error && (
        <div role="alert" className="glass-panel p-5 text-sm text-rose-700 flex gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5" /> {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Kpi icon={Layers} label="Plots" value={data.summary.plots} hint={`${data.summary.acres} acres monitored`} />
            <Kpi
              icon={Droplets}
              label="Water recommended"
              value={fmtLitres(data.summary.waterRecommendedLitres)}
              hint="by the engine, last 6 months"
            />
            <Kpi
              icon={Droplets}
              label="Water applied"
              value={fmtLitres(data.summary.waterAppliedLitres)}
              hint="recorded irrigations up to today"
            />
            <Kpi
              icon={CheckCircle2}
              label="Advice accepted"
              value={data.summary.acceptanceRate === null ? '—' : `${data.summary.acceptanceRate}%`}
              hint={`${data.summary.recommendations} recommendations · ${data.summary.irrigationsCompleted} irrigations done`}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <section className="glass-panel p-5" aria-labelledby="water-chart">
              <h2 id="water-chart" className="text-base font-semibold mb-1">Water recommended vs applied</h2>
              <p className="text-xs text-slate-500 mb-4">Litres per month, last 6 months</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.water.map((w) => ({ ...w, label: monthLabel(w.month) }))}>
                    <CartesianGrid stroke={GRID} vertical={false} />
                    <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
                    <YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={fmtLitres} width={60} />
                    <Tooltip {...TOOLTIP} formatter={(v) => `${Number(v).toLocaleString('en-IN')} L`} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                    <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                    <Bar dataKey="recommendedLitres" name="Recommended by the engine" fill="#00d2ff" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="appliedLitres" name="Applied" fill="#00ff88" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="glass-panel p-5" aria-labelledby="moisture-chart">
              <h2 id="moisture-chart" className="text-base font-semibold mb-1">Average soil moisture</h2>
              <p className="text-xs text-slate-500 mb-4">Daily average across your plots, last 14 days</p>
              <div className="h-64">
                {data.moistureTrend.length === 0 ? (
                  <p className="text-sm text-slate-500">No sensor readings in the last 14 days.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.moistureTrend}>
                      <CartesianGrid stroke={GRID} vertical={false} />
                      <XAxis dataKey="date" tick={AXIS} axisLine={false} tickLine={false} tickFormatter={(d) => d.slice(5)} />
                      <YAxis tick={AXIS} axisLine={false} tickLine={false} unit="%" width={45} domain={[0, 'auto']} />
                      <Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} />
                      <Line type="monotone" dataKey="avgMoisture" name="Soil moisture" stroke="#00d2ff" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Breakdown title="Recommendations by urgency" counts={data.recommendationsByUrgency} />
            <Breakdown title="Recommendations by status" counts={data.recommendationsByStatus} />
            <Breakdown title="Who wrote the advisory" counts={data.advisorySources} />
          </div>

          <section className="glass-panel p-5 text-xs text-slate-500 space-y-1" aria-label="Method">
            <p className="flex items-center gap-1.5 font-semibold text-slate-700">
              <Info className="w-4 h-4 text-cyan-400" /> How these numbers are calculated
            </p>
            <p><strong className="text-slate-700">Recommended:</strong> {data.method.recommended}.</p>
            <p><strong className="text-slate-700">Applied:</strong> {data.method.applied}.</p>
            <p>{data.method.note}.</p>
          </section>
        </>
      )}
    </div>
  );
};

export default Analytics;
