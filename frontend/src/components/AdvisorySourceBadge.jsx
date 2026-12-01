import React from 'react';

/** Shows honestly who wrote an advisory or chat answer: Gemini, or the rule-based fallback. */
const REASONS = {
  'not-configured': 'Gemini is not configured',
  timeout: 'Gemini took too long to answer',
  'empty-response': 'Gemini returned an empty answer',
  'missing-engine-hours': "Gemini's text left out the engine's irrigation hours"
};

const AdvisorySourceBadge = ({ source, reason }) =>
  source === 'gemini' ? (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-gradient-to-r from-violet-500/20 to-cyan-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-violet-300"
      title="Written by Google Gemini from the engine's decision"
    >
      <span aria-hidden="true">✦</span> Powered by Gemini AI
    </span>
  ) : (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
      title={`Written from built-in templates: ${REASONS[reason] || (reason ? `Gemini error (${reason})` : 'Gemini was not available')}`}
    >
      <span aria-hidden="true">⚙</span> Rule-based fallback
    </span>
  );

export default AdvisorySourceBadge;
