import React, { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { io } from 'socket.io-client';
import { AlertOctagon, CheckCircle2, Navigation, Activity, Video } from 'lucide-react';

export default function RescueDashboard() {
  const { user } = useContext(AuthContext);
  const [reports, setReports] = useState([]);
  const [socket, setSocket] = useState(null);
  
  // Modal State
  const [activeModalReportId, setActiveModalReportId] = useState(null);
  const [rescuerEta, setRescuerEta] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  
  // Video Modal
  const [activeVideoModalReport, setActiveVideoModalReport] = useState(null);

  useEffect(() => {
    fetchReports();

    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('new_sos', (report) => {
      setReports(prev => {
        const arr = [report, ...prev];
        return arr.sort((a,b) => b.priority_score - a.priority_score);
      });
    });

    newSocket.on('update_sos', (updatedReport) => {
      setReports(prev => {
        let arr = prev.map(r => r._id === updatedReport._id ? updatedReport : r);
        if (updatedReport.status === 'Rescued') {
          arr = arr.filter(r => r._id !== updatedReport._id);
        }
        return arr.sort((a,b) => b.priority_score - a.priority_score);
      });
    });

    return () => newSocket.close();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/sos');
      setReports(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const acceptTask = async (reportId) => {
    setActiveModalReportId(reportId);
    setRescuerEta('');
  };

  const confirmAcceptTask = async () => {
    if (!rescuerEta.trim()) {
      alert("Please enter an Estimated Time of Arrival (ETA).");
      return;
    }

    setIsAssigning(true);

    const assignTask = async (locationData = null) => {
      try {
        await axios.post('http://localhost:5000/api/rescue/assign', { 
          victim_id: activeModalReportId,
          rescuer_eta: rescuerEta,
          rescuer_location: locationData
        });
        setActiveModalReportId(null);
        setRescuerEta('');
        // Socket handles the state update
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to assign task');
      } finally {
        setIsAssigning(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          assignTask({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error("Location error:", error);
          // Proceed without location if denied/failed
          assignTask(null);
        }
      );
    } else {
      assignTask(null);
    }
  };

  const markRescued = async (reportId) => {
    try {
      await axios.put(`http://localhost:5000/api/sos/${reportId}/status`, { status: 'Rescued' });
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-300 flex items-center gap-3">
            <Activity className="h-8 w-8 text-brand-200 animate-pulse-slow" />
            Rescue Operations Command
          </h1>
          <p className="mt-2 text-brand-300/80 font-medium tracking-wide">AI-Prioritized Task List. Respond to Critical emergencies first.</p>
        </div>
      </div>

      <div className="grid gap-6">
        {reports.map((report) => (
          <div key={report._id} className={`bg-white/80 backdrop-blur-md rounded-2xl shadow-lg hover:shadow-xl shadow-brand-200/20 border-l-[6px] p-6 transition-all duration-300 hover:-translate-y-1 ${
            report.priority_level === 'Critical' ? 'border-l-red-500' :
            report.priority_level === 'High' ? 'border-l-orange-500' :
            report.priority_level === 'Medium' ? 'border-l-yellow-500' : 'border-l-green-500'
          }`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm ${
                    report.priority_level === 'Critical' ? 'bg-red-500' :
                    report.priority_level === 'High' ? 'bg-orange-500' :
                    report.priority_level === 'Medium' ? 'bg-yellow-500' : 'bg-green-500'
                  }`}>
                    {report.priority_level} Priority ({report.priority_score})
                  </span>
                  <span className="text-xs font-bold text-brand-300 bg-brand-100/30 border border-brand-200/50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Status: {report.status}
                  </span>
                </div>
                
                <h3 className="text-xl font-extrabold text-brand-300 mb-1">{report.name}</h3>
                <p className="text-brand-300/80 font-medium italic border-l-2 pl-3 border-brand-200/50 bg-brand-50/50 py-1 pr-2 rounded-r bg-opacity-50">"{report.message}"</p>
                
                <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  {report.ai_analysis?.has_critical_injury && (
                    <span className="bg-red-100 text-red-800 font-extrabold px-3 py-1.5 rounded-lg border border-red-200 flex items-center gap-1 shadow-sm">
                      1️⃣ Critical injury
                    </span>
                  )}
                  {report.ai_analysis?.has_vulnerable && (
                    <span className="bg-orange-100 text-orange-800 font-extrabold px-3 py-1.5 rounded-lg border border-orange-200 flex items-center gap-1 shadow-sm">
                      2️⃣ Children / elderly
                    </span>
                  )}
                  {report.ai_analysis?.is_trapped && (
                    <span className="bg-yellow-100 text-yellow-800 font-extrabold px-3 py-1.5 rounded-lg border border-yellow-200 flex items-center gap-1 shadow-sm">
                      3️⃣ Trapped victims
                    </span>
                  )}
                  {(!report.ai_analysis?.has_critical_injury && !report.ai_analysis?.has_vulnerable && !report.ai_analysis?.is_trapped) && (
                    <span className="bg-brand-100/50 text-brand-300 font-bold px-3 py-1.5 rounded-lg border border-brand-200/30">
                      Standard Emergency
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 min-w-[200px]">
                <a 
                  href={`https://www.google.com/maps/dir/?api=1&destination=${report.location.lat},${report.location.lng}`} 
                  target="_blank" rel="noreferrer"
                  className="flex items-center justify-center gap-2 bg-brand-100/30 hover:bg-brand-100/60 text-brand-300 border border-brand-200/50 hover:border-brand-200 py-3 px-4 rounded-xl font-bold transition-all hover:scale-[1.02]"
                >
                  <Navigation className="w-5 h-5 text-brand-300"/> Navigate
                </a>
                
                {report.status === 'Pending' && (
                  <button 
                    onClick={() => acceptTask(report._id)}
                    className="flex items-center justify-center gap-2 bg-brand-300 hover:bg-brand-200 text-white py-3 px-4 rounded-xl font-bold transition-all shadow-lg hover:shadow-brand-300/40 hover:-translate-y-0.5 hover:scale-[1.02]"
                  >
                    <AlertOctagon className="w-5 h-5" /> Accept Mission
                  </button>
                )}
                
                {report.status === 'Assigned' && (
                  <button 
                    onClick={() => markRescued(report._id)}
                    className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white py-3 px-4 rounded-xl font-bold transition-all shadow-lg hover:shadow-green-500/40 hover:-translate-y-0.5 hover:scale-[1.02]"
                  >
                    <CheckCircle2 className="w-5 h-5" /> Mark as Rescued
                  </button>
                )}

                {(report.video_front || report.video_rear) && (
                  <button 
                    onClick={() => setActiveVideoModalReport(report)}
                    className="flex items-center justify-center gap-2 bg-purple-500 hover:bg-purple-400 text-white py-3 px-4 rounded-xl font-bold transition-all shadow-lg hover:shadow-purple-500/40 hover:-translate-y-0.5 hover:scale-[1.02]"
                  >
                    <Video className="w-5 h-5" /> Play Video
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {reports.length === 0 && (
          <div className="text-center py-20 bg-white/50 backdrop-blur-sm rounded-2xl border-2 border-dashed border-brand-200/50 shadow-sm animate-fade-in-up">
            <CheckCircle2 className="w-20 h-20 text-brand-200 mx-auto mb-4 opacity-70 animate-pulse-slow" />
            <h3 className="text-2xl font-extrabold text-brand-300 mb-2">All Clear</h3>
            <p className="text-brand-300/70 font-medium text-lg">No active rescue missions at this time.</p>
          </div>
        )}
      </div>

      {/* ETA Modal */}
      {activeModalReportId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-300/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-brand-100 flex flex-col gap-4 animate-fade-in-up">
            <h2 className="text-2xl font-extrabold text-brand-300 flex items-center gap-2">
              <Navigation className="w-6 h-6 text-brand-200" /> Accept Mission
            </h2>
            <p className="text-brand-300/80 font-medium text-sm">
              Please provide an Estimated Time of Arrival (ETA) to reassure the victims. Your current GPS location will also be shared with them so they can track your approach.
            </p>
            
            <div className="mt-2">
              <label className="block text-sm font-bold text-brand-300 mb-1">Estimated Time of Arrival (ETA)</label>
              <input 
                type="text" 
                placeholder="e.g., 10 minutes, 1 hour"
                value={rescuerEta}
                onChange={e => setRescuerEta(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-brand-200/50 focus:border-brand-200 focus:ring-2 focus:ring-brand-200/20 bg-brand-50/50 text-brand-300 font-medium placeholder:text-brand-300/40"
              />
            </div>

            <div className="flex gap-3 justify-end mt-4">
              <button 
                onClick={() => setActiveModalReportId(null)}
                disabled={isAssigning}
                className="px-5 py-2.5 rounded-xl font-bold text-brand-300 bg-brand-100/50 hover:bg-brand-100 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                onClick={confirmAcceptTask}
                disabled={isAssigning || !rescuerEta.trim()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white bg-brand-300 hover:bg-brand-200 transition-colors disabled:opacity-70 shadow-lg shadow-brand-300/30"
              >
                {isAssigning ? 'Sharing Location...' : 'Confirm & Track'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Modal */}
      {activeVideoModalReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-300/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl border border-brand-100 flex flex-col gap-4 animate-fade-in-up">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-2xl font-extrabold text-brand-300 flex items-center gap-2">
                <Video className="w-6 h-6 text-brand-200" /> Incident Video Footage
              </h2>
              <button onClick={() => setActiveVideoModalReport(null)} className="px-4 py-2 bg-brand-100/50 text-brand-300 font-bold rounded-xl hover:bg-brand-100 transition-colors">
                Close
              </button>
            </div>
            
            <div className={`grid gap-6 ${activeVideoModalReport.video_front && activeVideoModalReport.video_rear ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
              {activeVideoModalReport.video_front && (
                <div className="flex flex-col gap-2">
                  <span className="font-extrabold text-brand-300 bg-brand-50 px-3 py-1 rounded w-fit border border-brand-100">Front Camera</span>
                  <video controls className="w-full rounded-2xl bg-black max-h-[60vh] object-contain shadow-inner border-[4px] border-brand-100">
                    <source src={`http://localhost:5000${activeVideoModalReport.video_front}`} type="video/webm" />
                    <source src={`http://localhost:5000${activeVideoModalReport.video_front}`} type="video/mp4" />
                  </video>
                </div>
              )}
              {activeVideoModalReport.video_rear && (
                <div className="flex flex-col gap-2">
                  <span className="font-extrabold text-brand-300 bg-brand-50 px-3 py-1 rounded w-fit border border-brand-100">Rear Camera</span>
                  <video controls className="w-full rounded-2xl bg-black max-h-[60vh] object-contain shadow-inner border-[4px] border-brand-100">
                    <source src={`http://localhost:5000${activeVideoModalReport.video_rear}`} type="video/webm" />
                    <source src={`http://localhost:5000${activeVideoModalReport.video_rear}`} type="video/mp4" />
                  </video>
                </div>
              )}
            </div>
            {(!activeVideoModalReport.video_front && !activeVideoModalReport.video_rear) && (
              <div className="py-12 text-center text-brand-300/50 font-bold">
                No video footage was successfully uploaded for this mission.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
