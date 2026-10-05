import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart, CalendarCheck, Users, Utensils, Pill,
  Activity, ArrowRight, CheckCircle, Shield, ArrowUpRight
} from 'lucide-react';
import { t } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { getHealthStatus } from '../api/health';
import Spinner from '../components/Spinner';

const FEATURES = [
  {
    icon: CalendarCheck,
    titleKey: 'home.features.camps.title',
    descKey: 'home.features.camps.description',
    color: 'bg-[#E8F6EF] text-[#0F8A5F]',
  },
  {
    icon: Users,
    titleKey: 'home.features.queue.title',
    descKey: 'home.features.queue.description',
    color: 'bg-[#E6F5F3] text-[#0F766E]',
  },
  {
    icon: Utensils,
    titleKey: 'home.features.nutrition.title',
    descKey: 'home.features.nutrition.description',
    color: 'bg-[#E8F6EF] text-[#0F8A5F]',
  },
  {
    icon: Pill,
    titleKey: 'home.features.medicines.title',
    descKey: 'home.features.medicines.description',
    color: 'bg-[#EEF4FF] text-[#2563EB]',
  },
];

export default function Home() {
  const [healthStatus, setHealthStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function fetchHealth() {
      try {
        const response = await getHealthStatus();
        if (!cancelled) {
          setHealthStatus(response.data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(t('errors.network'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchHealth();
    return () => { cancelled = true; };
  }, []);

  const handleGetStarted = (e) => {
    e.preventDefault();
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F8F6]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white py-20 sm:py-32 lg:py-40 border-b border-[#D8E8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-16">
            <div className="flex-1 text-center lg:text-left z-10">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E8F6EF] text-[#08704C] text-sm font-semibold tracking-wide uppercase mb-8 border border-[#A9D8C7] shadow-sm">
                <Heart size={16} className="text-[#0F8A5F]" />
                <span>Smart Community Healthcare</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#16302B] tracking-tight leading-[1.15]">
                {t('home.hero.title')}
              </h1>
              <p className="mt-6 text-lg sm:text-xl text-[#526B65] leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
                Book health camps, track your queue, monitor your health records, receive personalized nutrition guidance, and manage medicine reminders — all in one place.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <button
                  onClick={handleGetStarted}
                  className="btn-primary text-base px-8 py-3.5 gap-2 w-full sm:w-auto shadow-md hover:shadow-lg transition-all"
                >
                  {t('home.hero.cta')}
                  <ArrowRight size={18} />
                </button>
                <Link
                  to="/events"
                  className="btn-secondary text-base px-8 py-3.5 gap-2 w-full sm:w-auto border border-[#A9D8C7]"
                >
                  Explore Health Camps
                </Link>
              </div>
            </div>
            
            <div className="flex-1 w-full relative z-10 hidden md:block">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-[#D8E8E2] bg-white">
                 <img src="/images/hero_healthcare.jpg" alt="Connected Community Healthcare" className="w-full h-auto object-cover" />
                 <div className="absolute inset-0 ring-1 ring-inset ring-black/10 rounded-3xl"></div>
              </div>
              
              {/* Decorative background elements for image */}
              <div className="absolute -top-10 -right-10 w-72 h-72 bg-[#E8F6EF] rounded-full mix-blend-multiply filter blur-3xl opacity-70 z-[-1]" />
              <div className="absolute -bottom-10 -left-10 w-72 h-72 bg-[#E6F5F3] rounded-full mix-blend-multiply filter blur-3xl opacity-70 z-[-1]" />
            </div>
          </div>
        </div>
      </section>

      {/* Quick Features Section */}
      <section className="py-24 sm:py-32 bg-[#F3F8F6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-[#16302B] tracking-tight">
              Everything You Need for Better Health
            </h2>
            <p className="mt-4 text-lg text-[#526B65] max-w-2xl mx-auto">
              A comprehensive digital platform that connects patients with vital community health services.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.titleKey}
                  className="bg-white rounded-3xl p-8 shadow-sm hover:shadow-lg transition-all border border-[#D8E8E2] hover:border-[#A9D8C7] duration-300 group"
                >
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-sm ${feature.color} group-hover:scale-105 transition-transform duration-300`}>
                    <Icon size={28} />
                  </div>
                  <h3 className="text-xl font-bold text-[#16302B] font-heading mb-3">
                    {t(feature.titleKey)}
                  </h3>
                  <p className="text-[#526B65] text-sm leading-relaxed">
                    {t(feature.descKey)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Health Camps Section */}
      <section className="py-24 sm:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-20">
            <div className="flex-1 w-full order-2 lg:order-1">
              <div className="rounded-3xl overflow-hidden shadow-xl border border-[#D8E8E2] bg-white">
                <img src="/images/health_camp_queue.jpg" alt="Community Health Camps" className="w-full h-auto object-cover" />
              </div>
            </div>
            <div className="flex-1 order-1 lg:order-2 space-y-6">
              <div className="w-12 h-12 bg-[#E8F6EF] rounded-2xl flex items-center justify-center text-[#0F8A5F] mb-6 shadow-sm border border-[#A9D8C7]">
                 <CalendarCheck size={24} />
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#16302B] font-heading tracking-tight">Access Community Healthcare Easily</h2>
              <p className="text-lg text-[#526B65] leading-relaxed">
                Discover upcoming health camps, vaccination programs, and awareness events happening in your community.
              </p>
              <ul className="space-y-3 mt-4 text-[#526B65]">
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> View camp schedules and locations</li>
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Book appointments instantly</li>
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Receive digital entry tokens</li>
              </ul>
              <div className="pt-4">
                 <Link to="/events" className="inline-flex items-center gap-2 text-[#0F8A5F] font-bold hover:text-[#08704C] transition group">
                   Explore Health Camps
                   <ArrowUpRight size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                 </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Queue Section */}
      <section className="py-24 sm:py-32 bg-[#F3F8F6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-20">
            <div className="flex-1 space-y-6">
              <div className="w-12 h-12 bg-[#EFF6FF] rounded-2xl flex items-center justify-center text-[#2563EB] mb-6 shadow-sm border border-[#BFDBFE]">
                 <Users size={24} />
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#16302B] font-heading tracking-tight">Skip the Waiting Room Guesswork</h2>
              <p className="text-lg text-[#526B65] leading-relaxed">
                Get a digital token and track your queue position in real time. Know exactly when it's your turn without crowding the waiting area.
              </p>
              <ul className="space-y-3 mt-4 text-[#526B65]">
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Live digital token status</li>
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Estimated wait times</li>
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Real-time status indicators</li>
              </ul>
            </div>
            <div className="flex-1 w-full">
              <div className="rounded-3xl overflow-hidden shadow-xl border border-[#D8E8E2] bg-white">
                <img src="/images/live_queue.jpg" alt="Digital Queue Management" className="w-full h-auto object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Personalized Nutrition Section */}
      <section className="py-24 sm:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-20">
            <div className="flex-1 w-full order-2 lg:order-1">
              <div className="rounded-3xl overflow-hidden shadow-xl border border-[#D8E8E2] bg-white">
                <img src="/images/nutrition_superfoods.jpg" alt="Personalized Nutrition" className="w-full h-auto object-cover" />
              </div>
            </div>
            <div className="flex-1 order-1 lg:order-2 space-y-6">
              <div className="w-12 h-12 bg-[#FEF3C7] rounded-2xl flex items-center justify-center text-[#D97706] mb-6 shadow-sm border border-[#FDE68A]">
                 <Utensils size={24} />
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#16302B] font-heading tracking-tight">Nutrition That Adapts to You</h2>
              <p className="text-lg text-[#526B65] leading-relaxed">
                Generate personalized, wellness-oriented nutrition recommendations based on your health information, dietary preferences, activity level, and specific goals.
              </p>
              <ul className="space-y-3 mt-4 text-[#526B65]">
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> AI-powered meal plans</li>
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Superfood recommendations</li>
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Calorie & macro tracking</li>
              </ul>
              <div className="pt-4">
                 <button onClick={handleGetStarted} className="inline-flex items-center gap-2 text-[#0F8A5F] font-bold hover:text-[#08704C] transition group">
                   Explore Nutrition
                   <ArrowUpRight size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                 </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Medicine Reminders Section */}
      <section className="py-24 sm:py-32 bg-[#F3F8F6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-20">
            <div className="flex-1 space-y-6">
              <div className="w-12 h-12 bg-[#F3E8FF] rounded-2xl flex items-center justify-center text-[#7E22CE] mb-6 shadow-sm border border-[#E9D5FF]">
                 <Pill size={24} />
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#16302B] font-heading tracking-tight">Stay on Track With Medicine Reminders</h2>
              <p className="text-lg text-[#526B65] leading-relaxed">
                Set medicine schedules and receive gentle reminders so your daily medication routines are easier to manage and you never miss a dose.
              </p>
              <ul className="space-y-3 mt-4 text-[#526B65]">
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Easy schedule setup</li>
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Dashboard notifications</li>
                <li className="flex items-center gap-3"><CheckCircle className="text-[#0F8A5F]" size={20} /> Tracking history</li>
              </ul>
            </div>
            <div className="flex-1 w-full">
              <div className="rounded-3xl overflow-hidden shadow-xl border border-[#D8E8E2] bg-white">
                <img src="/images/medicine_reminders.jpg" alt="Medicine Reminders" className="w-full h-auto object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="py-24 sm:py-32 bg-[#102A43] text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-white font-heading tracking-tight">How HealthConnect Works</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
             <div className="text-center space-y-4 relative">
                <div className="w-16 h-16 bg-white/10 border border-white/20 rounded-full flex items-center justify-center mx-auto text-xl font-black text-[#34D399]">01</div>
                <h3 className="font-bold text-lg text-white font-heading">Register</h3>
                <p className="text-[#DCEFE9] text-sm">Create your free account.</p>
                <div className="hidden md:block absolute top-8 left-[60%] w-[80%] h-px border-t border-dashed border-white/20"></div>
             </div>
             <div className="text-center space-y-4 relative">
                <div className="w-16 h-16 bg-white/10 border border-white/20 rounded-full flex items-center justify-center mx-auto text-xl font-black text-[#34D399]">02</div>
                <h3 className="font-bold text-lg text-white font-heading">Book Service</h3>
                <p className="text-[#DCEFE9] text-sm">Join a health camp.</p>
                <div className="hidden md:block absolute top-8 left-[60%] w-[80%] h-px border-t border-dashed border-white/20"></div>
             </div>
             <div className="text-center space-y-4 relative">
                <div className="w-16 h-16 bg-white/10 border border-white/20 rounded-full flex items-center justify-center mx-auto text-xl font-black text-[#34D399]">03</div>
                <h3 className="font-bold text-lg text-white font-heading">Track Visit</h3>
                <p className="text-[#DCEFE9] text-sm">Monitor your live queue token.</p>
                <div className="hidden md:block absolute top-8 left-[60%] w-[80%] h-px border-t border-dashed border-white/20"></div>
             </div>
             <div className="text-center space-y-4 relative">
                <div className="w-16 h-16 bg-white/10 border border-white/20 rounded-full flex items-center justify-center mx-auto text-xl font-black text-[#34D399]">04</div>
                <h3 className="font-bold text-lg text-white font-heading">Wellness Journey</h3>
                <p className="text-[#DCEFE9] text-sm">Access vitals & nutrition plans.</p>
             </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 sm:py-32 bg-[#E8F6EF] relative overflow-hidden text-center border-t border-[#A9D8C7]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#16302B] font-heading tracking-tight">
            Take the Next Step Toward Better Health
          </h2>
          <p className="mt-6 text-xl text-[#526B65] leading-relaxed">
            Connect with community health services and manage your wellness journey from one place.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
             <button
                onClick={handleGetStarted}
                className="btn-primary text-lg px-10 py-4 gap-2 w-full sm:w-auto shadow-md hover:shadow-lg transition-all"
              >
                Get Started
                <ArrowRight size={20} />
             </button>
             <Link
                to="/events"
                className="btn-secondary text-lg px-10 py-4 w-full sm:w-auto bg-white border-[#A9D8C7]"
              >
                Explore Health Camps
             </Link>
          </div>
        </div>
      </section>

      {/* System Status Footer */}
      <section className="py-6 bg-white border-t border-[#D8E8E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-4 text-xs font-semibold">
            <span className="text-[#526B65] uppercase tracking-wider">{t('health.status')}:</span>
            {loading ? (
              <div className="flex items-center gap-2 text-[#526B65]">
                <Spinner size={14} />
                <span>{t('common.loading')}</span>
              </div>
            ) : error ? (
              <div className="flex items-center gap-2 text-[#DC4C4C]">
                <div className="w-2 h-2 rounded-full bg-[#DC4C4C]" />
                <span>{t('health.apiDisconnected')}</span>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${healthStatus?.status === 'healthy' ? 'bg-[#0F8A5F]' : 'bg-[#D97706]'}`} />
                  <span className={healthStatus?.status === 'healthy' ? 'text-[#08704C]' : 'text-[#D97706]'}>
                    {healthStatus?.status === 'healthy' ? t('health.healthy') : t('health.degraded')}
                  </span>
                </div>
                <span className="text-[#D8E8E2]">|</span>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${healthStatus?.database === 'connected' ? 'bg-[#0F8A5F]' : 'bg-[#DC4C4C]'}`} />
                  <span className={healthStatus?.database === 'connected' ? 'text-[#08704C]' : 'text-[#DC4C4C]'}>
                    {healthStatus?.database === 'connected' ? t('health.dbConnected') : t('health.dbDisconnected')}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
