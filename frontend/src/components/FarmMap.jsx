import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  Layers,
  Droplets,
  Calendar,
  Sparkles,
  AlertTriangle,
  Info,
  ChevronRight,
  Filter
} from 'lucide-react';
import { getStatusColor, formatDate } from '../utils/formatters';

// Fix standard leaflet marker icon assets in bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Create custom SVG markers for agricultural status
const createCustomMarker = (status) => {
  let color = '#22c55e'; // green
  if (status === 'Irrigation Required') color = '#f59e0b';
  if (status === 'Water Stress') color = '#ef4444';
  if (status === 'Recently Irrigated') color = '#3b82f6';

  const svgHtml = `
    <div style="
      background-color: ${color};
      width: 28px;
      height: 28px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid white;
      box-shadow: 0 3px 8px rgba(0,0,0,0.3);
    ">
      <div style="
        width: 10px;
        height: 10px;
        background-color: white;
        border-radius: 50%;
        transform: rotate(45deg);
      "></div>
    </div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: 'custom-leaflet-marker',
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
};

// Component to dynamically fit map bounds to plots
const ChangeMapView = ({ center, zoom }) => {
  const map = useMap();
  map.setView(center, zoom);
  return null;
};

const FarmMap = ({ plots = [], onSelectPlot, onGenerateAdvisory }) => {
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [activePlot, setActivePlot] = useState(null);

  const filters = ['All', 'Irrigation Required', 'Water Stress', 'Healthy', 'Recently Irrigated'];

  const filteredPlots = selectedFilter === 'All'
    ? plots
    : plots.filter((p) => p.status === selectedFilter);

  // Default center around Western Maharashtra / sugarcane belt
  const defaultCenter = plots.length > 0 && plots[0].latitude
    ? [plots[0].latitude, plots[0].longitude]
    : [16.7128, 74.3214];

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Top Filter Bar */}
      <div className="bg-white/95 backdrop-blur-md p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-2">
            <Filter className="w-3.5 h-3.5" /> Filter Plots:
          </span>
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setSelectedFilter(f)}
              className={`text-xs font-semibold px-3 py-1 rounded-full transition-all shrink-0 ${
                selectedFilter === f
                  ? 'bg-agri-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f} {f === 'All' ? `(${plots.length})` : `(${plots.filter((p) => p.status === f).length})`}
            </button>
          ))}
        </div>

        <div className="text-xs font-medium text-slate-500">
          Showing <strong className="text-slate-800">{filteredPlots.length}</strong> plot locations
        </div>
      </div>

      {/* Leaflet Map */}
      <div className="flex-1 w-full min-h-[420px] sm:min-h-[500px] relative">
        <MapContainer
          center={defaultCenter}
          zoom={13}
          scrollWheelZoom={true}
          className="w-full h-full rounded-b-2xl"
        >
          <ChangeMapView center={defaultCenter} zoom={13} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            className="map-tiles-dark"
          />

          {filteredPlots.map((plot) => {
            const lat = plot.latitude || 16.7128;
            const lng = plot.longitude || 74.3214;
            const moisture = plot.latestSensors?.soilMoisture || 34;

            // Generate bounding polygon around plot center for visual boundary
            const offset = 0.0025 * Math.sqrt(plot.area || 2.0);
            const boundaryCoordinates = plot.boundary && plot.boundary.length >= 3
              ? plot.boundary
              : [
                  [lat - offset, lng - offset],
                  [lat + offset, lng - offset],
                  [lat + offset, lng + offset],
                  [lat - offset, lng + offset],
                ];

            let polyColor = '#22c55e';
            if (plot.status === 'Irrigation Required') polyColor = '#f59e0b';
            if (plot.status === 'Water Stress') polyColor = '#ef4444';
            if (plot.status === 'Recently Irrigated') polyColor = '#3b82f6';

            return (
              <React.Fragment key={plot._id}>
                {/* Polygon Plot Boundary */}
                <Polygon
                  positions={boundaryCoordinates}
                  pathOptions={{
                    color: polyColor,
                    fillColor: polyColor,
                    fillOpacity: 0.25,
                    weight: 2
                  }}
                  eventHandlers={{
                    click: () => {
                      setActivePlot(plot);
                      if (onSelectPlot) onSelectPlot(plot);
                    }
                  }}
                />

                {/* Plot Marker */}
                <Marker
                  position={[lat, lng]}
                  icon={createCustomMarker(plot.status)}
                  eventHandlers={{
                    click: () => {
                      setActivePlot(plot);
                      if (onSelectPlot) onSelectPlot(plot);
                    }
                  }}
                >
                  <Popup className="custom-plot-popup">
                    <div className="p-1 min-w-[210px]">
                      <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
                        <strong className="text-slate-900 text-sm">{plot.plotName}</strong>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getStatusColor(plot.status)}`}>
                          {plot.status}
                        </span>
                      </div>

                      <div className="mt-2 space-y-1 text-xs text-slate-600">
                        <p><strong>Area:</strong> {plot.area} acres</p>
                        <p><strong>Crop:</strong> Sugarcane ({plot.cropVariety})</p>
                        <p><strong>Stage:</strong> {plot.cropStage}</p>
                        <p className="flex items-center gap-1 font-semibold text-slate-800">
                          <Droplets className="w-3.5 h-3.5 text-blue-500" />
                          Soil Moisture: {moisture}%
                        </p>
                      </div>

                      {onGenerateAdvisory && (
                        <button
                          onClick={() => onGenerateAdvisory(plot._id)}
                          className="w-full mt-3 py-1.5 rounded-lg bg-agri-800 hover:bg-agri-700 text-white text-xs font-semibold flex items-center justify-center gap-1 shadow-sm"
                        >
                          <Sparkles className="w-3 h-3 text-limeGreen" />
                          AI Advisory
                        </button>
                      )}
                    </div>
                  </Popup>
                </Marker>
              </React.Fragment>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};

export default FarmMap;
