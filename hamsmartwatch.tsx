import React, { useState, useEffect, useCallback } from 'react';
import { Menu, Compass, MapPin, Search, Sunrise, Satellite, Clock, Activity, Map as MapIcon, Globe } from 'lucide-react';

// --- Utility Functions ---
const calculateGridLocator = (lat, lng) => {
  if (!lat || !lng) return '----';
  let longitude = lng + 180;
  let latitude = lat + 90;
  const upperCase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowerCase = "abcdefghijklmnopqrstuvwxyz";
  let locator = "";

  locator += upperCase[Math.floor(longitude / 20)];
  locator += upperCase[Math.floor(latitude / 10)];
  longitude %= 20;
  latitude %= 10;
  locator += Math.floor(longitude / 2);
  locator += Math.floor(latitude / 1);
  longitude %= 2;
  latitude %= 1;
  locator += lowerCase[Math.floor(longitude / (2 / 24))];
  locator += lowerCase[Math.floor(latitude / (1 / 24))];
  return locator;
};

const getMoonAge = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  let c = Math.floor(year / 100);
  let e = 2 - c + Math.floor(c / 4);
  let jd = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + e - 1524.5;
  let daysSinceNew = jd - 2451549.5;
  let newMoons = daysSinceNew / 29.53;
  let age = (newMoons - Math.floor(newMoons)) * 29.53;
  return age.toFixed(1);
};

