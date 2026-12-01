import React from 'react';
import { Link } from 'react-router-dom';

const SiteFooter = () => (
  <footer className="mt-auto border-t border-slate-100 px-4 sm:px-6 py-8 text-sm text-slate-500">
    <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
      <p>
        © {new Date().getFullYear()} <span className="text-white font-medium">Cane Advisory</span>. Built for precision
        sugarcane irrigation.
      </p>
      <nav aria-label="Footer" className="flex flex-wrap gap-5">
        <Link to="/how-it-works" className="hover:text-agri-500">How it works</Link>
        <Link to="/news" className="hover:text-agri-500">Live news</Link>
        <Link to="/help" className="hover:text-agri-500">Help & FAQ</Link>
      </nav>
    </div>
  </footer>
);

export default SiteFooter;
