import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Globe2, Activity, MapPin, AlertTriangle } from 'lucide-react';

export default function Home() {
  return (
    <div className="bg-gradient-to-b from-brand-50 via-brand-100/30 to-brand-50 min-h-[calc(100vh-4rem)] overflow-hidden relative">
      {/* Decorative blobs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-200/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-brand-100/40 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" style={{ animationDelay: '2s' }} />

      <div className="relative isolate px-6 pt-14 lg:px-8 z-10 flex flex-col justify-center h-full min-h-[calc(100vh-4rem)]">
        <div className="mx-auto max-w-2xl py-20 text-center animate-fade-in-up">
          <h1 className="text-4xl font-extrabold tracking-tight text-brand-300 sm:text-6xl flex items-center justify-center gap-4 mb-6 drop-shadow-sm">
            <div className="relative">
              <ShieldAlert className="h-16 w-16 text-red-500 animate-pulse-slow" />
              <div className="absolute inset-0 bg-red-400 blur-xl opacity-30 rounded-full animate-pulse-slow"></div>
            </div>
            LifeSignal
          </h1>
          <p className="mt-6 text-lg leading-8 text-brand-300/80 font-medium max-w-xl mx-auto">
            AI-Powered Disaster Response & Victim Locator System. 
            Connecting those in need with rescue teams instantly using intelligent triage and real-time mapping.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link
              to="/sos"
              className="rounded-full bg-gradient-to-r from-red-600 to-red-500 px-8 py-4 text-lg font-bold text-white shadow-xl shadow-red-500/30 hover:shadow-red-500/50 hover:-translate-y-1 transition-all duration-300 w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <AlertTriangle className="w-5 h-5 animate-bounce" />
              Send Emergency SOS
            </Link>
            <Link to="/map" className="text-base font-semibold leading-6 text-brand-300 flex items-center justify-center gap-2 bg-white/60 hover:bg-white backdrop-blur-md px-8 py-4 rounded-full shadow-sm hover:shadow-md transition-all duration-300 w-full sm:w-auto border border-white/50 hover:border-brand-200 group">
              <Globe2 className="h-5 w-5 text-brand-200 group-hover:text-brand-300 transition-colors" /> View Live Map <span aria-hidden="true" className="group-hover:translate-x-1 transition-transform">→</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
