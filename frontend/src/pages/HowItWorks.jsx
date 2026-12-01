import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, CloudSun, Cpu, Sparkles, BellRing, ArrowRight } from 'lucide-react';
import SiteFooter from '../components/SiteFooter';

const STAGES = [
  {
    icon: Radio,
    title: 'Field data',
    sub: 'Soil sensors and plot records',
    text: 'Each plot reports root-zone soil moisture, soil temperature, air temperature and humidity, alongside its area, soil type, crop variety and growth stage.'
  },
  {
    icon: CloudSun,
    title: 'Weather',
    sub: 'Rain probability, rainfall, evapotranspiration',
    text: 'The forecast tells the engine whether rain will do the job for free, and how fast the crop is losing water (ET₀).'
  },
  {
    icon: Cpu,
    title: 'Agronomic engine',
    sub: 'Deterministic, unit-tested rules',
    text: 'Moisture is compared with targets for the crop stage and soil type. Heavy rain postpones irrigation; otherwise the engine computes pump hours, litres, timing, urgency and water-stress risk.'
  },
  {
    icon: Sparkles,
    title: 'Generative AI advisory layer',
    sub: 'Gemini, with a rule-based fallback',
    text: 'Gemini rewrites the decision as two plain sentences in English, Hindi, Marathi or Kannada. It cannot change the numbers: text that omits the engine’s hours is rejected, and templates take over if Gemini is unavailable.'
  },
  {
    icon: BellRing,
    title: 'Delivery and feedback',
    sub: 'Dashboard, alerts, schedule, analytics',
    text: 'The farmer sees the advisory, gets an alert when stress is high, and accepts or rejects it. Accepted advice becomes a scheduled irrigation, and the results feed the analytics.'
  }
];

const STATUS = [
  ['Irrigation engine, recommendations, alerts, irrigation logs', 'Real', 'Runs on the stored data; covered by automated tests'],
  ['Gemini advisories and assistant chat', 'Real', 'Uses Google Gemini when configured; labelled “Rule-based fallback” otherwise'],
  ['Live agriculture news', 'Real', 'Google News RSS, refreshed every 30 minutes'],
  ['Analytics', 'Real', 'Computed from your records (which here are demo data)'],
  ['Soil-moisture and weather readings', 'Simulated', 'No physical sensors or weather API yet; demo data lets every feature be tried'],
  ['Demo farms and accounts', 'Demo data', 'Seeded so visitors can explore without setting up a farm']
];

const HowItWorks = () => (
  <div className="min-h-screen flex flex-col">
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 space-y-14">
      <header className="text-center animate-fade-in">
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mb-4">
          <span className="text-gradient">From soil sensor to phone screen</span>
        </h1>
        <p className="text-slate-500 max-w-2xl mx-auto">
          Five stages carry a reading from the field to an advisory a farmer can act on. The engine makes the decision;
          the Generative AI layer explains it.
        </p>
      </header>

      <ol className="relative space-y-5" aria-label="Workflow stages">
        {STAGES.map(({ icon: Icon, title, sub, text }, i) => (
          <li key={title} className="glass-panel p-6 flex gap-5">
            <div className="flex flex-col items-center">
              <span className="w-11 h-11 rounded-xl bg-agri-100 border border-agri-200 flex items-center justify-center text-agri-500">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-slate-500 mt-2">{i + 1}</span>
            </div>
            <div>
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="text-xs font-medium text-cyan-400 mb-2">{sub}</p>
              <p className="text-sm text-slate-500 leading-relaxed">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <section aria-labelledby="status-heading">
        <h2 id="status-heading" className="text-2xl font-semibold mb-2">What is real and what is simulated</h2>
        <p className="text-sm text-slate-500 mb-5">So you know exactly what you are looking at in this deployment.</p>
        <div className="glass-panel overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <th scope="col" className="p-4">Part</th>
                <th scope="col" className="p-4">Status</th>
                <th scope="col" className="p-4">Notes</th>
              </tr>
            </thead>
            <tbody>
              {STATUS.map(([part, status, note]) => (
                <tr key={part} className="border-b border-slate-50 last:border-0">
                  <td className="p-4 text-slate-800">{part}</td>
                  <td className="p-4">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        status === 'Real' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-amber-100 text-amber-800 border-amber-200'
                      }`}
                    >
                      {status}
                    </span>
                  </td>
                  <td className="p-4 text-slate-500">{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="text-center">
        <Link to="/register" className="btn-neon">
          Try it with a demo farm <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
    <SiteFooter />
  </div>
);

export default HowItWorks;
