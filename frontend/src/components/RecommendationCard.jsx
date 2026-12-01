import React, { useState } from 'react';
import {
  Sparkles,
  Clock,
  Droplets,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { formatLiters, formatDate, getStatusColor } from '../utils/formatters';
import api from '../services/api';
import AdvisorySourceBadge from './AdvisorySourceBadge';
import { LANGUAGE_NAMES } from '../utils/languages';

const RecommendationCard = ({ recommendation, onStatusChange, onModify }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!recommendation) return null;

  const handleAccept = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.put(`/recommendations/${recommendation._id}/accept`);
      if (res.data.success && onStatusChange) {
        onStatusChange(res.data.data.recommendation);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to accept recommendation');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.put(`/recommendations/${recommendation._id}/reject`);
      if (res.data.success && onStatusChange) {
        onStatusChange(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject recommendation');
    } finally {
      setLoading(false);
    }
  };

  const isPending = recommendation.status === 'Pending';
  const isAccepted = recommendation.status === 'Accepted';

  return (
    <div className="rounded-3xl bg-gradient-to-br from-white via-white to-agri-50 border border-agri-200 shadow-lg p-5 sm:p-6 relative overflow-hidden">
      {/* Top Banner Tag */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-agri-800 text-white shadow-sm shadow-agri-800/30">
            <Sparkles className="w-5 h-5 text-limeGreen" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg">
                {recommendation.actionTitle || 'AI Irrigation Recommendation'}
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusColor(recommendation.status)}`}>
                {recommendation.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Plot: <strong className="text-slate-800">{recommendation.plotId?.plotName || 'Plot'}</strong> • {recommendation.plotId?.cropStage || 'Grand Growth'}
            </p>
          </div>
        </div>

        {/* Engine badge */}
        <span className="text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
          Agronomic engine
        </span>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
        <div className="p-3 rounded-2xl bg-white border border-slate-100 shadow-sm">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5 text-agri-600" />
            <span>Target Schedule</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1">
            {formatDate(recommendation.recommendedDate)}
          </p>
          <span className="text-[11px] text-slate-500">{recommendation.recommendedTime || '06:00 AM'}</span>
        </div>

        <div className="p-3 rounded-2xl bg-white border border-slate-100 shadow-sm">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Duration</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1">
            {recommendation.duration} hours
          </p>
          <span className="text-[11px] text-slate-500">Drip Run</span>
        </div>

        <div className="p-3 rounded-2xl bg-white border border-slate-100 shadow-sm">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
            <Droplets className="w-3.5 h-3.5 text-blue-500" />
            <span>Water Req</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1">
            {formatLiters(recommendation.waterRequirement)}
          </p>
          <span className="text-[11px] text-slate-500">Root zone refill</span>
        </div>

        <div className="p-3 rounded-2xl bg-white border border-slate-100 shadow-sm">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span>Water Stress</span>
          </div>
          <p className="text-sm font-bold text-slate-800 mt-1">
            {recommendation.waterStressProbability}%
          </p>
          <span className="text-[11px] text-slate-500">Risk: {recommendation.yieldLossRisk || 'Low'}</span>
        </div>
      </div>

      {/* Farmer-language advisory from the Generative AI layer */}
      {recommendation.advisoryText && (
        <div className="rounded-2xl border border-violet-300 bg-violet-50 p-3.5 sm:p-4 mb-4" data-testid="advisory-text">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Advisory · {LANGUAGE_NAMES[recommendation.advisoryLanguage] || 'English'}
            </span>
            <AdvisorySourceBadge source={recommendation.advisorySource} reason={recommendation.advisoryFallbackReason} />
          </div>
          <p className="text-sm text-slate-800 leading-relaxed" lang={recommendation.advisoryLanguage || 'en'}>
            {recommendation.advisoryText}
          </p>
        </div>
      )}

      {/* Reasoning Breakdown Box */}
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 sm:p-4 mb-4">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-agri-700 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              <strong className="text-agri-950 font-semibold">Agronomic Rationale: </strong>
              {recommendation.reason}
            </p>

            {recommendation.factors && recommendation.factors.length > 0 && (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {recommendation.factors.map((f, i) => (
                  <li key={i} className="text-[11px] text-slate-600 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-agri-500 shrink-0"></span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200 mb-3">
          {error}
        </div>
      )}

      {/* Actions */}
      {isPending && (
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            onClick={handleReject}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors"
          >
            Reject
          </button>
          {onModify && (
            <button
              onClick={() => onModify(recommendation)}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              Modify Schedule
            </button>
          )}
          <button
            onClick={handleAccept}
            disabled={loading}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-agri-800 hover:bg-agri-700 text-white shadow-md shadow-agri-800/20 flex items-center gap-1.5 transition-all hover:scale-[1.02]"
          >
            <CheckCircle2 className="w-4 h-4 text-limeGreen" />
            Accept Recommendation
          </button>
        </div>
      )}

      {isAccepted && (
        <div className="flex items-center justify-between text-xs text-emerald-800 bg-emerald-100 px-4 py-2 rounded-xl border border-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="font-semibold">Recommendation Accepted & Scheduled</span>
          </div>
          <span className="text-[11px] text-emerald-700">Created in Irrigation History</span>
        </div>
      )}
    </div>
  );
};

export default RecommendationCard;
