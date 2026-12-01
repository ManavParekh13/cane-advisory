import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  MapPin,
  Sparkles,
  CloudSun,
  Bot,
  CalendarCheck,
  ShieldAlert,
  HelpCircle,
  Wheat,
  BarChart3,
  Newspaper
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isMobileOpen, onCloseMobile }) => {
  const { user, isFarmer, isAdmin } = useAuth();

  const farmerNavItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Farms & Plots', path: '/farms', icon: Layers },
    { name: 'Interactive Map', path: '/map', icon: MapPin },
    { name: 'AI Advisory', path: '/advisory', icon: Sparkles, badge: 'AI' },
    { name: 'Weather & Crop', path: '/weather', icon: CloudSun },
    { name: 'AI Assistant', path: '/assistant', icon: Bot, badge: 'Chat' },
    { name: 'Irrigation Logs', path: '/irrigation', icon: CalendarCheck },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Live News', path: '/news', icon: Newspaper, badge: 'Live' },
  ];

  const adminNavItems = [
    { name: 'Admin Command', path: '/admin', icon: ShieldAlert, badge: 'Admin' },
    { name: 'All Farms & Plots', path: '/farms', icon: Layers },
    { name: 'Farm Geospatial Map', path: '/map', icon: MapPin },
    { name: 'AI Recommendations', path: '/advisory', icon: Sparkles },
    { name: 'Irrigation Logs', path: '/irrigation', icon: CalendarCheck },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Live News', path: '/news', icon: Newspaper, badge: 'Live' },
  ];

  const navItems = isAdmin ? adminNavItems : farmerNavItems;

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden animate-in fade-in duration-200"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed lg:sticky top-0 lg:top-[65px] left-0 h-full lg:h-[calc(100vh-65px)] w-64 bg-white border-r border-slate-100 p-4 z-50 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          {/* Header on mobile */}
          <div className="lg:hidden flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Wheat className="w-5 h-5 text-agri-600" />
              <span className="font-bold text-slate-800 text-sm">Cane Advisory</span>
            </div>
            <button onClick={onCloseMobile} className="p-1 text-slate-400 hover:text-slate-600">
              ✕
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {isAdmin ? 'Agronomy Management' : 'Farmer Portal'}
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all ${
                      isActive
                        ? 'bg-agri-800 text-white shadow-sm shadow-agri-800/20 font-semibold'
                        : 'text-slate-600 hover:text-agri-800 hover:bg-slate-50'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                        item.badge === 'AI'
                          ? 'bg-amber-400/20 text-amber-600'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sugarcane Info Card */}
        <div className="rounded-2xl bg-gradient-to-br from-agri-50 to-emerald-100 p-3.5 border border-agri-200">
          <div className="flex items-center gap-2 text-agri-900 font-semibold text-xs mb-1">
            <Wheat className="w-4 h-4 text-agri-700" />
            <span>Sugarcane Growth Tip</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Peak Grand Growth stage requires up to 90 mm/month. Morning drip pulses prevent moisture stress.
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
