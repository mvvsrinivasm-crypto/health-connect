import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Mail, Lock, User, Phone, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Spinner from '../components/Spinner';
import Logo from '../components/Logo';

export default function Register() {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    phone: '',
    role: 'patient',
  });
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirm_password) {
      showToast('Passwords do not match', 'error');
      return;
    }

    if (formData.password.length < 6) {
      showToast('Password must be at least 6 characters long', 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        full_name: formData.full_name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone || undefined,
        role: formData.role,
      };

      await register(payload);
      
      if (formData.role === 'staff' || formData.role === 'doctor') {
        showToast('Your registration has been submitted successfully and is awaiting administrator approval.', 'info');
        navigate('/login');
      } else {
        showToast('Account created successfully!', 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      const errorData = err.response?.data?.error;
      let msg = errorData?.message || 'Registration failed. Please try again.';
      if (errorData?.details?.fields && Object.keys(errorData.details.fields).length > 0) {
        const fieldMsgs = Object.entries(errorData.details.fields)
          .map(([field, msgs]) => `${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
          .join('. ');
        if (fieldMsgs) {
          msg = fieldMsgs;
        }
      }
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
          <h1 className="text-2xl font-bold text-[#16302B] tracking-tight">Create Account</h1>
          <p className="text-sm text-[#526B65]">Join the smart community healthcare platform</p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-[#D8E8E2] p-8 sm:p-10">

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-semibold text-[#16302B] mb-1.5">
                Full Name *
              </label>
              <div className="relative">
                <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
                <input
                  id="reg-name"
                  name="full_name"
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={handleChange}
                  placeholder="John Doe"
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-[#F8FCFA] transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-semibold text-[#16302B] mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-[#F8FCFA] transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-semibold text-[#16302B] mb-1.5">
                Phone Number (Optional)
              </label>
              <div className="relative">
                <Phone size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
                <input
                  id="reg-phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+919876543210"
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-[#F8FCFA] transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-password" className="block text-sm font-semibold text-[#16302B] mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
                  <input
                    id="reg-password"
                    name="password"
                    type="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-[#F8FCFA] transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-confirm-password" className="block text-sm font-semibold text-[#16302B] mb-1.5">
                  Confirm *
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
                  <input
                    id="reg-confirm-password"
                    name="confirm_password"
                    type="password"
                    required
                    value={formData.confirm_password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-[#F8FCFA] transition-all"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-role" className="block text-sm font-semibold text-[#16302B] mb-1.5">
                Register Account As
              </label>
              <div className="relative">
                <Shield size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
                <select
                  id="reg-role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-[#F8FCFA] transition-all cursor-pointer appearance-none"
                >
                  <option value="patient">Patient / Community Member</option>
                  <option value="staff">Healthcare Staff</option>
                  <option value="doctor">Doctor</option>
                </select>
              </div>
              {(formData.role === 'staff' || formData.role === 'doctor') && (
                <p className="mt-2 text-xs text-[#D97706] bg-[#FFFBEB] p-3 rounded-xl border border-[#FDE68A] leading-relaxed font-medium">
                  <span className="font-bold">Note:</span> Staff and Doctor accounts require administrator approval before you can access privileged clinical tools.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 text-base font-bold rounded-xl mt-4 shadow-sm"
            >
              {loading ? <Spinner size={20} className="text-white" /> : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-[#526B65]">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#0F8A5F] hover:text-[#08704C] transition-colors">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
