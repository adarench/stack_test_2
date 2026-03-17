import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { Building2, ClipboardList, Calendar, Users, Wifi, WifiOff, Bell } from 'lucide-react';
import TenantPortal from './pages/TenantPortal';
import ManagerDashboard from './pages/ManagerDashboard';
import MaintenanceSchedule from './pages/MaintenanceSchedule';
import EmergencyBanner from './components/EmergencyBanner';
import { useSocket } from './hooks/useSocket';

function Layout() {
  const { connected, emergencyAlerts, dismissAlert } = useSocket();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: '/tenant', label: 'Tenant Portal', icon: Users },
    { to: '/manager', label: 'Manager Dashboard', icon: ClipboardList },
    { to: '/maintenance', label: 'Maintenance', icon: Calendar },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <EmergencyBanner alerts={emergencyAlerts} onDismiss={dismissAlert} />

      {/* Header */}
      <header className={`bg-white border-b border-gray-200 sticky top-0 z-40 ${emergencyAlerts.length > 0 ? 'mt-14' : ''}`}>
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-brand-600 p-2 rounded-lg">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900 text-lg leading-tight">BuildingCare</h1>
              <p className="text-xs text-gray-500 leading-tight">Tenant Maintenance System</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Emergency indicator */}
            {emergencyAlerts.length > 0 && (
              <div className="flex items-center gap-1 text-red-600 emergency-pulse">
                <Bell className="w-5 h-5" />
                <span className="text-sm font-bold">{emergencyAlerts.length}</span>
              </div>
            )}

            {/* Connection indicator */}
            <div className="flex items-center gap-1.5 text-xs">
              {connected
                ? <><Wifi className="w-3.5 h-3.5 text-green-500" /><span className="text-green-600 hidden sm:inline">Live</span></>
                : <><WifiOff className="w-3.5 h-3.5 text-gray-400" /><span className="text-gray-400 hidden sm:inline">Offline</span></>
              }
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="max-w-5xl mx-auto px-4 pb-0 flex gap-1 overflow-x-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
        <Routes>
          <Route path="/" element={<Navigate to="/tenant" replace />} />
          <Route path="/tenant" element={<TenantPortal />} />
          <Route path="/manager" element={<ManagerDashboard />} />
          <Route path="/maintenance" element={<MaintenanceSchedule />} />
        </Routes>
      </main>

      <footer className="border-t border-gray-200 py-4 text-center text-xs text-gray-400">
        BuildingCare Tenant Maintenance System
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}
