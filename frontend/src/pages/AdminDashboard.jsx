import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Users,
  Layers,
  Sparkles,
  Droplets,
  BellRing,
  Trash2,
  MapPin,
  TrendingUp,
  Activity,
  PlusCircle,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import api from '../services/api';
import Modal from '../components/Modal';
import StatCard from '../components/StatCard';
import { formatDate } from '../utils/formatters';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [alertForm, setAlertForm] = useState({
    title: '',
    message: '',
    type: 'warning',
    severity: 'High'
  });
  const [notification, setNotification] = useState({ type: '', text: '' });

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes] = await Promise.all([
        api.get('/stats/admin'),
        api.get('/users')
      ]);

      if (statsRes.data.success) setStats(statsRes.data.data);
      if (usersRes.data.success) setUsers(usersRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleBroadcastAlert = async (e) => {
    e.preventDefault();
    try {
      await api.post('/alerts/broadcast', alertForm);
      setNotification({ type: 'success', text: 'Alert broadcasted to all farmers in system' });
      setIsAlertModalOpen(false);
      setAlertForm({ title: '', message: '', type: 'warning', severity: 'High' });
    } catch (err) {
      setNotification({ type: 'error', text: err.response?.data?.message || 'Error broadcasting alert' });
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user and all their farm data?')) return;
    try {
      await api.delete(`/users/${userId}`);
      setNotification({ type: 'success', text: 'User removed from platform' });
      fetchAdminData();
    } catch (err) {
      console.error(err);
    }
  };

  const stageChartData = stats?.stagesBreakdown?.map((s) => ({
    stage: s._id ? s._id.split(' ')[0] : 'Unknown',
    plots: s.count,
    acres: s.totalArea
  })) || [];

  const locationColors = ['#166534', '#22c55e', '#84cc16', '#3b82f6', '#f59e0b', '#8b5cf6'];
  const locationChartData = stats?.farmsByLocation?.map((loc, idx) => ({
    name: loc._id ? loc._id.split(',')[0] : 'Region',
    value: loc.count,
    color: locationColors[idx % locationColors.length]
  })) || [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Alert banner */}
      {notification.text && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
            notification.type === 'success' ? 'bg-emerald-100 text-emerald-900 border border-emerald-200' : 'bg-rose-100 text-rose-900 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{notification.text}</span>
          </div>
          <button onClick={() => setNotification({ type: '', text: '' })} className="text-slate-500 hover:text-slate-700">✕</button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Agronomy & Admin Command Center
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-900 border border-indigo-200">
              Agronomist Superuser
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            System-wide sugarcane crop surveillance, IoT telemetry aggregates, and regional alert broadcaster.
          </p>
        </div>

        <button
          onClick={() => setIsAlertModalOpen(true)}
          className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all hover:scale-105"
        >
          <BellRing className="w-4 h-4" />
          Broadcast Regional Alert
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        <StatCard
          title="Total Farmers"
          value={`${stats?.totalFarmers || 5}`}
          subtitle="Registered users"
          icon={Users}
          colorScheme="emerald"
        />

        <StatCard
          title="Total Farms"
          value={`${stats?.totalFarms || 8}`}
          subtitle="Across 4 states"
          icon={Layers}
          colorScheme="blue"
        />

        <StatCard
          title="Active Plots"
          value={`${stats?.totalPlots || 15}`}
          subtitle="Sugarcane parcels"
          icon={Activity}
          colorScheme="emerald"
        />

        <StatCard
          title="IoT Sensors"
          value={`${stats?.activeSensorsCount || 60}`}
          subtitle="Telemetry nodes"
          icon={Droplets}
          colorScheme="indigo"
        />

        <StatCard
          title="Pending Recs"
          value={`${stats?.pendingRecommendations || 3}`}
          subtitle="Awaiting action"
          icon={Sparkles}
          colorScheme="amber"
        />

        <StatCard
          title="Water Stress Plots"
          value={`${stats?.waterStressPlots || 2}`}
          subtitle="Need immediate irrigation"
          icon={AlertTriangle}
          trend={stats?.waterStressPlots > 0 ? 'Urgent' : 'Low'}
          trendPositive={stats?.waterStressPlots === 0}
          colorScheme={stats?.waterStressPlots > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {/* System Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sugarcane Growth Stages Breakdown */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-bold text-slate-900 text-base mb-1">
            Sugarcane Growth Stage Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Plots & Total Acreage across Tillering, Grand Growth, and Maturation.
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="plots" fill="#166534" radius={[6, 6, 0, 0]} name="Plots Count" />
                <Bar dataKey="acres" fill="#84cc16" radius={[6, 6, 0, 0]} name="Total Acres" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Regional Farm Geographic Distribution */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base mb-1">
              Farms by Agricultural Region
            </h3>
            <p className="text-xs text-slate-500 mb-2">Kolhapur, Sangli, Pune, Belagavi, Meerut belts.</p>

            <div className="h-48 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={locationChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {locationChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
              {locationChartData.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600 truncate">{item.name} ({item.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Registered Users & Farmers Table */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-3">
          Registered Farmers & Agronomist Users ({users.length})
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3 rounded-l-xl">User Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Role</th>
                <th className="p-3">Language</th>
                <th className="p-3">Location</th>
                <th className="p-3 rounded-r-xl text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3 font-bold text-slate-900">{u.name}</td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">{u.phone || 'N/A'}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      u.role === 'admin' ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="p-3 uppercase font-semibold text-slate-700">{u.preferredLanguage || 'en'}</td>
                  <td className="p-3 text-slate-500">{u.location}</td>
                  <td className="p-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => handleDeleteUser(u._id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete User"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Broadcast Alert Modal */}
      <Modal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        title="Broadcast Regional Agro Alert to Farmers"
      >
        <form onSubmit={handleBroadcastAlert} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Alert Title</label>
            <input
              type="text"
              required
              value={alertForm.title}
              onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })}
              placeholder="e.g. 🌧️ Heavy Showers Expected Across Western Maharashtra"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Detailed Message / Advisory</label>
            <textarea
              required
              rows={3}
              value={alertForm.message}
              onChange={(e) => setAlertForm({ ...alertForm, message: e.target.value })}
              placeholder="Postpone irrigation pumping for 48 hours to conserve ground water and prevent stalk root waterlogging."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Alert Type</label>
              <select
                value={alertForm.type}
                onChange={(e) => setAlertForm({ ...alertForm, type: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="info">Info (Blue)</option>
                <option value="warning">Warning (Yellow)</option>
                <option value="danger">Critical (Red)</option>
                <option value="success">Advisory Clear (Green)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Severity Level</label>
              <select
                value={alertForm.severity}
                onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAlertModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md"
            >
              Emit Regional Broadcast
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminDashboard;
