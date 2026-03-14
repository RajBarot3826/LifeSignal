import React, { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Users, AlertTriangle, CheckCircle2, Activity, ShieldAlert } from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useContext(AuthContext);
  const [reports, setReports] = useState([]);
  
  // Analytics State
  const [stats, setStats] = useState({
    total: 0,
    critical: 0,
    rescued: 0,
    avgScore: 0
  });

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/sos');
      const data = res.data;
      setReports(data);
      
      setStats({
        total: data.length,
        critical: data.filter(r => r.priority_level === 'Critical').length,
        rescued: data.filter(r => r.status === 'Rescued').length,
        avgScore: data.length > 0 ? Math.round(data.reduce((acc, r) => acc + r.priority_score, 0) / data.length) : 0
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-300 flex items-center gap-3">
            <ShieldAlert className="h-8 w-8 text-brand-200 animate-pulse-slow" />
            Admin Operations Center
          </h1>
          <p className="mt-2 text-brand-300/80 font-medium tracking-wide">Overview of all disaster response metrics and active operations.</p>
        </div>
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-lg shadow-brand-200/20 border border-brand-100 flex items-center gap-4 hover:-translate-y-1 transition-all duration-300">
          <div className="bg-blue-100 p-3 rounded-full text-blue-600"><Users className="w-8 h-8" /></div>
          <div>
            <p className="text-xs text-brand-300/60 font-bold uppercase tracking-wider mb-1">Total Active Cases</p>
            <h3 className="text-3xl font-extrabold text-brand-300">{stats.total}</h3>
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-lg shadow-brand-200/20 border border-brand-100 flex items-center gap-4 hover:-translate-y-1 transition-all duration-300">
          <div className="bg-red-50 p-3 rounded-full text-red-500"><AlertTriangle className="w-8 h-8" /></div>
          <div>
            <p className="text-xs text-brand-300/60 font-bold uppercase tracking-wider mb-1">Critical Emergencies</p>
            <h3 className="text-3xl font-extrabold text-brand-300">{stats.critical}</h3>
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-lg shadow-brand-200/20 border border-brand-100 flex items-center gap-4 hover:-translate-y-1 transition-all duration-300">
          <div className="bg-green-100 p-3 rounded-full text-green-500"><CheckCircle2 className="w-8 h-8" /></div>
          <div>
            <p className="text-xs text-brand-300/60 font-bold uppercase tracking-wider mb-1">Rescued Victims</p>
            <h3 className="text-3xl font-extrabold text-brand-300">{stats.rescued}</h3>
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-lg shadow-brand-200/20 border border-brand-100 flex items-center gap-4 hover:-translate-y-1 transition-all duration-300">
          <div className="bg-brand-100/40 p-3 rounded-full text-brand-200"><Activity className="w-8 h-8" /></div>
          <div>
            <p className="text-xs text-brand-300/60 font-bold uppercase tracking-wider mb-1">Avg Severity Score</p>
            <h3 className="text-3xl font-extrabold text-brand-300">{stats.avgScore}<span className="text-lg text-brand-300/50">/100</span></h3>
          </div>
        </div>
      </div>

      {/* Recent Alerts List */}
      <h2 className="text-xl font-extrabold text-brand-300 mb-4 tracking-wide">Latest System Logs</h2>
      <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl shadow-brand-200/20 border border-brand-100 overflow-hidden">
        <table className="min-w-full divide-y divide-brand-100">
          <thead className="bg-brand-50/80">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-brand-300/70 uppercase tracking-wider">Victim / Time</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-brand-300/70 uppercase tracking-wider">Priority</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-brand-300/70 uppercase tracking-wider">AI Flags</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-brand-300/70 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white/50 divide-y divide-brand-100/50">
            {reports.slice(0, 10).map((report) => (
              <tr key={report._id} className="hover:bg-brand-50/50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-extrabold text-brand-300">{report.name}</div>
                  <div className="text-xs font-semibold text-brand-300/60 mt-1">{new Date(report.createdAt).toLocaleString()}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-3 py-1 inline-flex text-[10px] leading-5 font-bold uppercase tracking-wider rounded-full shadow-sm text-white ${
                    report.priority_level === 'Critical' ? 'bg-red-500' :
                    report.priority_level === 'High' ? 'bg-orange-500' :
                    report.priority_level === 'Medium' ? 'bg-yellow-500' : 'bg-green-500'
                  }`}>
                    {report.priority_level} ({report.priority_score})
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-brand-300/80">
                  {report.people_count} People
                  {report.ai_analysis?.injury_detected && <span className="text-red-500 ml-2 font-extrabold bg-red-50 px-2 py-0.5 rounded border border-red-100 inline-block">Injuries</span>}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-brand-300/80">
                  <span className="font-bold bg-brand-50 border border-brand-100 px-3 py-1.5 rounded-lg inline-block">{report.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
