import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import { io } from 'socket.io-client';
import { AlertTriangle, Clock, Users, Activity } from 'lucide-react';

const createIcon = (color) => {
  return L.divIcon({
    className: 'custom-icon',
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
};

const colors = {
  Critical: '#ef4444', // red-500
  High: '#f97316',     // orange-500
  Medium: '#eab308',   // yellow-500
  Low: '#22c55e',      // green-500
  Pending: '#64748b'   // slate-500
};

export default function LiveMap() {
  const [reports, setReports] = useState([]);
  const [globalDisasters, setGlobalDisasters] = useState([]);
  const socketRef = useRef();

  useEffect(() => {
    // Fetch initial data
    axios.get('http://localhost:5000/api/sos')
      .then(res => setReports(res.data))
      .catch(err => console.error(err));

    // Fetch NASA EONET Data
    axios.get('https://eonet.gsfc.nasa.gov/api/v3/events?status=open')
      .then(res => {
        if(res.data && res.data.events) {
            setGlobalDisasters(res.data.events);
        }
      })
      .catch(err => console.error("NASA API Error:", err));

    // Socket connection
    socketRef.current = io('http://localhost:5000');
    
    socketRef.current.on('new_sos', (report) => {
      setReports(prev => [report, ...prev]);
    });

    socketRef.current.on('update_sos', (updatedReport) => {
      setReports(prev => prev.map(r => r._id === updatedReport._id ? updatedReport : r).filter(r => r.status !== 'Rescued'));
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, []);

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-brand-50">
      <div className="w-full md:w-1/3 bg-white/90 backdrop-blur-md border-r border-brand-200/30 h-full overflow-y-auto custom-scrollbar p-4 flex flex-col gap-4 z-10 shadow-xl shadow-brand-200/20">
        <h2 className="text-xl font-extrabold flex items-center gap-2 mb-2 text-brand-300">
          <Activity className="text-red-500 animate-pulse-slow" /> Live Emergency Feed
        </h2>
        
        {reports.length === 0 ? (
          <p className="text-brand-300/60 font-medium text-center py-10 bg-brand-100/20 rounded-xl border border-dashed border-brand-200/50">No active emergencies reported.</p>
        ) : (
          reports.map(report => (
            <div key={report._id} className="p-4 rounded-xl border border-brand-100 shadow-sm hover:shadow-md hover:shadow-brand-200/30 transition-all hover:-translate-y-0.5 bg-white">
              <div className="flex justify-between items-start mb-2">
                <span className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-wider font-extrabold text-white shadow-sm`} style={{ backgroundColor: colors[report.priority_level] || colors.Pending }}>
                  {report.priority_level}
                </span>
                <span className="text-xs font-semibold text-brand-300/60 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {new Date(report.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <h3 className="font-extrabold text-brand-300 text-lg">{report.name}</h3>
              <p className="text-sm font-medium text-brand-300/80 mt-1 line-clamp-2">{report.message}</p>
              
              <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-extrabold text-brand-300">
                <span className="flex items-center gap-1 bg-brand-100/30 px-2 py-1 rounded-lg border border-brand-200/50">
                  📍 Victim location
                </span>
                <span className={`flex items-center gap-1 px-2 py-1 rounded-lg border shadow-sm ${
                  report.priority_level === 'Critical' ? 'bg-red-100 text-red-800 border-red-200' :
                  report.priority_level === 'High' ? 'bg-orange-100 text-orange-800 border-orange-200' :
                  report.priority_level === 'Medium' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 'bg-green-100 text-green-800 border-green-200'
                }`}>
                  🚨 {report.priority_level} Priority
                </span>
                <span className="flex items-center gap-1 bg-blue-50 text-blue-800 px-2 py-1 rounded-lg border border-blue-200">
                  👨‍👩‍👧‍👦 {report.people_count} People
                </span>
              </div>
              
              <div className="mt-2 flex flex-wrap gap-1">
                {report.ai_analysis?.has_critical_injury && <span className="text-[9px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded font-bold border border-red-100">1️⃣ Critical injury</span>}
                {report.ai_analysis?.has_vulnerable && <span className="text-[9px] bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded font-bold border border-orange-100">2️⃣ Children/elderly</span>}
                {report.ai_analysis?.is_trapped && <span className="text-[9px] bg-yellow-50 text-yellow-600 px-1.5 py-0.5 rounded font-bold border border-yellow-100">3️⃣ Trapped victims</span>}
              </div>
            </div>
          ))
        )}
      </div>
      
      <div className="w-full md:w-2/3 h-[50vh] md:h-full relative z-0">
        <MapContainer center={[20, 0]} zoom={2} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="http://osm.org/copyright">OSM</a>'
          />
          {globalDisasters.map(event => {
            if (!event.geometry || event.geometry.length === 0) return null;
            const geo = event.geometry[0];
            if (geo.type !== 'Point') return null;
            
            // NASA EONET returns coordinates as [longitude, latitude]
            const [lng, lat] = geo.coordinates;
            
            // Determine color based on category
            let color = '#3b82f6'; // blue default
            const cat = event.categories[0]?.id;
            if (cat === 'wildfires') color = '#f97316'; // orange
            else if (cat === 'severeStorms') color = '#0ea5e9'; // sky
            else if (cat === 'volcanoes') color = '#ef4444'; // red
            else if (cat === 'seaLakeIce') color = '#93c5fd'; // light blue
            else if (cat === 'earthquakes') color = '#78716c'; // stone

            return (
              <CircleMarker 
                key={event.id}
                center={[lat, lng]} 
                radius={10}
                pathOptions={{ color: color, fillColor: color, fillOpacity: 0.4, weight: 2 }}
              >
                <Popup className="rounded-lg">
                  <div className="p-2 min-w-[200px]">
                    <span className="text-[10px] font-extrabold text-brand-200 uppercase tracking-wider mb-1 block bg-brand-50 px-2 py-1 rounded w-fit border border-brand-100">📡 NASA Live Satellite Data</span>
                    <h3 className="font-extrabold text-md border-b pb-1 mb-2 text-brand-300 leading-tight">{event.title}</h3>
                    <div className="flex flex-col gap-1 mt-2">
                       <span className="text-xs font-bold text-gray-600">Category: {event.categories[0]?.title}</span>
                       <span className="text-xs text-gray-500">Last updated: {new Date(geo.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {reports.map((report) => (
            <Marker 
              key={report._id} 
              position={[report.location.lat, report.location.lng]}
              icon={createIcon(colors[report.priority_level] || colors.Pending)}
            >
              <Popup className="rounded-lg">
                <div className="p-1 min-w-[200px]">
                  <h3 className="font-bold text-lg border-b pb-1 mb-2 text-brand-300">{report.name}</h3>
                  <div className="flex flex-col gap-2 mt-2">
                    <span className="flex items-center gap-2 text-sm font-semibold bg-gray-50 p-1.5 rounded border">
                      📍 Victim location
                    </span>
                    <span className={`flex items-center gap-2 text-sm font-bold p-1.5 rounded border ${
                      report.priority_level === 'Critical' ? 'bg-red-100 text-red-800 border-red-200' :
                      report.priority_level === 'High' ? 'bg-orange-100 text-orange-800 border-orange-200' :
                      report.priority_level === 'Medium' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 'bg-green-100 text-green-800 border-green-200'
                    }`}>
                      🚨 Priority level: {report.priority_level}
                    </span>
                    <span className="flex items-center gap-2 text-sm font-semibold bg-blue-50 text-blue-800 p-1.5 rounded border border-blue-200">
                      👨‍👩‍👧‍👦 Number of people: {report.people_count}
                    </span>
                  </div>
                  
                  {(report.ai_analysis?.has_critical_injury || report.ai_analysis?.has_vulnerable || report.ai_analysis?.is_trapped) && (
                    <div className="mt-2 border-t pt-2 border-gray-100">
                      <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">Rescue Priority Ranking:</p>
                      <div className="flex flex-col gap-1">
                        {report.ai_analysis?.has_critical_injury && <span className="text-xs font-bold text-red-600">1️⃣ Critical injury</span>}
                        {report.ai_analysis?.has_vulnerable && <span className="text-xs font-bold text-orange-600">2️⃣ Children / elderly</span>}
                        {report.ai_analysis?.is_trapped && <span className="text-xs font-bold text-yellow-600">3️⃣ Trapped victims</span>}
                      </div>
                    </div>
                  )}
                  
                  <p className="text-xs mt-3 italic border-l-2 pl-2 border-brand-200 text-brand-300">"{report.message}"</p>
                  <p className="text-xs mt-1 text-gray-500">Phone: {report.phone}</p>
                  
                  <div className="mt-3 flex justify-between gap-2">
                     <span className="text-xs font-bold bg-gray-100 px-2 py-1 rounded">Status: {report.status}</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
