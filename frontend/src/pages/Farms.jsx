import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Edit,
  Trash2,
  MapPin,
  Sparkles,
  Sprout,
  Droplets,
  Calendar,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import api from '../services/api';
import Modal from '../components/Modal';
import PlotCard from '../components/PlotCard';
import { CROP_VARIETIES, CROP_STAGES, SOIL_TYPES } from '../utils/constants';
import { formatDate } from '../utils/formatters';

const Farms = () => {
  const [farms, setFarms] = useState([]);
  const [plots, setPlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFarmFilter, setSelectedFarmFilter] = useState('All');

  // Farm Modal State
  const [isFarmModalOpen, setIsFarmModalOpen] = useState(false);
  const [editingFarm, setEditingFarm] = useState(null);
  const [farmForm, setFarmForm] = useState({
    farmName: '',
    location: 'Kolhapur, Maharashtra',
    totalArea: 10.0,
    soilType: 'Black Soil (Clay Loam)'
  });

  // Plot Modal State
  const [isPlotModalOpen, setIsPlotModalOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState(null);
  const [plotForm, setPlotForm] = useState({
    farmId: '',
    plotName: '',
    area: 2.5,
    crop: 'Sugarcane',
    cropVariety: 'Co 86032 (Nira)',
    cropStage: 'Grand Growth (100-270d)',
    latitude: 16.7128,
    longitude: 74.3214,
    soilType: 'Black Soil (Clay Loam)',
    plantingDate: new Date().toISOString().split('T')[0],
    status: 'Healthy'
  });

  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [farmsRes, plotsRes] = await Promise.all([
        api.get('/farms'),
        api.get('/plots')
      ]);

      if (farmsRes.data.success) setFarms(farmsRes.data.data);
      if (plotsRes.data.success) setPlots(plotsRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Farm Form Handlers
  const handleOpenAddFarm = () => {
    setEditingFarm(null);
    setFarmForm({
      farmName: '',
      location: 'Kolhapur, Maharashtra',
      totalArea: 10.0,
      soilType: 'Black Soil (Clay Loam)'
    });
    setIsFarmModalOpen(true);
  };

  const handleOpenEditFarm = (farm) => {
    setEditingFarm(farm);
    setFarmForm({
      farmName: farm.farmName,
      location: farm.location,
      totalArea: farm.totalArea,
      soilType: farm.soilType
    });
    setIsFarmModalOpen(true);
  };

  const handleSaveFarm = async (e) => {
    e.preventDefault();
    try {
      if (editingFarm) {
        await api.put(`/farms/${editingFarm._id}`, farmForm);
        setMessage({ type: 'success', text: 'Farm updated successfully' });
      } else {
        await api.post('/farms', farmForm);
        setMessage({ type: 'success', text: 'New farm created successfully' });
      }
      setIsFarmModalOpen(false);
      fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Error saving farm' });
    }
  };

  const handleDeleteFarm = async (farmId) => {
    if (!window.confirm('Are you sure you want to delete this farm and all its plots?')) return;
    try {
      await api.delete(`/farms/${farmId}`);
      setMessage({ type: 'success', text: 'Farm and associated plots removed' });
      fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Error deleting farm' });
    }
  };

  // Plot Form Handlers
  const handleOpenAddPlot = (defaultFarmId = null) => {
    setEditingPlot(null);
    const chosenFarmId = defaultFarmId || (farms.length > 0 ? farms[0]._id : '');
    setPlotForm({
      farmId: chosenFarmId,
      plotName: '',
      area: 2.5,
      crop: 'Sugarcane',
      cropVariety: 'Co 86032 (Nira)',
      cropStage: 'Grand Growth (100-270d)',
      latitude: 16.7128,
      longitude: 74.3214,
      soilType: 'Black Soil (Clay Loam)',
      plantingDate: new Date().toISOString().split('T')[0],
      status: 'Healthy'
    });
    setIsPlotModalOpen(true);
  };

  const handleOpenEditPlot = (plot) => {
    setEditingPlot(plot);
    setPlotForm({
      farmId: plot.farmId?._id || plot.farmId,
      plotName: plot.plotName,
      area: plot.area,
      crop: plot.crop || 'Sugarcane',
      cropVariety: plot.cropVariety || 'Co 86032 (Nira)',
      cropStage: plot.cropStage || 'Grand Growth (100-270d)',
      latitude: plot.latitude || 16.7128,
      longitude: plot.longitude || 74.3214,
      soilType: plot.soilType || 'Black Soil (Clay Loam)',
      plantingDate: plot.plantingDate ? new Date(plot.plantingDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      status: plot.status || 'Healthy'
    });
    setIsPlotModalOpen(true);
  };

  const handleSavePlot = async (e) => {
    e.preventDefault();
    try {
      if (editingPlot) {
        await api.put(`/plots/${editingPlot._id}`, plotForm);
        setMessage({ type: 'success', text: 'Plot updated successfully' });
      } else {
        await api.post('/plots', plotForm);
        setMessage({ type: 'success', text: 'Plot added with baseline sensors!' });
      }
      setIsPlotModalOpen(false);
      fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Error saving plot' });
    }
  };

  const handleDeletePlot = async (plotId) => {
    if (!window.confirm('Are you sure you want to delete this plot?')) return;
    try {
      await api.delete(`/plots/${plotId}`);
      setMessage({ type: 'success', text: 'Plot removed successfully' });
      fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Error deleting plot' });
    }
  };

  const filteredPlots = selectedFarmFilter === 'All'
    ? plots
    : plots.filter((p) => (p.farmId?._id || p.farmId) === selectedFarmFilter);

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
            Farm & Plot Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Create, edit, and organize your agricultural land parcels and IoT sensor locations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleOpenAddFarm}
            className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4 text-agri-600" />
            Add New Farm
          </button>
          <button
            onClick={() => handleOpenAddPlot()}
            className="py-2.5 px-4 rounded-xl bg-agri-800 hover:bg-agri-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-agri-800/20 transition-all hover:scale-105"
          >
            <Plus className="w-4 h-4 text-limeGreen" />
            Add New Plot
          </button>
        </div>
      </div>

      {/* Farms Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-agri-600" />
            Registered Farms ({farms.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {farms.map((farm) => {
            const farmPlots = plots.filter((p) => (p.farmId?._id || p.farmId) === farm._id);
            return (
              <div
                key={farm._id}
                className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{farm.farmName}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {farm.location}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 text-slate-400">
                      <button
                        onClick={() => handleOpenEditFarm(farm)}
                        className="p-1.5 hover:text-agri-700 hover:bg-slate-100 rounded-lg"
                        title="Edit Farm"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteFarm(farm._id)}
                        className="p-1.5 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Delete Farm"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-4 p-3 rounded-2xl bg-slate-50 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Total Area</span>
                      <strong className="text-slate-800 text-sm">{farm.totalArea} Acres</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">Soil Type</span>
                      <strong className="text-slate-800 text-xs truncate block">{farm.soilType}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-agri-800">
                    {farmPlots.length} Plots Configured
                  </span>
                  <button
                    onClick={() => handleOpenAddPlot(farm._id)}
                    className="text-xs font-bold text-slate-700 hover:text-agri-800 flex items-center gap-1"
                  >
                    + Add Plot
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plots Filter & Grid */}
      <div className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sprout className="w-4 h-4 text-agri-600" />
              Sugarcane Plots ({filteredPlots.length})
            </h2>
            <p className="text-xs text-slate-500">Individual sensor telemetry and crop variety settings</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Filter by Farm:</span>
            <select
              value={selectedFarmFilter}
              onChange={(e) => setSelectedFarmFilter(e.target.value)}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-slate-200 focus:outline-none"
            >
              <option value="All">All Farms ({plots.length} Plots)</option>
              {farms.map((f) => (
                <option key={f._id} value={f._id}>{f.farmName}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlots.map((plot) => (
            <PlotCard
              key={plot._id}
              plot={plot}
              onEdit={handleOpenEditPlot}
              onDelete={handleDeletePlot}
            />
          ))}
        </div>
      </div>

      {/* Farm Create/Edit Modal */}
      <Modal
        isOpen={isFarmModalOpen}
        onClose={() => setIsFarmModalOpen(false)}
        title={editingFarm ? 'Edit Farm Details' : 'Register New Sugarcane Farm'}
      >
        <form onSubmit={handleSaveFarm} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Farm Name</label>
            <input
              type="text"
              required
              value={farmForm.farmName}
              onChange={(e) => setFarmForm({ ...farmForm, farmName: e.target.value })}
              placeholder="e.g. Panchaganga Green Farm"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Location / Village</label>
              <input
                type="text"
                required
                value={farmForm.location}
                onChange={(e) => setFarmForm({ ...farmForm, location: e.target.value })}
                placeholder="Kolhapur, Maharashtra"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Total Area (Acres)</label>
              <input
                type="number"
                step="0.1"
                required
                value={farmForm.totalArea}
                onChange={(e) => setFarmForm({ ...farmForm, totalArea: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Dominant Soil Type</label>
            <select
              value={farmForm.soilType}
              onChange={(e) => setFarmForm({ ...farmForm, soilType: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
            >
              {SOIL_TYPES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFarmModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-agri-800 hover:bg-agri-700 text-white text-xs font-bold shadow-md"
            >
              {editingFarm ? 'Save Changes' : 'Create Farm'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Plot Create/Edit Modal */}
      <Modal
        isOpen={isPlotModalOpen}
        onClose={() => setIsPlotModalOpen(false)}
        title={editingPlot ? 'Edit Plot Configuration' : 'Add Plot to Farm'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSavePlot} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Target Farm</label>
              <select
                required
                value={plotForm.farmId}
                onChange={(e) => setPlotForm({ ...plotForm, farmId: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              >
                {farms.map((f) => (
                  <option key={f._id} value={f._id}>{f.farmName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Plot Name / ID</label>
              <input
                type="text"
                required
                value={plotForm.plotName}
                onChange={(e) => setPlotForm({ ...plotForm, plotName: e.target.value })}
                placeholder="e.g. Plot A-104 (Drip East)"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Area (Acres)</label>
              <input
                type="number"
                step="0.1"
                required
                value={plotForm.area}
                onChange={(e) => setPlotForm({ ...plotForm, area: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Sugarcane Variety</label>
              <select
                value={plotForm.cropVariety}
                onChange={(e) => setPlotForm({ ...plotForm, cropVariety: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              >
                {CROP_VARIETIES.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Crop Stage</label>
              <select
                value={plotForm.cropStage}
                onChange={(e) => setPlotForm({ ...plotForm, cropStage: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              >
                {CROP_STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Latitude (GPS)</label>
              <input
                type="number"
                step="0.0001"
                required
                value={plotForm.latitude}
                onChange={(e) => setPlotForm({ ...plotForm, latitude: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Longitude (GPS)</label>
              <input
                type="number"
                step="0.0001"
                required
                value={plotForm.longitude}
                onChange={(e) => setPlotForm({ ...plotForm, longitude: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsPlotModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-agri-800 hover:bg-agri-700 text-white text-xs font-bold shadow-md"
            >
              {editingPlot ? 'Save Plot' : 'Create Plot & Initialize Sensors'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Farms;
