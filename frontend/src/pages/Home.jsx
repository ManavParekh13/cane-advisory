import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Droplets, Newspaper, Map, BarChart3, Languages, ChevronDown, ArrowRight, Cpu, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SiteFooter from '../components/SiteFooter';

const FEATURES = [
  {
    icon: Droplets,
    title: 'Plot-level irrigation engine',
    text: 'Soil moisture, crop stage, soil type and the rain forecast decide when to irrigate, for how many hours and how many litres.'
  },
  {
    icon: Sparkles,
    title: 'Gemini advisory in your language',
    text: 'Google Gemini rewrites each decision as a two-sentence advisory in English, Hindi, Marathi or Kannada. If it is unavailable, built-in templates take over.'
  },
  {
    icon: Newspaper,
    title: 'Live agriculture news',
    text: 'Real headlines on sugarcane, irrigation, monsoon and mill prices, refreshed every 30 minutes with links to the original publishers.'
  },
  {
    icon: Map,
    title: 'Farm map, alerts and logs',
    text: 'Every plot on a map, alerts when water stress rises, and a log of scheduled and completed irrigations.'
  },
  {
    icon: BarChart3,
    title: 'Analytics from your own data',
    text: 'Water recommended against water applied, how often advice is accepted, and a 14-day moisture trend, computed from your records.'
  },
  {
    icon: Languages,
    title: 'Assistant chat',
    text: 'Ask questions about your plots in four languages. Answers are grounded in your latest sensor readings and the forecast.'
  }
];

const FACTS = [
  { value: '4', label: 'languages: English, हिंदी, मराठी, ಕನ್ನಡ' },
  { value: '4', label: 'crop stages modelled, germination to maturation' },
  { value: '30 min', label: 'news refresh from real publishers' },
  { value: '100+', label: 'automated tests run on every push' }
];

const FAQ = [
  {
    q: 'How does Cane Advisory decide when to irrigate?',
    a: 'An agronomic engine compares the latest root-zone soil moisture with targets for the crop stage and soil type, then checks the rain forecast. If heavy rain is likely it postpones irrigation; otherwise it calculates the pump hours and litres for the plot area.'
  },
  {
    q: 'What does Gemini do, and can it get the numbers wrong?',
    a: 'Gemini only explains the decision in plain language. The engine sets every number, and an advisory that leaves out the engine’s irrigation hours is rejected and replaced with the built-in template. Only crop values are sent to Gemini, never your name or plot names.'
  },
  {
    q: 'Are the sensor readings real?',
    a: 'Not yet. This deployment uses simulated soil-moisture and weather readings and seeded demo farms, so you can try every feature. The engine, advisories, alerts, news and analytics all run on that data exactly as they would on real sensors.'
  },
  {
    q: 'Which languages are supported?',
    a: 'English, Hindi, Marathi and Kannada for advisories and the assistant. You can set a preferred language when you register and change it per advisory.'
  }
];

const Home = () => {
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(0);
  const appHome = isAdmin ? '/admin' : '/dashboard';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero */}
      <section className="px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-28 text-center animate-fade-in">
        <div className="max-w-4xl mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-agri-200 bg-agri-100 px-4 py-1.5 text-xs font-semibold text-agri-300 mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Irrigation engine + Gemini advisory
          </span>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
            <span className="text-gradient">AI-driven sugarcane irrigation</span>
            <br />
            <span className="text-white">advice in your language</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-500 max-w-2xl mx-auto mb-10">
            Cane Advisory tells each plot when to irrigate and how much water to give, then explains it in English,
            Hindi, Marathi or Kannada.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {user ? (
              <Link to={appHome} className="btn-neon">
                Open your dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-neon">
                  Get started free <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/login" className="btn-outline">
                  Try the demo account
                </Link>
              </>
            )}
            <Link to="/news" className="btn-outline">
              Live news
            </Link>
          </div>
        </div>
      </section>

      {/* Facts */}
      <section className="px-4 sm:px-6 pb-16">
        <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4">
          {FACTS.map((f) => (
            <div key={f.label} className="glass-panel p-5 text-center">
              <p className="text-3xl font-bold text-gradient">{f.value}</p>
              <p className="text-xs text-slate-500 mt-1">{f.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-4 sm:px-6 pb-20" aria-labelledby="features-heading">
        <div className="max-w-6xl mx-auto">
          <h2 id="features-heading" className="text-2xl sm:text-3xl font-semibold text-center mb-10">
            Everything a plot needs, in one place
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="glass-panel p-6 agri-card-hover">
                <div className="w-11 h-11 rounded-xl bg-agri-100 border border-agri-200 flex items-center justify-center text-agri-500 mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works teaser */}
      <section className="px-4 sm:px-6 pb-20">
        <div className="max-w-6xl mx-auto glass-panel p-8 sm:p-10 grid lg:grid-cols-[1fr_auto] gap-8 items-center">
          <div>
            <h2 className="text-2xl font-semibold mb-3">Numbers from the engine, words from Gemini</h2>
            <p className="text-sm text-slate-500 max-w-2xl">
              Sensors and the forecast feed a tested agronomic engine. The engine decides; Gemini only writes the
              explanation a farmer reads on their phone. That keeps the advice consistent and checkable.
            </p>
            <div className="flex flex-wrap gap-4 mt-5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5"><Cpu className="w-4 h-4 text-cyan-400" /> Deterministic, unit-tested rules</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-agri-500" /> No personal data sent to the AI</span>
            </div>
          </div>
          <Link to="/how-it-works" className="btn-outline justify-self-start">
            See how it works <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="px-4 sm:px-6 pb-20" aria-labelledby="faq-heading">
        <div className="max-w-3xl mx-auto">
          <h2 id="faq-heading" className="text-2xl sm:text-3xl font-semibold text-center mb-8">
            Frequently asked questions
          </h2>
          <div className="space-y-3">
            {FAQ.map((item, i) => (
              <div key={item.q} className="glass-panel">
                <button
                  type="button"
                  className="w-full flex items-center justify-between gap-4 p-5 text-left font-medium text-white"
                  aria-expanded={open === i}
                  aria-controls={`faq-${i}`}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  {item.q}
                  <ChevronDown className={`w-5 h-5 shrink-0 text-agri-500 transition-transform ${open === i ? 'rotate-180' : ''}`} />
                </button>
                {open === i && (
                  <p id={`faq-${i}`} className="px-5 pb-5 text-sm text-slate-500 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
};

export default Home;
