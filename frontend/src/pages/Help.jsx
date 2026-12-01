import React from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy } from 'lucide-react';
import SiteFooter from '../components/SiteFooter';

const SECTIONS = [
  {
    title: 'Getting started',
    items: [
      ['How do I try it without setting anything up?', 'Use “Try the demo account” on the sign-in page. It opens a farmer account with seeded farms, plots and sensor history.'],
      ['How do I add my own farm?', 'Register, then go to Farms & Plots → Add farm, and add plots with their area, soil type and crop stage. New plots start with baseline sensor readings.'],
      ['Can I change the language?', 'Yes. Pick a preferred language when you register, and choose any of the four languages on the AI Advisory page or in the assistant.']
    ]
  },
  {
    title: 'Irrigation advice',
    items: [
      ['What soil moisture should I aim for?', 'It depends on the crop stage and soil. Roughly: readings below about 25% are a critical deficit, 25–35% need irrigation soon, and above about 45% no irrigation is needed. The engine applies stage- and soil-specific targets.'],
      ['Why was irrigation postponed?', 'When the forecast shows a high chance of rain or heavy rainfall, the engine postpones irrigation so you do not pay for pumping water the rain will supply, and to avoid waterlogging.'],
      ['What does “Rule-based fallback” mean?', 'Gemini was not available (no key, quota reached or a slow response), so the advisory was written from built-in templates. The irrigation numbers are identical either way.']
    ]
  },
  {
    title: 'Data and privacy',
    items: [
      ['What is sent to Gemini?', 'Only agronomic values: crop stage, area, soil type, moisture, rain probability and the engine’s decision. Never your name, email, or farm and plot names.'],
      ['Are the readings from real sensors?', 'Not in this deployment: soil and weather readings are simulated. See “How it works” for exactly what is real.'],
      ['Where does the news come from?', 'Google News RSS feeds for sugarcane, irrigation, weather and market topics in India, cached for 30 minutes. Each story links to its publisher.']
    ]
  }
];

const Help = () => (
  <div className="min-h-screen flex flex-col">
    <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 space-y-10">
      <header>
        <h1 className="text-3xl sm:text-4xl font-bold text-gradient flex items-center gap-3">
          <LifeBuoy className="w-8 h-8 text-agri-500" aria-hidden="true" /> Help & FAQ
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Answers to common questions. For how the system works end to end, see{' '}
          <Link to="/how-it-works" className="text-agri-500 hover:underline">How it works</Link>.
        </p>
      </header>

      {SECTIONS.map((section) => (
        <section key={section.title} aria-labelledby={`help-${section.title}`}>
          <h2 id={`help-${section.title}`} className="text-xl font-semibold mb-4">{section.title}</h2>
          <div className="space-y-3">
            {section.items.map(([q, a]) => (
              <details key={q} className="glass-panel group">
                <summary className="cursor-pointer list-none p-5 font-medium text-white flex justify-between gap-4">
                  {q}
                  <span className="text-agri-500 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="px-5 pb-5 text-sm text-slate-500 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
    <SiteFooter />
  </div>
);

export default Help;
