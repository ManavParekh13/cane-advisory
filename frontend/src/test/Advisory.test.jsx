import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Advisory from '../pages/Advisory';
import { AuthProvider } from '../context/AuthContext';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

const plot = { _id: 'p1', plotName: 'North Field', cropStage: 'Grand Growth (100-270d)', area: 2 };

const recommendation = {
  _id: 'r1',
  plotId: { _id: 'p1', plotName: 'North Field', cropStage: 'Grand Growth (100-270d)' },
  actionTitle: 'Moderate Irrigation Required',
  reason: 'Soil moisture is 28%, below the 35% target for Grand Growth.',
  factors: ['Soil moisture 28%', 'Rain probability 10%'],
  duration: 3.5,
  waterRequirement: 42000,
  waterStressProbability: 45,
  yieldLossRisk: 'Moderate',
  soilMoisture: 28,
  recommendedDate: '2026-12-02T00:00:00.000Z',
  recommendedTime: '06:00 AM',
  status: 'Pending',
  advisoryText: 'Irrigate tomorrow at 06:00 AM for about 3.5 hours (42,000 litres).',
  advisoryLanguage: 'en',
  advisorySource: 'gemini',
  createdAt: '2026-12-01T00:00:00.000Z'
};

const mockReads = ({ history = [] } = {}) => {
  api.get.mockImplementation(async (url) => {
    if (url === '/plots') return { data: { success: true, data: [plot] } };
    if (url === '/weather') {
      return { data: { success: true, data: { current: { temperature: 31, humidity: 60, rainProbability: 10 } } } };
    }
    if (url === '/sensors/p1/latest') {
      return { data: { success: true, data: { 'Soil Moisture': { value: 28 }, 'Soil Temperature': { value: 25 } } } };
    }
    if (url === '/recommendations/p1') return { data: { success: true, data: history } };
    throw new Error(`unexpected GET ${url}`);
  });
};

const renderAdvisory = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/advisory']}>
        <Advisory />
      </MemoryRouter>
    </AuthProvider>
  );

describe('Advisory', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads the first plot and its live sensor reading', async () => {
    mockReads();
    renderAdvisory();

    expect(await screen.findByRole('option', { name: /North Field/ })).toBeInTheDocument();
    expect(await screen.findByText('28%')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/recommendations/p1');
  });

  it('generates a recommendation for the selected plot and shows its explanation', async () => {
    mockReads();
    api.post.mockResolvedValueOnce({ data: { success: true, data: recommendation } });
    renderAdvisory();

    await screen.findByRole('option', { name: /North Field/ });
    await userEvent.setup().click(screen.getByRole('button', { name: /generate new recommendation/i }));

    expect(api.post).toHaveBeenCalledWith('/recommendations/generate', { plotId: 'p1', language: 'en' });
    expect(await screen.findByText(/advisory written by Gemini/)).toBeInTheDocument();
    expect(screen.getAllByText('Moderate Irrigation Required').length).toBeGreaterThan(0);
    expect(screen.getByText(recommendation.reason)).toBeInTheDocument();
  });

  it('shows the server message when generation fails', async () => {
    mockReads();
    api.post.mockRejectedValueOnce({ response: { status: 403, data: { message: 'Not authorized to access this plot' } } });
    renderAdvisory();

    await screen.findByRole('option', { name: /North Field/ });
    await userEvent.setup().click(screen.getByRole('button', { name: /generate new recommendation/i }));

    expect(await screen.findByText('Not authorized to access this plot')).toBeInTheDocument();
  });

  it('shows the advisory text with a "Powered by Gemini" badge', async () => {
    mockReads();
    api.post.mockResolvedValueOnce({ data: { success: true, data: recommendation } });
    renderAdvisory();

    await screen.findByRole('option', { name: /North Field/ });
    await userEvent.setup().click(screen.getByRole('button', { name: /generate new recommendation/i }));

    const advisory = await screen.findByTestId('advisory-text');
    expect(advisory).toHaveTextContent(recommendation.advisoryText);
    expect(advisory).toHaveTextContent('Powered by Gemini AI');
  });

  it('sends the chosen language and labels a rule-based fallback honestly', async () => {
    mockReads();
    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: { ...recommendation, advisoryLanguage: 'mr', advisorySource: 'rule-based', advisoryText: 'उद्या 06:00 AM वाजता पाणी द्या.' }
      }
    });
    renderAdvisory();

    await screen.findByRole('option', { name: /North Field/ });
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText(/language/i), 'mr');
    await user.click(screen.getByRole('button', { name: /generate new recommendation/i }));

    expect(api.post).toHaveBeenCalledWith('/recommendations/generate', { plotId: 'p1', language: 'mr' });
    const advisory = await screen.findByTestId('advisory-text');
    expect(advisory).toHaveTextContent('Marathi');
    expect(advisory).toHaveTextContent('Rule-based fallback');
    expect(await screen.findByText(/advisory from the rule-based fallback/)).toBeInTheDocument();
  });
});
