import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Activity,
  LogOut,
  User,
  ShieldCheck,
  RefreshCw,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationDropdown from './NotificationDropdown';
import api from '../services/api';

const Navbar = ({ onMobileMenuToggle }) => {
  const { user, logout, isFarmer, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [simulating, setSimulating] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleTriggerSimulation = async () => {
    try {
      setSimulating(true);
      await api.post('/sensors/simulate/trigger');
      // Briefly show animation then reload current view telemetry
      setTimeout(() => {
        setSimulating(false);
        window.location.reload();
      }, 700);
    } catch (err) {
      console.error(err);
      setSimulating(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100 px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Left: Brand & Mobile Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMobileMenuToggle}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to={user ? (isAdmin ? '/admin' : '/dashboard') : '/'} className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-agri-500 to-cyan-400 flex items-center justify-center text-canvas shadow-md shadow-agri-800/20 group-hover:scale-105 transition-transform">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-poppins font-extrabold text-lg text-slate-900 tracking-tight">
                  Cane <span className="text-gradient">Advisory</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-agri-100 text-agri-800 hidden sm:inline-block">
                  AI Advisory
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium hidden md:block">
                Precision Sugarcane Irrigation
              </p>
            </div>
          </Link>
        </div>

        {/* Center: Live Simulated Sensor Status Pill */}
        <div className="hidden md:flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-full px-3.5 py-1 text-xs font-medium text-emerald-900">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-semibold tracking-wide">Simulated IoT Telemetry</span>
          <button
            onClick={handleTriggerSimulation}
            disabled={simulating}
            className="ml-1.5 p-1 rounded-full text-emerald-700 hover:text-emerald-900 hover:bg-emerald-200 transition-colors"
            title="Pulse new sensor readings"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${simulating ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Right: Actions, Notifications & Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <NotificationDropdown />

              {/* User Pill */}
              <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
                <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-agri-800 font-bold text-sm shadow-inner">
                  {isAdmin ? <ShieldCheck className="w-5 h-5 text-indigo-600" /> : user.name?.charAt(0) || 'F'}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-slate-800 leading-tight truncate max-w-[120px]">
                    {user.name}
                  </p>
                  <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded ${
                    isAdmin ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {user.role}
                  </span>
                </div>
              </div>

              {/* Logout */}
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <nav aria-label="Public" className="hidden md:flex items-center gap-1 mr-2">
                {[
                  ['/how-it-works', 'How it works'],
                  ['/news', 'Live News'],
                  ['/help', 'Help']
                ].map(([to, label]) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `text-xs font-semibold px-3 py-2 rounded-xl transition-colors ${
                        isActive ? 'text-agri-500 bg-agri-100' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`
                    }
                  >
                    {label}
                  </NavLink>
                ))}
              </nav>
              <Link
                to="/login"
                className="text-xs font-semibold px-4 py-2 rounded-xl text-slate-700 hover:text-agri-800 hover:bg-slate-100 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-xs font-semibold px-4 py-2 rounded-xl bg-agri-800 text-white hover:bg-agri-700 shadow-sm shadow-agri-800/20 transition-all hover:scale-[1.02]"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
