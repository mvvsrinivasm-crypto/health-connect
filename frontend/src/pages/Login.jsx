import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Spinner from '../components/Spinner';
import Logo from '../components/Logo';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Please enter both email and password', 'error');
      return;
    }

    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      showToast(`Welcome back, ${loggedUser.full_name}!`, 'success');
      
      if (from === '/') {
        if (loggedUser.role === 'admin') navigate('/admin');
        else if (loggedUser.role === 'staff' || loggedUser.role === 'doctor') navigate('/staff/queue');
        else navigate('/dashboard');
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Login failed. Please check your credentials.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-16 bg-pagebg">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center space-y-3">
          <Logo size="lg" className="justify-center mx-auto" />
          <h1 className="text-2xl font-bold text-[#16302B] tracking-tight">Welcome Back</h1>
          <p className="text-sm text-[#526B65]">Sign in to your HealthConnect account</p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-[#D8E8E2] p-8 sm:p-10">

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#16302B] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-[#F8FCFA] transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-[#16302B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-[#F8FCFA] transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 text-base font-bold rounded-xl mt-4 shadow-sm"
            >
              {loading ? <Spinner size={20} className="text-white" /> : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-[#526B65]">
          Don't have an account?{' '}
          <Link to="/register" className="font-bold text-[#0F8A5F] hover:text-[#08704C] transition-colors">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
