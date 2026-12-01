import React from 'react';

/** Shows honestly who wrote an advisory or chat answer: Gemini, or the rule-based fallback. */
const AdvisorySourceBadge = ({ source }) =>
  source === 'gemini' ? (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-gradient-to-r from-violet-500/20 to-cyan-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-violet-200"
      title="Written by Google Gemini from the engine's decision"
    >
      <span aria-hidden="true">✦</span> Powered by Gemini AI
    </span>
  ) : (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
      title="Written from built-in templates because Gemini was not available"
    >
      <span aria-hidden="true">⚙</span> Rule-based fallback
    </span>
  );

export default AdvisorySourceBadge;
