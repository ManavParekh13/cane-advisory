import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Droplets,
  Calendar,
  Sparkles,
  Activity,
  CloudSun,
  Layers,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  Clock
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import StatCard from '../components/StatCard';
import RecommendationCard from '../components/RecommendationCard';
import PlotCard from '../components/PlotCard';
import api from '../services/api';
import { formatLiters, formatDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [plots, setPlots] = useState([]);
  const [recommendation, setRecommendation] = useState(null);
  const [historyChartData, setHistoryChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // 1. Fetch farmer stats
      const statsRes = await api.get('/stats/farmer');
      if (statsRes.data.success) {
        setStats(statsRes.data.data);
      }

      // 2. Fetch farmer plots
      const plotsRes = await api.get('/plots');
      if (plotsRes.data.success) {
        setPlots(plotsRes.data.data);

        // Fetch historical telemetry for the first plot for charting
        if (plotsRes.data.data.length > 0) {
          const firstPlotId = plotsRes.data.data[0]._id;
          const histRes = await api.get(`/sensors/${firstPlotId}/history?range=7d`);
          if (histRes.data.success) {
            setHistoryChartData(histRes.data.data);
          }
        }
      }

      // 3. Fetch latest AI recommendation
      const recRes = await api.get('/recommendations');
      if (recRes.data.success && recRes.data.data.length > 0) {
        const pendingRec = recRes.data.data.find((r) => r.status === 'Pending') || recRes.data.data[0];
        setRecommendation(pendingRec);
      }
    } catch (err) {
      console.error('Error loading dashboard data', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000); // 30s auto polling
    return () => clearInterval(interval);
  }, []);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await api.post('/sensors/simulate/trigger');
    await fetchDashboardData();
  };

  const handleRecommendationStatusChange = (updatedRec) => {
    setRecommendation(updatedRec);
    fetchDashboardData();
  };

  const handleGenerateAdvisoryForPlot = async (plotId) => {
    navigate(`/advisory?plotId=${plotId}`);
  };

  // Mock weekly water usage breakdown for chart
  const weeklyWaterData = [
    { day: 'Mon', water: 4200, rain: 0 },
    { day: 'Tue', water: 5800, rain: 0 },
    { day: 'Wed', water: 3100, rain: 4.5 },
    { day: 'Thu', water: 0, rain: 18.0 },
    { day: 'Fri', water: 4500, rain: 0 },
    { day: 'Sat', water: 5200, rain: 0 },
    { day: 'Sun', water: 4800, rain: 0 },
  ];

  const pieData = [
    { name: 'Healthy Plots', value: plots.filter((p) => p.status === 'Healthy').length || 3, color: '#22c55e' },
    { name: 'Irrigation Needed', value: plots.filter((p) => p.status === 'Irrigation Required').length || 1, color: '#f59e0b' },
    { name: 'Water Stress', value: plots.filter((p) => p.status === 'Water Stress').length || 1, color: '#ef4444' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Welcome Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Namaste, {user?.name || 'Farmer'} 👋
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-agri-800 border border-emerald-200">
              Active Season
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Monitoring <strong className="text-slate-800">{stats?.totalPlots || plots.length} sugarcane plots</strong> across{' '}
            <strong className="text-slate-800">{stats?.totalArea || 0} acres</strong> in {user?.location || 'Maharashtra'}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Sensors'}</span>
          </button>
          <Link
            to="/advisory"
            className="py-2.5 px-4 rounded-xl bg-agri-800 hover:bg-agri-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-agri-800/20 transition-all hover:scale-105"
          >
            <Sparkles className="w-3.5 h-3.5 text-limeGreen" />
            <span>AI Advisory Hub</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard
          title="Avg Soil Moisture"
          value={`${stats?.avgMoisture || 34.5}%`}
          subtitle="Target: 45–50% Field Cap."
          icon={Droplets}
          trend={stats?.avgMoisture < 28 ? 'Critical Low' : 'Optimal'}
          trendPositive={stats?.avgMoisture >= 28}
          colorScheme={stats?.avgMoisture < 28 ? 'rose' : 'emerald'}
        />

        <StatCard
          title="Next Irrigation"
          value={stats?.nextIrrigation ? `${formatDate(stats.nextIrrigation.scheduledDate)}` : 'Tomorrow'}
          subtitle={stats?.nextIrrigation ? `${stats.nextIrrigation.startTime} (${stats.nextIrrigation.duration} hrs)` : '06:00 AM (2.5 hrs)'}
          icon={Clock}
          colorScheme="blue"
        />

        <StatCard
          title="Est. Water Req."
          value={recommendation ? formatLiters(recommendation.waterRequirement) : '4,800 L'}
          subtitle="Plot A-101 root refill"
          icon={Activity}
          colorScheme="amber"
        />

        <StatCard
          title="Crop Health"
          value={`${stats?.cropHealthIndex || 91}%`}
          subtitle="Vitality Index"
          icon={TrendingUp}
          trend="Good Vitality"
          trendPositive={true}
          colorScheme="emerald"
        />

        <StatCard
          title="Water Stress Plots"
          value={stats?.stressPlotsCount !== undefined ? `${stats.stressPlotsCount}` : '1'}
          subtitle="Needing attention"
          icon={AlertTriangle}
          trend={stats?.stressPlotsCount > 0 ? 'Requires Action' : 'All Healthy'}
          trendPositive={stats?.stressPlotsCount === 0}
          colorScheme={stats?.stressPlotsCount > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {/* AI Recommendation Spotlight Card */}
      {recommendation ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-agri-600" />
              Latest AI Irrigation Recommendation
            </h2>
            <Link to="/advisory" className="text-xs font-semibold text-agri-700 hover:text-agri-800 flex items-center gap-1">
              View all recommendations <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <RecommendationCard
            recommendation={recommendation}
            onStatusChange={handleRecommendationStatusChange}
            onModify={() => navigate('/irrigation')}
          />
        </div>
      ) : (
        <div className="p-8 text-center bg-white rounded-3xl border border-slate-100">
          <Sparkles className="w-8 h-8 text-agri-500 mx-auto mb-2" />
          <p className="font-bold text-slate-800 text-sm">No Pending Recommendations</p>
          <p className="text-xs text-slate-500 mt-1">Generate a fresh recommendation for your sugarcane plots.</p>
          <Link
            to="/advisory"
            className="inline-flex items-center gap-1.5 mt-4 py-2 px-4 rounded-xl bg-agri-800 text-white text-xs font-bold"
          >
            Generate AI Recommendation
          </Link>
        </div>
      )}

      {/* Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Soil Moisture 7-Day Trend Chart */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Soil Moisture & Temperature Telemetry Trend
              </h3>
              <p className="text-xs text-slate-500">
                Continuous IoT sensor readings vs Field Capacity threshold
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
              Plot A-101
            </span>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyChartData.length > 0 ? historyChartData : [
                { time: 'Aug 14', soilMoisture: 42, temperature: 29 },
                { time: 'Aug 15', soilMoisture: 38, temperature: 31 },
                { time: 'Aug 16', soilMoisture: 35, temperature: 32 },
                { time: 'Aug 17', soilMoisture: 52, temperature: 28 }, // irrigated
                { time: 'Aug 18', soilMoisture: 45, temperature: 30 },
                { time: 'Aug 19', soilMoisture: 36, temperature: 31 },
                { time: 'Aug 20', soilMoisture: 28, temperature: 33 },
              ]}>
                <defs>
                  <linearGradient id="moistureGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[10, 70]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                  formatter={(val, name) => [`${val} ${name === 'soilMoisture' ? '%' : '°C'}`, name === 'soilMoisture' ? 'Soil Moisture' : 'Temperature']}
                />
                <Area type="monotone" dataKey="soilMoisture" stroke="#16a34a" strokeWidth={2.5} fillOpacity={1} fill="url(#moistureGrad)" />
                <Area type="monotone" dataKey="temperature" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" fillOpacity={1} fill="url(#tempGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Plot Status Health Donut */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">
              Plot Moisture Status
            </h3>
            <p className="text-xs text-slate-500">Distribution across active acreage</p>

            <div className="h-48 w-full relative mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-extrabold text-slate-900">{plots.length}</span>
                <span className="text-[10px] text-slate-500 font-semibold uppercase">Plots</span>
              </div>
            </div>

            <div className="space-y-2 mt-2">
              {pieData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-600 font-medium">{item.name}</span>
                  </div>
                  <strong className="text-slate-900">{item.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <Link
            to="/map"
            className="w-full mt-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
          >
            Open Interactive Map <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Plots Overview Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Your Sugarcane Plots</h3>
            <p className="text-xs text-slate-500">Live IoT telemetry & agronomic status</p>
          </div>
          <Link
            to="/farms"
            className="text-xs font-bold text-agri-700 hover:text-agri-800 flex items-center gap-1"
          >
            Manage Plots & Farms <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {plots.map((plot) => (
            <PlotCard
              key={plot._id}
              plot={plot}
              onGenerateRec={handleGenerateAdvisoryForPlot}
              onSelect={(p) => navigate(`/advisory?plotId=${p._id}`)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
