import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Plus,
  Droplets,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Layers,
  Sparkles,
  Trash2,
  Check
} from 'lucide-react';
import api from '../services/api';
import Modal from '../components/Modal';
import { formatLiters, formatDate, getStatusColor } from '../utils/formatters';

const IrrigationHistory = () => {
  const [irrigations, setIrrigations] = useState([]);
  const [plots, setPlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [form, setForm] = useState({
    plotId: '',
    scheduledDate: new Date().toISOString().split('T')[0],
    startTime: '06:00 AM',
    duration: 2.5,
    waterQuantity: 5000,
    source: 'Manual Schedule',
    notes: 'Scheduled by farmer'
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [irrigationsRes, plotsRes] = await Promise.all([
        api.get('/irrigation'),
        api.get('/plots')
      ]);

      if (irrigationsRes.data.success) setIrrigations(irrigationsRes.data.data);
      if (plotsRes.data.success && plotsRes.data.data.length > 0) {
        setPlots(plotsRes.data.data);
        if (!form.plotId) setForm(prev => ({ ...prev, plotId: plotsRes.data.data[0]._id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/irrigation', form);
      setMessage({ type: 'success', text: 'Irrigation scheduled successfully!' });
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Error scheduling irrigation' });
    }
  };

  const handleMarkComplete = async (id) => {
    try {
      await api.put(`/irrigation/${id}`, { status: 'Completed' });
      setMessage({ type: 'success', text: 'Irrigation cycle marked as Completed and telemetry updated' });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this irrigation record?')) return;
    try {
      await api.delete(`/irrigation/${id}`);
      setMessage({ type: 'success', text: 'Irrigation record removed' });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredIrrigations = filter === 'All'
    ? irrigations
    : irrigations.filter(i => i.status === filter);

  const totalWaterUsed = irrigations
    .filter(i => i.status === 'Completed')
    .reduce((sum, i) => sum + (i.waterQuantity || 0), 0);

  const completedCount = irrigations.filter(i => i.status === 'Completed').length;
  const scheduledCount = irrigations.filter(i => i.status === 'Scheduled').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Alert banner */}
      {message.text && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
            message.type === 'success' ? 'bg-emerald-100 text-emerald-900 border border-emerald-200' : 'bg-rose-100 text-rose-900 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage({ type: '', text: '' })} className="text-slate-500 hover:text-slate-700">✕</button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Irrigation Logs & Pump Schedules
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track historical water consumption, manage upcoming pump runs, and verify root-zone delivery.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="py-2.5 px-4 rounded-xl bg-agri-800 hover:bg-agri-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-agri-800/20 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4 text-limeGreen" />
          Schedule Manual Irrigation
        </button>
      </div>

      {/* Summary KPI Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Water Delivered</span>
            <strong className="text-2xl font-extrabold text-slate-900 mt-1 block">{formatLiters(totalWaterUsed)}</strong>
          </div>
          <div className="p-3 rounded-2xl bg-blue-50 text-blue-600">
            <Droplets className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Completed Cycles</span>
            <strong className="text-2xl font-extrabold text-slate-900 mt-1 block">{completedCount} Runs</strong>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Upcoming Scheduled</span>
            <strong className="text-2xl font-extrabold text-slate-900 mt-1 block">{scheduledCount} Scheduled</strong>
          </div>
          <div className="p-3 rounded-2xl bg-amber-50 text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Table & Filters */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {['All', 'Scheduled', 'Completed', 'Cancelled'].map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-all ${
                  filter === st
                    ? 'bg-agri-800 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <span className="text-xs font-medium text-slate-500">
            Showing {filteredIrrigations.length} logs
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3 rounded-l-xl">Target Plot</th>
                <th className="p-3">Scheduled Date & Time</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Water Quantity</th>
                <th className="p-3">Source Origin</th>
                <th className="p-3">Status</th>
                <th className="p-3 rounded-r-xl text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredIrrigations.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-400">
                    No irrigation logs found matching this filter.
                  </td>
                </tr>
              ) : (
                filteredIrrigations.map((irr) => (
                  <tr key={irr._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3 font-bold text-slate-900">
                      {irr.plotId?.plotName || 'Plot'}
                    </td>
                    <td className="p-3">
                      {formatDate(irr.scheduledDate)} at <strong className="text-slate-800">{irr.startTime}</strong>
                    </td>
                    <td className="p-3 font-semibold text-amber-600">
                      {irr.duration} hours
                    </td>
                    <td className="p-3 font-bold text-blue-600">
                      {formatLiters(irr.waterQuantity)}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        irr.source?.includes('AI') ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {irr.source}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusColor(irr.status)}`}>
                        {irr.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {irr.status === 'Scheduled' && (
                          <button
                            onClick={() => handleMarkComplete(irr._id)}
                            title="Mark as Completed"
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-[11px] flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Mark Done
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(irr._id)}
                          title="Delete Record"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Schedule Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Schedule Manual Irrigation Run"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Target Plot</label>
            <select
              required
              value={form.plotId}
              onChange={(e) => setForm({ ...form, plotId: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
            >
              {plots.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.plotName} ({p.area} acres)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Scheduled Date</label>
              <input
                type="date"
                required
                value={form.scheduledDate}
                onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Start Time</label>
              <input
                type="text"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                placeholder="06:00 AM"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Duration (Hours)</label>
              <input
                type="number"
                step="0.1"
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Water Quantity (Liters)</label>
              <input
                type="number"
                required
                value={form.waterQuantity}
                onChange={(e) => setForm({ ...form, waterQuantity: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Notes / Fertigation Details</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Added 19:19:19 NPK fertigation unit"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-agri-800 hover:bg-agri-700 text-white text-xs font-bold shadow-md"
            >
              Save Schedule
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default IrrigationHistory;
