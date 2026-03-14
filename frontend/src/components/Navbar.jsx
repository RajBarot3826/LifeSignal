import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { AlertTriangle, Map, ShieldAlert, LogOut, User } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);

  return (
    <nav className="bg-brand-300 shadow-lg sticky top-0 z-50 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2 group">
              <ShieldAlert className="h-8 w-8 text-red-500 group-hover:scale-110 transition-transform duration-300" />
              <span className="font-bold text-xl text-white tracking-tight">LifeSignal</span>
            </Link>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8 items-center">
              <Link to="/map" className="text-brand-100 hover:text-white hover:bg-brand-200/20 px-3 py-2 rounded-md inline-flex items-center text-sm font-medium transition-colors duration-200">
                <Map className="w-4 h-4 mr-2"/> Live Map
              </Link>
              {user && user.role === 'Admin' && (
                <Link to="/rescue" className="text-brand-100 hover:text-white hover:bg-brand-200/20 px-3 py-2 rounded-md inline-flex items-center text-sm font-medium transition-colors duration-200">
                  Rescue Operations
                </Link>
              )}
              {user && user.role === 'Admin' && (
                <Link to="/admin" className="text-brand-100 hover:text-white hover:bg-brand-200/20 px-3 py-2 rounded-md inline-flex items-center text-sm font-medium transition-colors duration-200">
                  Admin Panel
                </Link>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Link to="/sos" className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-full shadow-lg shadow-red-500/30 text-white bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-300 focus:ring-red-500 animate-pulse-slow transition-all hover:scale-105">
              <AlertTriangle className="w-4 h-4 mr-2"/>
              Send SOS
            </Link>
            {user ? (
              <div className="flex items-center gap-4 ml-4 border-l pl-4 border-brand-200/30">
                <span className="text-sm text-brand-50 flex items-center gap-2">
                  <User className="w-4 h-4 text-brand-100" /> {user.name}
                </span>
                <button onClick={logout} className="text-brand-100 hover:text-red-400 transition-colors">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="text-sm font-medium text-brand-100 hover:text-white transition-colors ml-4 bg-brand-200/20 px-4 py-2 rounded-full hover:bg-brand-200/40">
                Login / Register
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
