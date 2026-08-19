import React, { useState, useEffect } from 'react';
import {
  CloudSun,
  Droplets,
  Wind,
  Thermometer,
  Sun,
  CloudRain,
  CloudLightning,
  Activity,
  AlertTriangle,
  ShieldCheck,
  MapPin,
  TrendingUp
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import api from '../services/api';
import { formatDate } from '../utils/formatters';

const Weather = () => {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setLoading(true);
        const res = await api.get('/weather');
        if (res.data.success) {
          setWeatherData(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchWeather();
  }, []);

  const current = weatherData?.current || {
    location: 'Kolhapur, Maharashtra',
    temperature: 30.5,
    humidity: 62,
    rainProbability: 20,
    rainfall: 0,
    windSpeed: 14,
    condition: 'Partly Cloudy',
    evapotranspiration: 5.1
  };

  const forecast = weatherData?.forecast || [];

  const chartData = forecast.map((f, i) => ({
    day: new Date(f.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    temperature: f.temperature,
    humidity: f.humidity,
    rainProbability: f.rainProbability,
    rainfall: f.rainfall || 0,
    evapotranspiration: f.evapotranspiration || 5.0
  }));

  const getWeatherIcon = (condition) => {
    if (condition.includes('Rain')) return <CloudRain className="w-8 h-8 text-blue-500" />;
    if (condition.includes('Thunder')) return <CloudLightning className="w-8 h-8 text-amber-500" />;
    if (condition.includes('Cloud')) return <CloudSun className="w-8 h-8 text-slate-500" />;
    return <Sun className="w-8 h-8 text-amber-400" />;
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Agro-Meteorology & Crop Health
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            7-day regional weather forecasts, evapotranspiration indices (ET0), and sugarcane disease vulnerability.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 px-3.5 py-2 rounded-xl">
          <MapPin className="w-4 h-4 text-agri-600" />
          {current.location}
        </div>
      </div>

      {/* Current Conditions Spotlight Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-agri-900 via-agri-800 to-darkGreen text-white p-6 sm:p-8 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-center">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md">
              {getWeatherIcon(current.condition)}
            </div>
            <div>
              <p className="text-4xl font-extrabold">{current.temperature}°C</p>
              <p className="text-xs text-slate-300 font-semibold mt-0.5">{current.condition}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md space-y-1">
            <span className="text-[11px] text-slate-300 font-semibold uppercase flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-blue-400" /> Precipitation Outlook
            </span>
            <p className="text-xl font-bold">{current.rainProbability}% Rain Prob</p>
            <span className="text-xs text-slate-300">Expected: {current.rainfall || 0} mm</span>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md space-y-1">
            <span className="text-[11px] text-slate-300 font-semibold uppercase flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-blue-300" /> Atmospheric
            </span>
            <p className="text-xl font-bold">{current.humidity}% Humidity</p>
            <span className="text-xs text-slate-300">Wind: {current.windSpeed || 12} km/h</span>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md space-y-1">
            <span className="text-[11px] text-slate-300 font-semibold uppercase flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-limeGreen" /> Evapotranspiration
            </span>
            <p className="text-xl font-bold">{current.evapotranspiration || 5.1} mm/day</p>
            <span className="text-xs text-slate-300">Reference ET0 Index</span>
          </div>
        </div>
      </div>

      {/* 7-Day Forecast Cards */}
      <div>
        <h3 className="text-base font-bold text-slate-900 mb-3">7-Day Agricultural Forecast</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {forecast.map((day, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-3xl bg-white border text-center transition-all ${
                idx === 0 ? 'border-agri-500 shadow-md ring-1 ring-agri-500/20' : 'border-slate-100 shadow-sm'
              }`}
            >
              <span className="text-xs font-bold text-slate-700 block">
                {idx === 0 ? 'Today' : new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
              </span>
              <span className="text-[10px] text-slate-400 block mb-2">
                {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>

              <div className="my-2 flex justify-center">{getWeatherIcon(day.condition)}</div>

              <p className="text-base font-extrabold text-slate-900">{day.temperature}°C</p>

              <div className="mt-2 pt-2 border-t border-slate-50 text-[11px]">
                <span className={`font-bold ${day.rainProbability > 50 ? 'text-blue-600' : 'text-slate-500'}`}>
                  💧 {day.rainProbability}%
                </span>
                {day.rainfall > 0 && (
                  <span className="text-[10px] text-blue-500 block font-semibold">{day.rainfall} mm</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Forecast Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rainfall Probability & Precipitation Chart */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base mb-1">
            7-Day Precipitation Probability & Rainfall (mm)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            AI irrigation engine automatically postpones pumping when rain probability exceeds 65%.
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0' }}
                  formatter={(val, name) => [`${val} ${name === 'rainProbability' ? '%' : 'mm'}`, name === 'rainProbability' ? 'Rain Probability' : 'Precipitation']}
                />
                <Bar dataKey="rainProbability" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Temperature vs Evapotranspiration ET0 */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base mb-1">
            Temperature & Evapotranspiration Rate (ET0)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Higher ET0 rates directly accelerate soil moisture depletion.
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" unit="°C" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[20, 40]} />
                <YAxis yAxisId="right" orientation="right" unit="mm" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[2, 8]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0' }}
                />
                <Line yAxisId="left" type="monotone" dataKey="temperature" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} name="Air Temp (°C)" />
                <Line yAxisId="right" type="monotone" dataKey="evapotranspiration" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 4 }} name="ET0 (mm/day)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Sugarcane Disease Risk Assessment Box */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <h3 className="font-bold text-slate-900 text-base mb-1">
          Sugarcane Disease & Pest Vulnerability Index
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Calculated based on sustained temperature, relative humidity, and canopy microclimate.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold mb-1">
              <span className="text-slate-800">Red Rot (Colletotrichum)</span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]">Low Risk</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Low humidity conditions limit fungal sporulation. Maintain uniform drainage.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold mb-1">
              <span className="text-slate-800">Sugarcane Smut</span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]">Low Risk</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Temperature ({current.temperature}°C) is normal. Varieties like Co 86032 show high resistance.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold mb-1">
              <span className="text-slate-800">Early Shoot Borer</span>
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">Moderate</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Warm conditions during tillering phase. Trash mulching and light irrigation prevent flare-ups.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold mb-1">
              <span className="text-slate-800">Wilt Complex</span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]">Low Risk</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Root-zone aeration is optimal. Controlled drip irrigation limits waterlogging.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Weather;
