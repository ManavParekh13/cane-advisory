import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="min-h-[70vh] flex items-center justify-center px-4">
    <div className="glass-panel p-10 text-center max-w-md">
      <p className="text-6xl font-bold text-gradient">404</p>
      <h1 className="text-xl font-semibold mt-3">This page doesn’t exist</h1>
      <p className="text-sm text-slate-500 mt-2">The link may be broken, or the page may have moved.</p>
      <div className="flex justify-center gap-3 mt-6">
        <Link to="/" className="btn-neon">Go home</Link>
        <Link to="/help" className="btn-outline">Help</Link>
      </div>
    </div>
  </div>
);

export default NotFound;
