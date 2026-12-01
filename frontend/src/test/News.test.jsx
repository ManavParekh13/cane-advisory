import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import News from '../pages/News';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

const now = new Date();
const minutesAgo = (m) => new Date(now.getTime() - m * 60000).toISOString();

const feed = (overrides = {}) => ({
  data: {
    success: true,
    data: {
      provider: 'Google News RSS',
      fetchedAt: minutesAgo(3),
      stale: false,
      categories: ['Sugarcane', 'Irrigation', 'Weather', 'Market'],
      items: [
        { id: 'a', title: 'Sugar output jumps 41%', url: 'https://news.example/a', source: 'India Today', publishedAt: minutesAgo(30), category: 'Sugarcane' },
        { id: 'b', title: 'IMD forecasts heavy rain', url: 'https://news.example/b', source: 'DD News', publishedAt: minutesAgo(300), category: 'Weather' }
      ],
      ...overrides
    }
  }
});

const renderNews = () =>
  render(
    <MemoryRouter>
      <News />
    </MemoryRouter>
  );

describe('Live News', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists real headlines with publisher, age and a link to the original story', async () => {
    api.get.mockResolvedValueOnce(feed());
    renderNews();

    const link = await screen.findByRole('link', { name: /Sugar output jumps 41%/ });
    expect(link).toHaveAttribute('href', 'https://news.example/a');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(within(link).getByText('India Today')).toBeInTheDocument();
    expect(within(link).getByText('30 min ago')).toBeInTheDocument();
    expect(screen.getByTestId('news-meta')).toHaveTextContent('Google News RSS');
    expect(api.get).toHaveBeenCalledWith('/news');
  });

  it('filters by category', async () => {
    api.get.mockResolvedValueOnce(feed());
    renderNews();
    await screen.findByText('Sugar output jumps 41%');

    await userEvent.setup().click(screen.getByRole('tab', { name: 'Weather' }));
    expect(screen.queryByText('Sugar output jumps 41%')).not.toBeInTheDocument();
    expect(screen.getByText('IMD forecasts heavy rain')).toBeInTheDocument();
  });

  it('says so when it is showing the last fetched headlines during an outage', async () => {
    api.get.mockResolvedValueOnce(feed({ stale: true, fetchedAt: minutesAgo(90) }));
    renderNews();
    expect(await screen.findByRole('status')).toHaveTextContent(/could not be reached/);
  });

  it('shows an error and a retry instead of placeholder stories when news is unavailable', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 503, data: { message: 'Live news is unavailable right now.' } } });
    renderNews();

    expect(await screen.findByRole('alert')).toHaveTextContent('Live news is unavailable right now.');
    expect(screen.queryAllByRole('link', { name: /news\.example/ })).toHaveLength(0);

    api.get.mockResolvedValueOnce(feed());
    await userEvent.setup().click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Sugar output jumps 41%')).toBeInTheDocument();
  });
});
