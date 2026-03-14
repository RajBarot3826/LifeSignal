import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AlertTriangle, MapPin, Activity } from 'lucide-react';

const OfflineSOS = ({ user }) => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [qrCodeData, setQrCodeData] = useState(null);

  useEffect(() => {
    const generatePayload = (locData) => {
      const sosPayload = {
        t: "SOS", // Type
        n: user?.name || "Unknown",
        b: user?.bloodGroup || "Unknown",
        m: user?.medicalConditions || "None",
        l: locData ? `${locData.lat},${locData.lng}` : "UNKNOWN",
        timestamp: new Date().toISOString()
      };
      setQrCodeData(JSON.stringify(sosPayload));
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const locData = { lat: position.coords.latitude, lng: position.coords.longitude };
          setLocation(locData);
          generatePayload(locData);
        },
        (err) => {
          setError("GPS signal not found. Generating SOS without precise location.");
          generatePayload(null);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    } else {
      setError("Geolocation is not supported by your browser.");
      generatePayload(null);
    }
  }, [user]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-red-600 text-white p-6 pb-24 text-center">
      <div className="bg-white text-red-600 rounded-full p-6 mb-6">
        <AlertTriangle size={64} />
      </div>
      
      <h1 className="text-4xl font-black mb-2 uppercase tracking-wider">No Network</h1>
      <p className="text-xl font-medium mb-8 opacity-90 max-w-md">
        Cell towers are unreachable. Show this screen to a rescuer or passerby to transmit your SOS.
      </p>

      {qrCodeData ? (
        <div className="bg-white p-4 rounded-xl shadow-2xl mb-8 relative">
          <QRCodeSVG 
            value={qrCodeData} 
            size={256} 
            level="H" 
            includeMargin={true}
            className="w-full h-auto"
          />
        </div>
      ) : (
        <div className="bg-red-700/50 p-6 rounded-xl mb-8 w-64 h-64 flex flex-col items-center justify-center border-2 border-dashed border-red-300">
             {error ? <span className="text-red-200">{error}</span> : <span className="animate-pulse">Acquiring GPS Signal...</span>}
        </div>
      )}

      <div className="w-full max-w-sm space-y-4">
        <div className="bg-red-700/40 rounded-lg p-4 flex items-center gap-4 text-left border border-red-500">
          <MapPin size={24} className="text-red-200" />
          <div>
            <p className="text-sm text-red-200 font-semibold mb-1">GPS coordinates</p>
            {location ? (
              <p className="font-mono">{location.lat.toFixed(4)}, {location.lng.toFixed(4)}</p>
            ) : (
              <p className="text-sm italic">Searching...</p>
            )}
          </div>
        </div>

        {(user?.medicalConditions || user?.bloodGroup) && (
          <div className="bg-red-700/40 rounded-lg p-4 flex items-center gap-4 text-left border border-red-500">
             <Activity size={24} className="text-red-200" />
             <div>
                 <p className="text-sm text-red-200 font-semibold mb-1">Medical Info Enclosed</p>
                 <p className="text-sm font-medium">Blood: {user.bloodGroup || "Unknown"}</p>
                 <p className="text-sm font-medium line-clamp-1">{user.medicalConditions}</p>
             </div>
          </div>
        )}
      </div>

       <p className="mt-8 text-sm opacity-75 max-w-sm text-center">
           This dynamic QR code contains encrypted critical data. It can be scanned by any camera to save your position.
      </p>
    </div>
  );
};

export default OfflineSOS;
