import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { AlertCircle, MapPin, CheckCircle, Navigation, Radio } from 'lucide-react';
import { io } from 'socket.io-client';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import OfflineSOS from '../components/OfflineSOS';

export default function SendSOS() {
  const isOnline = useNetworkStatus();
  const [formData, setFormData] = useState({ name: '', phone: '', message: '' });
  const [location, setLocation] = useState(null);
  const [status, setStatus] = useState('idle'); // idle, loading, success, tracking, error
  const [errorMsg, setErrorMsg] = useState('');
  
  // Tracking State
  const [activeReportInfo, setActiveReportInfo] = useState(null);
  const socketRef = useRef();

  // Removed camera recording state to prevent mobile touch/keyboard interference

  useEffect(() => {
    socketRef.current = io('http://localhost:5000');
    
    socketRef.current.on('update_sos', (updatedReport) => {
      setActiveReportInfo(prev => {
        if (prev && prev._id === updatedReport._id) {
          if (updatedReport.status === 'Assigned') {
            setStatus('tracking');
          }
          return updatedReport;
        }
        return prev;
      });
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    }
  }, []);

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return null;
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return (R * c).toFixed(1);
  };

  const [manualLocation, setManualLocation] = useState(false);

  const getLocation = () => {
    // Set manual inputs slightly delayed so we don't flash them if IP fetch is fast
    const fallback = () => {
      fetchFallbackLocation();
    };

    if (!navigator.onLine) {
      console.log("Device is offline. Skipping native GPS timeout and jumping to manual fallback.");
      setManualLocation(true);
      return;
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setManualLocation(false);
        },
        (error) => {
          console.warn("GPS Error:", error.message);
          fallback();
        },
        { timeout: 5000, enableHighAccuracy: false }
      );
    } else {
      fallback();
    }
  };

  const fetchFallbackLocation = async () => {
    console.log("Attempting IP-based location fallbacks...");
    
    // Service 1: ipapi.co (Can be blocked by some strict adblockers)
    try {
      const res = await axios.get('https://ipapi.co/json/', { timeout: 3000 });
      if (res.data && res.data.latitude && res.data.longitude) {
        setLocation({ lat: res.data.latitude, lng: res.data.longitude });
        setManualLocation(false);
        alert("GPS restricted. Used network tower (IP) to estimate location.");
        return;
      }
    } catch (err) {
      console.warn("Primary IP Fallback failed:", err.message);
    }

    // Service 2: ip-api.com (Unsecured HTTP fallback, often works when HTTPS IPs fail locally)
    try {
      const res2 = await axios.get('http://ip-api.com/json/', { timeout: 3000 });
      if (res2.data && res2.data.lat && res2.data.lon) {
        setLocation({ lat: res2.data.lat, lng: res2.data.lon });
        setManualLocation(false);
        alert("GPS restricted. Used secondary network tower (IP) to estimate location.");
        return;
      }
    } catch (err2) {
      console.warn("Secondary IP Fallback failed:", err2.message);
    }

    // If both IP services fail (or no internet at all when trying)
    setManualLocation(true);
  };

  const handleOfflineFallback = () => {
    alert("No internet connection detected. Redirecting to SMS to send offline SOS.");
    const targetNumber = "+919409630896"; // User's requested testing number
    
    // Handle both GPS coordinates or manual text location
    const locString = typeof location === 'string' ? location : `${location.lat},${location.lng}`;
    
    const smsBody = `SOS! Name: ${formData.name}, Msg: ${formData.message}, Loc: ${locString}`;
    const encodedBody = encodeURIComponent(smsBody);
    window.location.href = `sms:${targetNumber}?body=${encodedBody}`;
    setStatus('idle'); // Reset status so they can try again if they return
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!location) {
      alert("Please provide your location first by clicking the GPS button.");
      return;
    }

    if (!navigator.onLine) {
      handleOfflineFallback();
      return;
    }

    setStatus('loading');
    try {
      const res = await axios.post('http://localhost:5000/api/sos', {
        ...formData,
        location
      });
      const reportId = res.data._id;
      setActiveReportInfo(res.data);

      setStatus('success');
    } catch (err) {
      if (err.message === 'Network Error' || !err.response) {
        handleOfflineFallback();
        return;
      }
      setStatus('error');
      setErrorMsg(err.message || 'Failed to send SOS');
    }
  };

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-4 bg-brand-50">
        <div className="bg-white/90 backdrop-blur-lg p-8 rounded-2xl shadow-xl shadow-brand-200/30 text-center max-w-md w-full animate-fade-in-up border border-brand-100">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <Radio className="w-full h-full text-brand-300 animate-pulse" />
            <div className="absolute inset-0 border-4 border-brand-200 rounded-full animate-ping opacity-20"></div>
          </div>
          <h2 className="text-3xl font-bold text-brand-300 mb-2">SOS Broadcasted</h2>
          <p className="text-brand-300/80 mb-6 font-medium">
            Your emergency request is live on the Rescue Network. Keep this page open. You will be notified the moment a Rescue Team accepts your mission.
          </p>
          <div className="w-full h-2 bg-brand-100 rounded-full overflow-hidden mb-6">
            <div className="h-full bg-brand-300 animate-[pulse_2s_ease-in-out_infinite] w-full origin-left scale-x-100"></div>
          </div>

          {activeReportInfo?.ai_analysis?.first_aid_instructions && (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl text-left shadow-sm animate-fade-in-up">
              <h3 className="font-extrabold flex items-center gap-2 mb-2">
                <span>🚑</span> AI Medical Advice
              </h3>
              <p className="font-medium text-sm leading-relaxed">
                {activeReportInfo.ai_analysis.first_aid_instructions}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!isOnline) {
    return <OfflineSOS user={{ name: formData.name, phone: formData.phone, medicalConditions: formData.message }} />;
  }

  if (status === 'tracking' && activeReportInfo) {
    const dist = calculateDistance(
      location?.lat, location?.lng,
      activeReportInfo.rescuer_location?.lat, activeReportInfo.rescuer_location?.lng
    );

    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-4 bg-brand-50">
        <div className="bg-white/90 backdrop-blur-lg p-8 rounded-2xl shadow-2xl shadow-green-500/20 text-center max-w-md w-full animate-fade-in-up border-2 border-green-400">
          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-4 animate-bounce" />
          <h2 className="text-3xl font-extrabold text-brand-300 mb-1">Rescue is on the way!</h2>
          <p className="text-brand-300/80 mb-6 font-bold text-lg bg-green-50 py-2 rounded-lg border border-green-100">
            A Rescue Team has accepted your mission.
          </p>
          
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-brand-50 p-4 rounded-xl border border-brand-100 flex flex-col items-center">
              <span className="text-xs uppercase font-bold text-brand-200 mb-1">Estimated Arrival</span>
              <span className="text-2xl font-extrabold text-brand-300">{activeReportInfo.rescuer_eta || 'Unknown'}</span>
            </div>
            <div className="bg-brand-50 p-4 rounded-xl border border-brand-100 flex flex-col items-center">
              <span className="text-xs uppercase font-bold text-brand-200 mb-1">Distance</span>
              <span className="text-2xl font-extrabold text-brand-300">{dist ? `${dist} km` : 'Tracking...'}</span>
            </div>
          </div>

          <p className="text-sm font-medium text-brand-300/60 pb-2">
            Please remain calm and stay exactly where you are if it is safe to do so.
          </p>

          {activeReportInfo?.ai_analysis?.first_aid_instructions && (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl text-left shadow-sm animate-fade-in-up">
              <h3 className="font-extrabold flex items-center gap-2 mb-2">
                <span>🚑</span> AI Medical Advice
              </h3>
              <p className="font-medium text-sm leading-relaxed">
                {activeReportInfo.ai_analysis.first_aid_instructions}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6 lg:p-8 mt-10">
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-2xl shadow-brand-200/40 overflow-hidden border border-brand-100 animate-fade-in-up">
        <div className="bg-gradient-to-r from-red-600 to-red-500 p-6 text-white flex items-center gap-4">
          <AlertCircle className="w-10 h-10 animate-pulse" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-wide">Emergency SOS form</h1>
            <p className="opacity-90 font-medium">Please provide details so rescue teams can prioritize your request.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
            <label className="block text-sm font-semibold text-brand-300">Full Name</label>
            <input 
              type="text" required
              className="mt-1 block w-full rounded-lg border-brand-200/50 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm p-3 border bg-white/50 focus:bg-white transition-colors"
              value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-300">Phone Number</label>
            <input 
              type="tel" required
              className="mt-1 block w-full rounded-lg border-brand-200/50 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm p-3 border bg-white/50 focus:bg-white transition-colors"
              value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-brand-300">Emergency Description</label>
          <p className="text-xs text-brand-300/70 mt-1 mb-2 font-medium">
            Our AI will analyze your message to extract victims count, injuries, and situation severity.
            e.g., "We are trapped in a collapsed building. My mother is injured and bleeding."
          </p>
          <textarea 
            rows={4} required
            className="mt-1 block w-full rounded-lg border-brand-200/50 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm p-3 border bg-white/50 focus:bg-white transition-colors resize-none"
            placeholder="Describe what happened, how many people are with you, and any injuries..."
            value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-brand-300 mb-2">Your Location</label>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <button 
                type="button" 
                onClick={getLocation}
                className={`flex-1 flex justify-center items-center py-3 border border-transparent rounded-xl shadow-md text-sm font-bold text-white transition-all transform hover:scale-[1.02] ${location ? 'bg-green-500 hover:bg-green-600 shadow-green-500/30' : 'bg-brand-300 hover:bg-brand-200 shadow-brand-300/30'}`}
              >
                <MapPin className="w-5 h-5 mr-2" />
                {location && !manualLocation ? 'Location Captured ✓' : 'Get Current GPS Location'}
              </button>
              {location && !manualLocation && (
                <span className="text-sm font-mono font-bold text-brand-200 bg-brand-50 px-3 py-1 rounded-lg border border-brand-100">
                  {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </span>
              )}
            </div>

            {manualLocation && (
              <div className="bg-red-50 p-4 rounded-xl border border-red-200 animate-fade-in-up">
                <p className="text-sm text-red-700 font-bold mb-3 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  GPS access denied or blocked. Please provide your location:
                </p>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-4">
                    <input
                      type="number"
                      step="any"
                      placeholder="Latitude (e.g., 23.45)"
                      onChange={e => setLocation(prev => ({ ...(typeof prev === 'object' ? prev : {}), lat: parseFloat(e.target.value) || 0 }))}
                      className="flex-1 rounded-lg border-red-200 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm p-2 border bg-white"
                    />
                    <input
                      type="number"
                      step="any"
                      placeholder="Longitude (e.g., 72.31)"
                      onChange={e => setLocation(prev => ({ ...(typeof prev === 'object' ? prev : {}), lng: parseFloat(e.target.value) || 0 }))}
                      className="flex-1 rounded-lg border-red-200 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm p-2 border bg-white"
                    />
                  </div>
                  <div className="flex items-center gap-2 text-red-400 font-bold text-xs uppercase my-1">
                    <hr className="flex-1 border-red-200" /> OR <hr className="flex-1 border-red-200" />
                  </div>
                  <input
                    type="text"
                    placeholder="Type an address or nearby landmark (e.g., 'Near Central Mall')"
                    onChange={e => setLocation(e.target.value)}
                    className="w-full rounded-lg border-red-200 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm p-2 border bg-white"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {status === 'error' && <p className="text-red-500 text-sm font-bold bg-red-50 p-3 rounded-lg border border-red-100">{errorMsg}</p>}

        <div className="pt-4">
          <button 
            type="submit" 
            disabled={status === 'loading'}
            className="w-full flex justify-center py-4 border border-transparent rounded-xl shadow-xl shadow-red-500/20 text-lg font-bold text-white bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all hover:-translate-y-1 hover:scale-[1.01] disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
          >
              {status === 'loading' ? 'Analyzing & Sending...' : 'SEND EMERGENCY ALERT'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
