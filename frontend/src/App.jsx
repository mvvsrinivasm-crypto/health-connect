/**
 * App — root component with routing, providers, and protected route definitions.
 */

import { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import MyToken from './pages/MyToken';
import AdminEvents from './pages/admin/AdminEvents';
import StaffEventList from './pages/staff/StaffEventList';
import StaffQueue from './pages/staff/StaffQueue';
import StaffHealthRecord from './pages/staff/StaffHealthRecord';
import PatientRecords from './pages/PatientRecords';
import NutritionRecommendations from './pages/NutritionRecommendations';
import Notifications from './pages/Notifications';
import PatientDashboard from './pages/PatientDashboard';
import NotFound from './pages/NotFound';

function RouteProgressBar() {
  const location = useLocation();
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    setAnimating(true);
    const timer = setTimeout(() => {
      setAnimating(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [location.key]);

  if (!animating) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-transparent pointer-events-none" aria-hidden="true">
      <div className="h-full bg-gradient-to-r from-[#0F8A5F] via-[#34D399] to-[#0F766E] shadow-[0_0_10px_rgba(15,138,95,0.7)] animate-route-progress" />
    </div>
  );
}

export default function App() {
  const location = useLocation();

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch {
        // Safe fallback in test or headless environments
      }
    }
  }, [location.pathname]);

  return (
    <ToastProvider>
      <AuthProvider>
        <div className="min-h-screen bg-[#F3F8F6] flex flex-col relative">
          <RouteProgressBar />
          <Navbar />
          <main className="flex-1 flex flex-col">
            <div key={location.key} className="page-enter flex-1 flex flex-col w-full">
              <Routes location={location}>
              {/* Public routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/events" element={<Events />} />
              <Route path="/events/:id" element={<EventDetail />} />

              {/* Patient routes */}
              <Route
                path="/my-token"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <MyToken />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/health-records"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PatientRecords />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/nutrition"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <NutritionRecommendations />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute allowedRoles={['patient', 'staff', 'admin']}>
                    <Notifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PatientDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Staff routes */}
              <Route
                path="/staff/queue"
                element={
                  <ProtectedRoute allowedRoles={['staff', 'admin']}>
                    <StaffEventList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff/queue/:eventId"
                element={
                  <ProtectedRoute allowedRoles={['staff', 'admin']}>
                    <StaffQueue />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff/health-record/:tokenId"
                element={
                  <ProtectedRoute allowedRoles={['staff', 'admin']}>
                    <StaffHealthRecord />
                  </ProtectedRoute>
                }
              />


              {/* Admin routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminEvents />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/events"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminEvents />
                  </ProtectedRoute>
                }
              />

              {/* 404 Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </main>
        </div>
      </AuthProvider>
    </ToastProvider>
  );
}
