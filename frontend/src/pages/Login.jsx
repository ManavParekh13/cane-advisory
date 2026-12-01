import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, quickLoginFarmer, quickLoginAdmin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await login(email, password);
    setLoading(false);

    if (res.success) {
      if (res.user.role === 'admin' || res.user.role === 'agronomist') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } else {
      setError(res.message);
    }
  };

  const handleDemoFarmer = async () => {
    setLoading(true);
    setError('');
    const res = await quickLoginFarmer();
    setLoading(false);
    if (res.success) navigate('/dashboard');
  };

  const handleDemoAdmin = async () => {
    setLoading(true);
    setError('');
    const res = await quickLoginAdmin();
    setLoading(false);
    if (res.success) navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-[#F7FAF5] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-3 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-agri-800 to-agri-500 flex items-center justify-center text-white shadow-lg shadow-agri-800/30 group-hover:scale-105 transition-transform">
              <Sprout className="w-7 h-7" />
            </div>
          </Link>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Welcome to SmartSugar
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Sign in to access your farm telemetry & AI irrigation advisory
          </p>
        </div>

        {/* Quick Demo Login Bar */}
        <div className="mb-4 p-3 rounded-2xl bg-white border border-emerald-200 shadow-sm">
          <p className="text-[11px] font-bold text-agri-900 uppercase tracking-wider text-center mb-2">
            🚀 1-Click Demo Accounts (College Grading)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDemoFarmer}
              disabled={loading}
              className="py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-agri-900 text-xs font-bold border border-emerald-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-agri-600" />
              Farmer Demo
            </button>
            <button
              type="button"
              onClick={handleDemoAdmin}
              disabled={loading}
              className="py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold border border-indigo-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              Admin Demo
            </button>
          </div>
        </div>

        {/* Login Form Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xl">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="e.g. farmer@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-agri-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-agri-800 hover:bg-agri-700 text-white font-bold text-sm shadow-md shadow-agri-800/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] mt-2"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="font-bold text-agri-700 hover:text-agri-800">
              Register as Farmer
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
