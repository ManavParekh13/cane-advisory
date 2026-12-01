import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

const visit = (path) => {
  window.history.pushState({}, '', path);
  return render(<App />);
};

describe('protected routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { success: true, data: [] } });
  });

  it.each(['/dashboard', '/advisory', '/farms', '/admin'])('redirects a signed-out visitor from %s to /login', async (path) => {
    visit(path);

    expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(api.get).not.toHaveBeenCalledWith('/auth/me');
  });

  it('clears a stale token and redirects to /login when the server rejects it', async () => {
    localStorage.setItem('caneadvisory_token', 'expired-token');
    api.get.mockRejectedValueOnce({ message: 'Request failed with status code 401', response: { status: 401 } });
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    visit('/advisory');

    expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/auth/me');
    await waitFor(() => expect(localStorage.getItem('caneadvisory_token')).toBeNull());
    expect(window.location.pathname).toBe('/login');
  });
});
