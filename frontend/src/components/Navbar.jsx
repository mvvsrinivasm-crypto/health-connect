import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Heart, LogIn, UserPlus, LogOut, LayoutDashboard, Calendar, Shield, Stethoscope, FileText, Apple, Ticket, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';
import api from '../api/client';
import Logo from './Logo';
import usePolling from '../hooks/usePolling';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully', 'info');
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;


  const fetchUnreadCount = useCallback(async (signal) => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/notifications/unread-count', { signal });
      setUnreadCount(res.data.unread_count || 0);
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') throw err;
    }
  }, [isAuthenticated]);

  usePolling(fetchUnreadCount, 60000);

  // Construct links in precise requested order:
  // Home -> Dashboard / Admin Panel / Staff Queue -> Health Camps -> My Token -> Health Records -> Nutrition
  const navLinks = [
    { to: '/', label: 'Home' }
  ];

  if (isAuthenticated && user?.role === 'patient') {
    navLinks.push({ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard });
  } else if (isAuthenticated && user?.role === 'staff') {
    navLinks.push({ to: '/staff/queue', label: 'Staff Queue', icon: Stethoscope });
  } else if (isAuthenticated && user?.role === 'admin') {
    navLinks.push({ to: '/admin', label: 'Admin Panel', icon: Shield });
  }

  navLinks.push({ to: '/events', label: 'Health Camps', icon: Calendar });

  if (isAuthenticated && user?.role === 'patient') {
    navLinks.push(
      { to: '/my-token', label: 'My Token', icon: Ticket },
      { to: '/health-records', label: 'Health Records', icon: FileText },
      { to: '/nutrition', label: 'Nutrition', icon: Apple }
    );
  }

  return (
    <nav className="bg-white/95 backdrop-blur-md border-b border-[#D8E8E2] sticky top-0 z-40 shadow-[0_2px_8px_-2px_rgba(16,42,67,0.04)]" role="navigation" aria-label="Main navigation">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 py-3">
          {/* Logo */}
          <Logo />

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-1.5 flex-1 justify-center px-4 overflow-x-auto whitespace-nowrap">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex flex-shrink-0 items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all min-h-touch ${
                    active 
                      ? 'bg-[#E8F6EF] text-[#08704C] shadow-sm' 
                      : 'text-[#526B65] hover:text-[#16302B] hover:bg-[#F3F8F6]'
                  }`}
                >
                  {Icon && <Icon size={16} className={active ? 'text-[#0F8A5F]' : 'text-[#7A918B]'} />}
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Auth Action Buttons & Bell Icon */}
          <div className="hidden lg:flex items-center gap-3 flex-shrink-0">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {/* Bell Icon ONLY — No 'Notifications' text */}
                <Link
                  to="/notifications"
                  title="Notifications"
                  className={`relative p-2.5 rounded-full text-[#526B65] hover:text-[#16302B] hover:bg-[#F3F8F6] transition-colors flex items-center justify-center ${
                    isActive('/notifications') ? 'bg-[#E8F6EF] text-[#08704C]' : ''
                  }`}
                  aria-label="Notifications"
                >
                  <Bell size={20} className={isActive('/notifications') ? 'text-[#0F8A5F]' : ''} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 bg-[#DC4C4C] text-white text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center border-2 border-white ring-1 ring-[#DC4C4C]/20">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold text-[#526B65] hover:text-[#DC4C4C] hover:bg-[#FDECEC] transition-colors min-h-touch"
                  title="Logout"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-secondary text-sm px-4 py-2 gap-1.5">
                  <LogIn size={16} />
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-sm px-4 py-2 gap-1.5">
                  <UserPlus size={16} />
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="lg:hidden p-2 rounded-xl text-[#526B65] hover:bg-[#F0F8F5] transition-colors min-h-touch min-w-touch flex items-center justify-center ml-auto"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#D8E8E2] bg-white">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    active ? 'bg-[#E8F6EF] text-[#08704C]' : 'text-[#526B65] hover:text-[#16302B] hover:bg-[#F0F8F5]'
                  }`}
                >
                  {Icon && <Icon size={18} className={active ? 'text-[#0F8A5F]' : 'text-[#7A918B]'} />}
                  {link.label}
                </Link>
              );
            })}

            {isAuthenticated ? (
              <div className="pt-3 mt-2 border-t border-[#D8E8E2] space-y-2">
                <Link
                  to="/notifications"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    isActive('/notifications') ? 'bg-[#E8F6EF] text-[#08704C]' : 'text-[#526B65] hover:text-[#16302B] hover:bg-[#F0F8F5]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Bell size={18} />
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="bg-[#DC4C4C] text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </Link>

                <button
                  onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                  className="flex w-full items-center gap-2 text-[#DC4C4C] hover:bg-[#FDECEC] px-4 py-3 rounded-xl text-sm font-semibold transition-colors"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            ) : (
              <div className="pt-2 mt-2 border-t border-[#D8E8E2] flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-secondary w-full justify-center text-sm"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-primary w-full justify-center text-sm"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );

}

