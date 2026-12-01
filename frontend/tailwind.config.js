import defaultColors from 'tailwindcss/colors';

/**
 * Cane Advisory dark theme (from the DIM Lab "Cane Advisory" design: #0a0f16 canvas,
 * glass panels, neon green #00ff88 + cyan #00d2ff accents, Outfit font).
 *
 * The pages were written for a light theme with consistent pairs (pale backgrounds,
 * dark text). Instead of rewriting every class, text, background and border colours are
 * remapped separately here:
 *   - pale backgrounds (50–300) become translucent tints over the dark canvas,
 *   - dark text shades (600–950) become light shades,
 *   - pale borders become faint glass borders.
 * So `bg-emerald-100 text-emerald-800` (a light badge) renders as a dark tinted badge
 * with bright text, everywhere, without touching the markup.
 */

const rgb = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${a})`;
};

const NEON = '#00ff88';
const agriBase = { 400: '#34ffa0', 500: NEON, 600: '#00f084', 700: '#00cc6a', 800: '#00e676', 900: '#00b35c', 950: '#007a3d' };

const darkText = (p) => ({
  50: p[950], 100: p[900], 200: p[800], 300: p[300], 400: p[400], 500: p[400],
  600: p[400], 700: p[300], 800: p[300], 900: p[200], 950: p[100]
});
const darkBg = (p, base = p[500]) => ({
  50: rgb(base, 0.08), 100: rgb(base, 0.14), 200: rgb(base, 0.2), 300: rgb(base, 0.3),
  400: p[400], 500: p[500], 600: p[600], 700: p[700], 800: p[800], 900: p[900], 950: p[950]
});
const darkBorder = (p, base = p[500]) => ({
  50: rgb(base, 0.1), 100: rgb(base, 0.18), 200: rgb(base, 0.28), 300: rgb(base, 0.4),
  400: p[400], 500: p[500], 600: p[600], 700: p[700], 800: p[800], 900: p[900], 950: p[950]
});

const HUES = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];
const map = (fn) => Object.fromEntries(HUES.map((h) => [h, fn(defaultColors[h])]));

// Neutral (slate) scale for the dark canvas.
const slateText = {
  50: '#1e293b', 100: '#334155', 200: '#475569', 300: '#64748b', 400: '#8090a8', 500: '#94a3b8',
  600: '#a9b6c9', 700: '#cbd5e1', 800: '#e2e8f0', 900: '#f8fafc', 950: '#ffffff'
};
const slateBg = {
  50: rgb('#ffffff', 0.03), 100: rgb('#ffffff', 0.06), 200: rgb('#ffffff', 0.1), 300: rgb('#ffffff', 0.16),
  400: '#475569', 500: '#334155', 600: '#1e293b', 700: '#172033', 800: '#111827', 900: '#0d131c', 950: '#0a0f16'
};
const slateBorder = {
  50: rgb('#ffffff', 0.05), 100: rgb('#ffffff', 0.08), 200: rgb('#ffffff', 0.12), 300: rgb('#ffffff', 0.18),
  400: rgb('#ffffff', 0.25), 500: '#475569', 600: '#334155', 700: '#1e293b', 800: '#111827', 900: '#0a0f16', 950: '#0a0f16'
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        poppins: ['Outfit', 'system-ui', 'sans-serif'],
        inter: ['Outfit', 'system-ui', 'sans-serif']
      },
      colors: {
        canvas: '#0a0f16',
        panel: 'rgb(15 23 42 / 0.55)',
        neon: { DEFAULT: NEON, dark: '#00cc6a' },
        cyan: { ...defaultColors.cyan, DEFAULT: '#00d2ff' },
        violet: { ...defaultColors.violet, DEFAULT: '#9d4edd' },
        agri: agriBase,
        darkGreen: '#062b1d',
        limeGreen: '#a3ff5c'
      },
      textColor: {
        ...map(darkText),
        slate: slateText,
        gray: slateText,
        agri: { 50: '#d9ffec', 100: '#b3ffd9', 200: '#80ffc0', 300: '#4dffa6', ...agriBase, 700: NEON, 800: NEON, 900: '#7dffbf', 950: '#b3ffd9' }
      },
      backgroundColor: {
        ...map((p) => darkBg(p)),
        slate: slateBg,
        gray: slateBg,
        white: 'rgb(15 23 42 / 0.55)', // cards become glass panels (see index.css for the blur)
        agri: { 50: rgb(NEON, 0.06), 100: rgb(NEON, 0.12), 200: rgb(NEON, 0.18), 300: rgb(NEON, 0.26), ...agriBase }
      },
      borderColor: {
        ...map((p) => darkBorder(p)),
        slate: slateBorder,
        gray: slateBorder,
        white: rgb('#ffffff', 0.12),
        agri: { 50: rgb(NEON, 0.12), 100: rgb(NEON, 0.2), 200: rgb(NEON, 0.3), 300: rgb(NEON, 0.45), ...agriBase }
      },
      // Gradient stops follow the background mapping, so light gradients turn dark too.
      gradientColorStops: {
        ...map((p) => darkBg(p)),
        white: 'rgb(15 23 42 / 0.55)',
        slate: slateBg,
        // Deep shades stay deep in gradients so white text on them stays readable.
        agri: { 50: rgb(NEON, 0.06), 100: rgb(NEON, 0.12), 200: rgb(NEON, 0.18), 300: rgb(NEON, 0.26), 400: '#34ffa0', 500: NEON, 600: '#00c46a', 700: '#047857', 800: '#065f46', 900: '#064e3b', 950: '#022c22' },
        darkGreen: '#062b1d'
      },
      divideColor: { slate: slateBorder },
      placeholderColor: { slate: { 300: '#5b6b82', 400: '#64748b', 500: '#7b8aa1' } },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        neon: '0 4px 15px rgba(0, 255, 136, 0.3)'
      }
    }
  },
  plugins: []
};
