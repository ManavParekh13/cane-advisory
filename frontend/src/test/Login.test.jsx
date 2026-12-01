import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Login from '../pages/Login';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

const renderLogin = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<p>Farmer dashboard</p>} />
          <Route path="/admin" element={<p>Admin dashboard</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

const fillAndSubmit = async (email, password) => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/email address/i), email);
  await user.type(screen.getByLabelText(/password/i), password);
  await user.click(screen.getByRole('button', { name: /sign in/i }));
};

describe('Login', () => {
  beforeEach(() => vi.clearAllMocks());

  it('signs a farmer in, stores the token and goes to the dashboard', async () => {
    api.post.mockResolvedValueOnce({
      data: { success: true, token: 'tok-123', user: { id: 'u1', name: 'Asha', role: 'farmer' } }
    });
    renderLogin();

    await fillAndSubmit('asha@example.com', 'secret123');

    expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByText('Farmer dashboard')).toBeInTheDocument();
    expect(localStorage.getItem('caneadvisory_token')).toBe('tok-123');
  });

  it('sends admins to the admin dashboard', async () => {
    api.post.mockResolvedValueOnce({
      data: { success: true, token: 'tok-admin', user: { id: 'a1', name: 'Admin', role: 'admin' } }
    });
    renderLogin();

    await fillAndSubmit('admin@example.com', 'secret123');

    expect(await screen.findByText('Admin dashboard')).toBeInTheDocument();
  });

  it('shows the server error and stays on the page when the password is wrong', async () => {
    api.post.mockRejectedValueOnce({ response: { status: 401, data: { message: 'Invalid email or password' } } });
    renderLogin();

    await fillAndSubmit('asha@example.com', 'wrong-pass');

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(screen.queryByText('Farmer dashboard')).not.toBeInTheDocument();
    expect(localStorage.getItem('caneadvisory_token')).toBeNull();
  });
});
