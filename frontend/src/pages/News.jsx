import React, { useCallback, useEffect, useState } from 'react';
import { Newspaper, RefreshCw, ExternalLink, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import SiteFooter from '../components/SiteFooter';

const relativeTime = (iso, now = Date.now()) => {
  if (!iso) return 'Date unknown';
  const mins = Math.round((now - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

const CATEGORY_STYLES = {
  Sugarcane: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Irrigation: 'bg-sky-100 text-sky-800 border-sky-200',
  Weather: 'bg-amber-100 text-amber-800 border-amber-200',
  Market: 'bg-violet-100 text-violet-800 border-violet-200'
};

const News = () => {
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const [category, setCategory] = useState('All');

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const res = await api.get('/news');
      setState({ loading: false, error: '', data: res.data.data });
    } catch (err) {
      setState({
        loading: false,
        error: err.response?.data?.message || 'Live news is unavailable right now. Please try again later.',
        data: null
      });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { loading, error, data } = state;
  const categories = ['All', ...(data?.categories || [])];
  const items = (data?.items || []).filter((n) => category === 'All' || n.category === category);

  return (
    <div className="min-h-screen flex flex-col">
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gradient flex items-center gap-3">
              <Newspaper className="w-8 h-8 text-agri-500" aria-hidden="true" /> Live Agriculture News
            </h1>
            <p className="text-sm text-slate-500 mt-2">
              Real headlines on sugarcane, irrigation, the monsoon and mill prices in India, from the last 7 days.
            </p>
          </div>
          <button type="button" onClick={load} disabled={loading} className="btn-outline">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </header>

        {data && (
          <p className="text-xs text-slate-500" data-testid="news-meta">
            Source: {data.provider} · fetched {relativeTime(data.fetchedAt)} · updates every 30 minutes
          </p>
        )}

        {data?.stale && (
          <div role="status" className="rounded-2xl border border-amber-300 bg-amber-100 p-4 text-sm text-amber-800 flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            The news feed could not be reached, so these are the last headlines fetched ({relativeTime(data.fetchedAt)}).
          </div>
        )}

        {data && (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="News category">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold border transition-colors ${
                  category === c ? 'bg-agri-100 border-agri-300 text-agri-300' : 'border-slate-200 text-slate-600 hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {loading && !data && (
          <div className="grid gap-4" aria-busy="true" aria-label="Loading news">
            {[0, 1, 2].map((i) => (
              <div key={i} className="glass-panel h-24 animate-pulse" />
            ))}
          </div>
        )}

        {error && (
          <div role="alert" className="glass-panel p-6 text-center">
            <AlertTriangle className="w-6 h-6 text-rose-400 mx-auto mb-2" />
            <p className="text-sm text-slate-700">{error}</p>
            <button type="button" onClick={load} className="btn-outline mt-4">
              Try again
            </button>
          </div>
        )}

        {data && items.length === 0 && (
          <p className="glass-panel p-6 text-sm text-slate-500 text-center">No recent stories in this category.</p>
        )}

        <ul className="grid gap-4">
          {items.map((n) => (
            <li key={n.id}>
              <a
                href={n.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-panel agri-card-hover block p-5 group"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                  <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${CATEGORY_STYLES[n.category] || 'border-slate-200'}`}>
                    {n.category}
                  </span>
                  <span className="font-medium text-slate-700">{n.source}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={n.publishedAt || undefined}>{relativeTime(n.publishedAt)}</time>
                </div>
                <h2 className="text-base sm:text-lg font-semibold text-white group-hover:text-agri-400 transition-colors flex items-start gap-2">
                  {n.title}
                  <ExternalLink className="w-4 h-4 shrink-0 mt-1 opacity-50" aria-label="(opens the publisher's site)" />
                </h2>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <SiteFooter />
    </div>
  );
};

export default News;
