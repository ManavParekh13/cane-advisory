import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Home from '../pages/Home';
import HowItWorks from '../pages/HowItWorks';
import Help from '../pages/Help';
import NotFound from '../pages/NotFound';
import Analytics from '../pages/Analytics';
import App from '../App';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

// Recharts' ResponsiveContainer needs a measured size, which jsdom does not provide.
vi.mock('recharts', async (orig) => {
  const actual = await orig();
  return { ...actual, ResponsiveContainer: ({ children }) => <div style={{ width: 600, height: 300 }}>{children}</div> };
});

const withProviders = (ui) =>
  render(
    <AuthProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </AuthProvider>
  );

describe('public pages', () => {
  beforeEach(() => vi.clearAllMocks());

  it('landing page leads with the product and makes no unbacked performance claims', () => {
    withProviders(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/sugarcane irrigation/i);
    expect(screen.getByRole('link', { name: /get started/i })).toHaveAttribute('href', '/register');
    expect(document.body.textContent).not.toMatch(/5,?000\+ farms|Water Reduction|pilot trials/i);
  });

  it('How it works lists the five stages and says what is simulated', () => {
    withProviders(<HowItWorks />);
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByRole('table')).toHaveTextContent(/Soil-moisture and weather readings\s*Simulated/);
  });

  it('Help answers what is sent to Gemini', () => {
    withProviders(<Help />);
    expect(screen.getByText('What is sent to Gemini?')).toBeInTheDocument();
    expect(document.body.textContent).toMatch(/Never your name, email/);
  });

  it('unknown URLs show a 404 page instead of silently redirecting', async () => {
    window.history.pushState({}, '', '/definitely-not-a-page');
    render(<App />);
    expect(await screen.findByText('404')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/definitely-not-a-page');
  });
});

describe('Analytics', () => {
  it('renders figures from the API and explains the method', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          summary: { plots: 2, acres: 5, recommendations: 4, acceptanceRate: 50, irrigationsCompleted: 1, waterRecommendedLitres: 42000, waterAppliedLitres: 10000 },
          water: [{ month: '2026-12', recommendedLitres: 42000, appliedLitres: 10000 }],
          moistureTrend: [{ date: '2026-12-01', avgMoisture: 31.5, readings: 4 }],
          recommendationsByUrgency: { High: 3, Normal: 1 },
          recommendationsByStatus: { Pending: 2, Accepted: 1, Rejected: 1 },
          advisorySources: { gemini: 3, 'rule-based': 1 },
          method: { recommended: 'Litres in recommendations', applied: 'Irrigations recorded up to today', note: 'Computed from demo data' }
        }
      }
    });
    withProviders(<Analytics />);

    expect(await screen.findByText('42 k L')).toBeInTheDocument();
    expect(screen.getByText('10 k L')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('Gemini')).toBeInTheDocument();
    expect(screen.getByLabelText('Method')).toHaveTextContent('Computed from demo data');
    expect(api.get).toHaveBeenCalledWith('/stats/analytics');
  });

  it('shows an error message if analytics cannot load', async () => {
    api.get.mockRejectedValueOnce({ response: { data: { message: 'Not authorized' } } });
    withProviders(<Analytics />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Not authorized');
  });
});