// --- Main Component ---
export default function HamDashboard() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [time, setTime] = useState(new Date());
  const [timeOffset, setTimeOffset] = useState(0);
  const [location, setLocation] = useState({ lat: null, lng: null });
  const [address, setAddress] = useState({ pref: '取得中...', city: '' });
  const [jcc, setJcc] = useState('----/-');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // NTP Time Sync Mock
  useEffect(() => {
    const syncTime = async () => {
      try {
        // Dummy implementation for ntp.nict.jp
        setTimeOffset(0); 
      } catch (e) {
        console.error("NTP sync failed", e);
      }
    };
    syncTime();
    const syncInterval = setInterval(syncTime, 15 * 60 * 1000); 
    const timer = setInterval(() => {
      setTime(new Date(Date.now() + timeOffset));
    }, 1000);
    return () => { clearInterval(syncInterval); clearInterval(timer); };
  }, [timeOffset]);

  // Geolocation
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setLocation({ lat: latitude, lng: longitude });
          
          // Mock JCC Data
          const area = "1";
          const jccCode = "1301"; 
          setJcc(`${jccCode}/${area}`);

          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`);
            const data = await res.json();
            if (data && data.address) {
              setAddress({
                pref: data.address.province || data.address.state || '不明',
                city: data.address.city || data.address.town || data.address.village || data.address.county || '不明'
              });
            }
          } catch (e) {
            setAddress({ pref: '位置情報', city: '取得エラー' });
          }
        },
        (error) => console.error("GPS Error:", error),
        { enableHighAccuracy: true }
      );
    }
  }, []);

  const formatTime = (d) => d.toLocaleTimeString('ja-JP', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const formatDate = (d) => d.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });

  // --- Sub Components ---
  const DashboardCard = ({ title, icon: Icon, children, className = "" }) => (
    <div className={`bg-gray-800 rounded-xl border border-gray-700 p-5 shadow-lg ${className}`}>
      <div className="flex items-center gap-2 mb-4 border-b border-gray-700 pb-2">
        <Icon className="text-green-500" size={20} />
        <h2 className="text-lg font-semibold text-gray-200">{title}</h2>
      </div>
      <div>{children}</div>
    </div>
  );

  const CurrentLocationPanel = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <DashboardCard title="Current Location & JCC" icon={MapPin}>
        <div className="flex flex-col h-full justify-center">
          <div className="text-sm text-gray-400 mb-1">{address.pref}</div>
          <div className="text-2xl font-bold text-white mb-4">{address.city || 'Searching...'}</div>
          
          <div className="flex justify-between items-end border-t border-gray-700 pt-4">
            <div>
              <div className="text-xs text-green-500 mb-1">JCC / Area</div>
              <div className="text-4xl font-mono text-green-400 font-bold tracking-tight">{jcc}</div>
            </div>
          </div>
        </div>
      </DashboardCard>

      <DashboardCard title="Grid Locator" icon={Globe}>
        <div className="flex flex-col h-full justify-center items-center py-4">
           <div className="text-sm text-gray-400 mb-2">Maidenhead Grid Locator</div>
           <div className="text-5xl font-mono text-white font-bold bg-gray-900 px-6 py-4 rounded-lg border border-gray-700 shadow-inner">
             {calculateGridLocator(location.lat, location.lng)}
           </div>
           {location.lat && (
             <div className="mt-4 text-xs text-gray-500 font-mono">
               {location.lat.toFixed(5)}N, {location.lng.toFixed(5)}E
             </div>
           )}
        </div>
      </DashboardCard>
    </div>
  );

  const PotaSotaPanel = () => (
    <DashboardCard title="Nearby POTA & SOTA" icon={Activity}>
      <div className="space-y-4">
        {[
          { type: 'POTA', id: 'JP-1234', name: '〇〇県立自然公園', dist: '2.3km', color: 'text-yellow-500' },
          { type: 'SOTA', id: 'JA/KN-001', name: '筑波山', dist: '15.5km', color: 'text-red-500' },
          { type: 'POTA', id: 'JP-5678', name: '△△国定公園', dist: '22.1km', color: 'text-yellow-500' }
        ].map((item, i) => (
          <div key={i} className="flex justify-between items-center p-3 bg-gray-900 rounded-lg border border-gray-700">
             <div>
               <div className="flex items-center gap-2">
                 <span className={`font-bold text-sm ${item.color}`}>{item.type}</span>
                 <span className="font-mono text-white">{item.id}</span>
               </div>
               <div className="text-sm text-gray-400">{item.name}</div>
             </div>
             <div className="text-gray-300 font-mono text-sm">{item.dist}</div>
          </div>
        ))}
      </div>
    </DashboardCard>
  );

  const SearchPanel = () => (
    <DashboardCard title="Search Database" icon={Search}>
      <div className="space-y-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1">住所から検索</label>
          <div className="flex gap-2">
            <input type="text" placeholder="例: 東京都千代田区" className="flex-1 bg-gray-900 border border-gray-600 rounded p-2 text-white text-sm focus:border-green-500 outline-none" />
            <button className="bg-green-600 hover:bg-green-500 text-white px-4 rounded text-sm transition">検索</button>
          </div>
        </div>
        <div className="border-t border-gray-700 my-2"></div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">GL/JCCから検索</label>
          <div className="flex gap-2">
            <input type="text" placeholder="例: PM95vq または 1301" className="flex-1 bg-gray-900 border border-gray-600 rounded p-2 text-white text-sm focus:border-blue-500 outline-none" />
            <button className="bg-blue-600 hover:bg-blue-500 text-white px-4 rounded text-sm transition">検索</button>
          </div>
        </div>
        
        <div className="mt-4 p-4 bg-gray-900 rounded-lg border border-gray-700">
          <div className="text-xs text-gray-500 mb-2">検索結果</div>
          <div className="text-gray-300 text-sm">千代田区, 東京都</div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="bg-gray-800 p-2 rounded"><span className="text-xs text-gray-400 block">JCC</span><span className="font-mono text-white">1301</span></div>
            <div className="bg-gray-800 p-2 rounded"><span className="text-xs text-gray-400 block">G.L.</span><span className="font-mono text-white">PM95vq</span></div>
          </div>
        </div>
      </div>
    </DashboardCard>
  );

  const AstroPanel = () => (
    <DashboardCard title="Astronomical Data" icon={Sunrise}>
       <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-gray-900 p-4 rounded-lg flex flex-col items-center justify-center border border-gray-700">
            <div className="text-yellow-500 mb-1"><Sunrise size={24} /></div>
            <div className="text-gray-400 text-xs mb-1">Sunrise</div>
            <div className="text-xl font-mono text-white">06:15</div>
          </div>
          <div className="bg-gray-900 p-4 rounded-lg flex flex-col items-center justify-center border border-gray-700">
            <div className="text-orange-500 mb-1"><Sunrise size={24} className="rotate-180" /></div>
            <div className="text-gray-400 text-xs mb-1">Sunset</div>
            <div className="text-xl font-mono text-white">16:45</div>
          </div>
          <div className="bg-gray-900 p-4 rounded-lg flex flex-col items-center justify-center border border-gray-700">
            <div className="text-gray-300 mb-1"><div className="w-6 h-6 rounded-full bg-gray-400 shadow-[inset_-6px_-2px_0px_rgba(0,0,0,0.5)]"></div></div>
            <div className="text-gray-400 text-xs mb-1">Moon Age</div>
            <div className="text-xl font-mono text-white">{getMoonAge(time)}</div>
          </div>
       </div>
    </DashboardCard>
  );

  const SensorsPanel = () => {
    const [orientation, setOrientation] = useState({ alpha: 0, beta: 0, gamma: 0 });
    const [permissionGranted, setPermissionGranted] = useState(false);

    const requestAccess = () => {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission()
          .then(res => {
            if (res === 'granted') {
              window.addEventListener('deviceorientation', handleOrientation);
              setPermissionGranted(true);
            }
          }).catch(console.error);
      } else {
        window.addEventListener('deviceorientation', handleOrientation);
        setPermissionGranted(true);
      }
    };

    const handleOrientation = (e) => {
      setOrientation({ alpha: e.alpha || 0, beta: e.beta || 0, gamma: e.gamma || 0 });
    };

    useEffect(() => {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
         window.addEventListener('deviceorientation', handleOrientation);
         setPermissionGranted(true);
      }
      return () => window.removeEventListener('deviceorientation', handleOrientation);
    }, []);

    return (
      <DashboardCard title="Sensors" icon={Compass}>
        {!permissionGranted ? (
           <div className="flex justify-center p-8"><button onClick={requestAccess} className="bg-green-600 hover:bg-green-500 text-white px-6 py-2 rounded">Enable Sensors</button></div>
        ) : (
          <div className="flex flex-col sm:flex-row justify-around items-center gap-8 py-4">
            {/* Compass */}
            <div className="flex flex-col items-center">
              <div className="text-xs text-gray-400 mb-2">Compass</div>
              <div className="relative w-32 h-32 rounded-full border-4 border-gray-700 bg-gray-900 flex items-center justify-center">
                <div 
                  className="w-1 h-28 origin-center transition-transform duration-100 ease-out flex flex-col items-center"
                  style={{ transform: `rotate(${-orientation.alpha}deg)` }}
                >
                  <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[14px] border-b-red-500"></div>
                  <div className="w-1 h-full bg-gray-600"></div>
                  <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[14px] border-t-white"></div>
                </div>
                <div className="absolute text-sm font-bold text-white bg-black/50 px-2 rounded-full border border-gray-600">{Math.round(orientation.alpha)}°</div>
              </div>
            </div>

            {/* Level */}
            <div className="flex flex-col items-center">
              <div className="text-xs text-gray-400 mb-2">Bubble Level</div>
              <div className="relative w-32 h-32 rounded-full border-4 border-gray-700 bg-gray-800 overflow-hidden flex items-center justify-center">
                <div className="absolute w-full h-[1px] bg-gray-600"></div>
                <div className="absolute h-full w-[1px] bg-gray-600"></div>
                <div className="absolute w-8 h-8 rounded-full border-2 border-green-500/50"></div>
                <div 
                  className="w-6 h-6 bg-green-500 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.8)] transition-transform duration-75 ease-out"
                  style={{ transform: `translate(${Math.min(Math.max(orientation.gamma * 2, -50), 50)}px, ${Math.min(Math.max(orientation.beta * 2, -50), 50)}px)` }}
                />
              </div>
            </div>
          </div>
        )}
      </DashboardCard>
    );
  };

  const SatellitePanel = () => (
    <DashboardCard title="GNSS Status" icon={Satellite}>
      <div className="flex flex-col sm:flex-row gap-6">
        <div className="relative w-40 h-40 mx-auto sm:mx-0 rounded-full border border-green-900/50 bg-gray-900 flex items-center justify-center shrink-0">
           <div className="absolute w-full h-[1px] bg-green-900/30"></div>
           <div className="absolute h-full w-[1px] bg-green-900/30"></div>
           <div className="absolute w-28 h-28 rounded-full border border-green-900/30"></div>
           <div className="absolute w-14 h-14 rounded-full border border-green-900/30"></div>
           
           {/* Dummy Satellites */}
           {[
             {x:-20, y:-30, c:'bg-green-500'}, {x:40, y:10, c:'bg-green-500'}, {x:-10, y:50, c:'bg-green-500'},
             {x:30, y:-40, c:'bg-red-500'}, {x:-50, y:-10, c:'bg-red-500'},
             {x:10, y:20, c:'bg-orange-500'}
           ].map((s, i) => (
             <div key={i} className={`absolute w-2 h-2 rounded-full ${s.c} shadow-[0_0_5px_currentColor]`} style={{ transform: `translate(${s.x}px, ${s.y}px)` }}></div>
           ))}
        </div>
        
        <div className="flex-1">
           <div className="text-xs text-gray-400 mb-2">Satellites in view</div>
           <div className="space-y-1">
             <div className="flex items-center justify-between bg-gray-900 p-2 rounded text-sm">
               <span className="flex items-center gap-2"><div className="w-2 h-2 bg-green-500 rounded-full"></div> GPS</span>
               <span className="text-gray-300 font-mono">12</span>
             </div>
             <div className="flex items-center justify-between bg-gray-900 p-2 rounded text-sm">
               <span className="flex items-center gap-2"><div className="w-2 h-2 bg-red-500 rounded-full"></div> GLONASS</span>
               <span className="text-gray-300 font-mono">5</span>
             </div>
             <div className="flex items-center justify-between bg-gray-900 p-2 rounded text-sm">
               <span className="flex items-center gap-2"><div className="w-2 h-2 bg-orange-500 rounded-full"></div> QZSS (みちびき)</span>
               <span className="text-gray-300 font-mono">3</span>
             </div>
           </div>
           <div className="mt-4 text-xs text-green-500 border border-green-900/50 bg-green-900/10 p-2 rounded text-center">
             3D Fix (HDOP: 0.8)
           </div>
        </div>
      </div>
    </DashboardCard>
  );


  // --- Layout Render ---
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: MapIcon },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'tools', label: 'Tools & Sensors', icon: Compass },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-gray-200 font-sans flex flex-col md:flex-row selection:bg-green-900 selection:text-white">
      
      {/* Sidebar (Desktop) / Mobile Menu */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 border-r border-gray-800 transform transition-transform duration-300 md:relative md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6">
          <div className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
            <Activity className="text-green-500" /> HamDash
          </div>
          <div className="text-xs text-gray-500 mb-8 tracking-wider">AMATEUR RADIO STATION</div>
          
          <nav className="space-y-2">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => { setCurrentTab(item.id); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentTab === item.id ? 'bg-green-600/10 text-green-400 border border-green-900/30' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'}`}
              >
                <item.icon size={18} />
                <span className="font-medium text-sm">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        {/* Top Header */}
        <header className="bg-gray-900 border-b border-gray-800 p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button className="md:hidden text-gray-400 hover:text-white" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              <Menu />
            </button>
            <div className="hidden sm:block">
              <div className="text-white font-semibold text-lg">{formatDate(time)}</div>
            </div>
          </div>
          
          <div className="flex items-center gap-4 bg-black/50 px-4 py-2 rounded-xl border border-gray-800">
            <Clock className="text-green-500" size={18} />
            <div className="font-mono text-2xl font-bold text-white tracking-widest">
              {formatTime(time)}
            </div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            
            {/* View Routing */}
            {currentTab === 'dashboard' && (
              <>
                <CurrentLocationPanel />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <PotaSotaPanel />
                  <AstroPanel />
                </div>
              </>
            )}

            {currentTab === 'search' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SearchPanel />
                <DashboardCard title="Search History" icon={Activity} className="h-full">
                  <div className="text-sm text-gray-500 flex items-center justify-center h-full">No recent searches</div>
                </DashboardCard>
              </div>
            )}

            {currentTab === 'tools' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SensorsPanel />
                <SatellitePanel />
              </div>
            )}

          </div>
        </div>
      </main>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}