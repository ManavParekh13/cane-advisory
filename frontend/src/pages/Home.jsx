import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Droplets,
  Sparkles,
  Activity,
  CloudSun,
  Bot,
  Layers,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Cpu,
  CheckCircle2,
  Globe2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user, isFarmer, isAdmin } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAF5]">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-32 px-4 sm:px-6">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_50%_at_50%_20%,rgba(34,197,94,0.15),rgba(255,255,255,0))]"></div>
        <div className="max-w-6xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-300 text-agri-900 text-xs font-bold mb-6 shadow-sm">
            <Sparkles className="w-4 h-4 text-agri-600" />
            <span>Next-Gen Agricultural Decision Support System</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-6">
            Smarter Irrigation. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-agri-800 via-agri-600 to-limeGreen">
              Healthier Sugarcane.
            </span> <br />
            Better Yields.
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 font-normal leading-relaxed mb-8">
            SmartSugar integrates real-time soil moisture sensors, weather forecasts, sugarcane growth stages, and AI algorithms to recommend plot-specific irrigation schedules — saving water while maximizing sucrose yield.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            {user ? (
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="px-8 py-3.5 rounded-2xl bg-agri-800 hover:bg-agri-700 text-white font-bold text-sm shadow-lg shadow-agri-800/30 flex items-center gap-2 transition-all hover:scale-105"
              >
                Go to {isAdmin ? 'Admin Portal' : 'Farmer Dashboard'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-8 py-3.5 rounded-2xl bg-agri-800 hover:bg-agri-700 text-white font-bold text-sm shadow-lg shadow-agri-800/30 flex items-center gap-2 transition-all hover:scale-105"
                >
                  Explore Demo Platform
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/register"
                  className="px-8 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border border-slate-200 shadow-sm transition-all hover:scale-105"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>

          {/* Trust Metrics Pill Bar */}
          <div className="mt-14 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-3xl bg-white/80 backdrop-blur-md border border-slate-200/80 shadow-md">
            <div className="p-3 text-center">
              <p className="text-2xl sm:text-3xl font-extrabold text-agri-800">25–30%</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Water Savings</p>
            </div>
            <div className="p-3 text-center border-l border-slate-100">
              <p className="text-2xl sm:text-3xl font-extrabold text-agri-800">15–18%</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Yield Improvement</p>
            </div>
            <div className="p-3 text-center border-l border-slate-100">
              <p className="text-2xl sm:text-3xl font-extrabold text-agri-800">4 Languages</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">EN, HI, MR, KN</p>
            </div>
            <div className="p-3 text-center border-l border-slate-100">
              <p className="text-2xl sm:text-3xl font-extrabold text-agri-800">100%</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Zero Guesswork</p>
            </div>
          </div>
        </div>
      </section>

      {/* The Problem & Solution Section */}
      <section className="py-16 bg-white border-y border-slate-100 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Why Traditional Sugarcane Irrigation Needs AI
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Sugarcane is a high-water-demand crop consuming 1,500 to 2,500 mm annually. Over-irrigation causes root rotting and nutrient leaching, while under-irrigation stunts cane elongation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* The Challenge */}
            <div className="p-6 sm:p-8 rounded-3xl bg-rose-50/50 border border-rose-100 space-y-4">
              <div className="flex items-center gap-2.5 text-rose-700 font-bold text-base">
                <span className="p-2 rounded-xl bg-rose-100">❌</span>
                <h3>Conventional Farming Dilemma</h3>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">•</span>
                  <span>Fixed timetable watering regardless of real soil moisture depletion</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">•</span>
                  <span>Sudden unexpected rainfall shortly after heavy pumping wastes energy & water</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">•</span>
                  <span>Crop stage variation ignored (Tillering vs Grand Growth have 2x water delta)</span>
                </li>
              </ul>
            </div>

            {/* The SmartSugar Solution */}
            <div className="p-6 sm:p-8 rounded-3xl bg-emerald-50/50 border border-emerald-100 space-y-4">
              <div className="flex items-center gap-2.5 text-agri-800 font-bold text-base">
                <span className="p-2 rounded-xl bg-emerald-100">✅</span>
                <h3>The SmartSugar AI Solution</h3>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-0.5" />
                  <span>Real-time IoT telemetry measures root-zone moisture & temperature continuously</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-0.5" />
                  <span>Automated rainfall forecast compensation delays irrigation when rain is imminent</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-0.5" />
                  <span>Exact duration & liter requirements calculated for every individual plot</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Architecture */}
      <section className="py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase font-bold tracking-wider text-agri-700 bg-agri-100 px-3 py-1 rounded-full">
              End-to-End Workflow
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-3">
              How SmartSugar Operates
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-agri-800 flex items-center justify-center font-bold text-base mb-4">
                1
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">IoT Telemetry</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sensors measure soil moisture %, soil temp, air temperature, and relative humidity.
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative">
              <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-base mb-4">
                2
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">Weather & Crop Sync</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                7-day precipitation forecasts and sugarcane stage coefficients (Kc) are ingested.
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-base mb-4">
                3
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">AI Recommendation</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Agronomic algorithm calculates water deficit, pump duration, and stress probabilities.
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative">
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold text-base mb-4">
                4
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">Farmer Action</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Farmer reviews transparent rationale, accepts schedule, and logs irrigation history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Multilingual AI Farmer Assistant Feature Highlight */}
      <section className="py-16 bg-gradient-to-br from-agri-900 via-agri-800 to-darkGreen text-white px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-limeGreen text-xs font-bold">
              <Bot className="w-4 h-4" />
              <span>Multilingual Conversational AI</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ask questions in your native language.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              SmartSugar AI Assistant understands local agricultural terminology in <strong>English, Hindi, Marathi, and Kannada</strong>. It cross-references your current plot telemetry to give immediate, actionable advice.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="px-3 py-1 rounded-xl bg-white/10 text-xs font-semibold">"Should I irrigate today?"</span>
              <span className="px-3 py-1 rounded-xl bg-white/10 text-xs font-semibold">"आज पाणी देण्याची गरज आहे का?"</span>
              <span className="px-3 py-1 rounded-xl bg-white/10 text-xs font-semibold">"क्या आज सिंचाई करनी चाहिए?"</span>
              <span className="px-3 py-1 rounded-xl bg-white/10 text-xs font-semibold">"ಇಂದು ನೀರಾವರಿ ಮಾಡಬೇಕೆ?"</span>
            </div>
          </div>

          <div className="w-full md:w-auto">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-limeGreen text-darkGreen font-extrabold text-sm shadow-lg hover:bg-lime-400 transition-all hover:scale-105"
            >
              <Sparkles className="w-4 h-4" /> Try Assistant Demo
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 bg-white border-t border-slate-200 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Sprout className="w-4 h-4 text-agri-600" />
            <strong className="text-slate-800">SmartSugar AI</strong> — College Mini Project (AgriTech AI)
          </div>
          <p>© 2026 SmartSugar Decision Support Platform. Demo & Academic Edition.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
