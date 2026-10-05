import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, Activity, HeartPulse, Ticket, Apple, FileText, Calendar, ArrowRight, 
  Sparkles, Clock, MapPin, CheckCircle2, Flame, Scale, ChevronRight, ShieldCheck, Utensils
} from 'lucide-react';
import { getPatientDashboard } from '../api/dashboard';
import Spinner from '../components/Spinner';
import { useToast } from '../components/Toast';

import SkeletonLoader from '../components/SkeletonLoader';

export default function PatientDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getPatientDashboard();
      setData(res);
    } catch (err) {
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 page-enter">
        <SkeletonLoader type="dashboard" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center page-enter">
        <h2 className="text-2xl font-bold text-red-600 dark:text-red-400 mb-2">Unable to load dashboard</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">{error || 'Please refresh or try logging in again.'}</p>
        <button onClick={fetchDashboard} className="btn-primary text-sm px-6 py-2.5 shadow-sm inline-flex items-center gap-2">
          Retry
        </button>
      </div>
    );
  }

  const { patient, active_token, latest_vitals, nutrition_summary, stats } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 page-enter">
      {/* Hero Welcome Banner — Soft Navy #102A43 to Teal #164E63 Gradient */}
      <div className="bg-gradient-to-r from-[#102A43] via-[#102A43] to-[#164E63] rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 opacity-10 pointer-events-none">
          <Activity className="w-96 h-96 text-white" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#D8F1E6] text-[#08704C] text-xs font-bold uppercase tracking-wider mb-3 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#0F8A5F]" />
              <span>Patient Wellness Portal</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Welcome back, {patient.full_name}! 👋
            </h1>
            <p className="mt-2 text-[#DCEFE9] text-sm sm:text-base max-w-xl font-normal leading-relaxed">
              Track your digital queue position, view clinical vitals records, and follow personalized nutrition recommendations.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/20">
            <div className="px-4 py-2 text-center border-r border-white/20">
              <span className="block text-2xl font-black text-white">{stats.total_bookings}</span>
              <span className="text-[10px] text-[#DCEFE9] uppercase font-bold">Bookings</span>
            </div>
            <div className="px-4 py-2 text-center">
              <span className="block text-2xl font-black text-white">{stats.total_records}</span>
              <span className="text-[10px] text-[#DCEFE9] uppercase font-bold">Vitals Logs</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Section 1: Active Queue Token & Latest Vitals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Queue Token Card — Clean White Container Matching Reference */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-[#D8E8E2] shadow-sm flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between border-b border-[#D8E8E2] pb-4">
            <div className="flex items-center space-x-3">
              <div className="p-3 rounded-2xl bg-[#E8F6EF] text-[#0F8A5F]">
                <Ticket className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#16302B]">Live Health Camp Queue Token</h2>
                <p className="text-xs text-[#526B65]">Real-time status of your active registration</p>
              </div>
            </div>

            <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]">
              {active_token?.status ? active_token.status.replace('_', ' ') : 'WAITING'}
            </span>
          </div>

          <div className="space-y-6">
            {active_token && active_token.token_number ? (
              <div className="flex flex-col md:flex-row gap-6 bg-[#102A43] p-6 sm:p-8 rounded-2xl text-white shadow-lg">
                {/* Content Side */}
                <div className="flex-1 flex flex-col justify-center space-y-5">
                  <div>
                    <span className="text-xs text-[#DCEFE9] uppercase font-bold tracking-wider">Your Digital Token</span>
                    <div className="text-4xl sm:text-5xl font-black text-[#34D399] tracking-tight mt-1">
                      {active_token.token_number}
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-[#DCEFE9] mt-2">
                      <MapPin className="w-4 h-4 text-[#34D399] flex-shrink-0" />
                      <span className="font-semibold">
                        {active_token.event_title 
                          ? `${active_token.event_title}${active_token.venue ? ` (${active_token.venue})` : ''}` 
                          : 'Community Health Camp'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4 bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/15 w-fit">
                    <div className="text-center px-2">
                      <span className="text-[10px] text-[#DCEFE9] block font-bold uppercase">Position</span>
                      <span className="text-2xl font-black text-white">
                        #{active_token.queue_position || 1}
                      </span>
                    </div>
                    <div className="h-8 w-px bg-white/20"></div>
                    <div className="text-center px-2">
                      <span className="text-[10px] text-[#DCEFE9] block font-bold uppercase">Est. Wait</span>
                      <span className="text-2xl font-black text-[#34D399] flex items-center justify-center">
                        <Clock className="w-4 h-4 mr-1" />
                        {active_token.eta_minutes !== null && active_token.eta_minutes !== undefined ? `${active_token.eta_minutes}m` : '0m'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Visual Side */}
                <div className="w-full md:w-[40%] h-48 md:h-auto rounded-xl overflow-hidden shadow-md border border-white/10">
                  <img 
                    src="/images/health_camp_queue.jpg" 
                    alt="Community Health Camp" 
                    className="w-full h-full object-cover" 
                  />
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-[#F8FCFA] rounded-2xl border border-[#D8E8E2] space-y-4">
                <div className="w-12 h-12 bg-[#E8F6EF] text-[#0F8A5F] rounded-2xl flex items-center justify-center mx-auto">
                  <Ticket className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#16302B]">No Active Health Token</h3>
                  <p className="text-xs sm:text-sm text-[#526B65] max-w-md mx-auto mt-1">
                    You don't currently have an active camp token. Book an upcoming community health camp to secure your consultation slot.
                  </p>
                </div>
                <Link
                  to="/events"
                  className="btn-primary text-xs px-5 py-2.5 inline-flex gap-1.5 shadow-sm"
                >
                  <span>Explore Health Camps</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            <div className="flex justify-end">
              <Link
                to={active_token ? "/my-token" : "/events"}
                className="btn-primary text-sm px-6 py-2.5 shadow-sm inline-flex items-center gap-2"
              >
                <span>{active_token ? "Open Live Token Ticket" : "Browse Health Camps"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Latest Vitals Card — Clean White Container Matching Reference */}
        <div className="bg-white rounded-3xl border border-[#D8E8E2] shadow-sm flex flex-col justify-between overflow-hidden">
          
          <div className="w-full h-40 bg-gray-100 relative">
            <img 
              src="/images/patient_vitals.jpg" 
              alt="Patient Vitals Monitoring" 
              className="w-full h-full object-cover" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#102A43]/90 to-transparent flex items-end p-6">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <div className="p-1.5 bg-[#E6F5F3] rounded-lg">
                  <HeartPulse className="w-4 h-4 text-[#0F766E]" />
                </div>
                Latest Vitals
              </h2>
            </div>
          </div>
          
          <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
            <div className="flex justify-end -mt-10 mb-2 relative z-10">
               <Link to="/health-records" className="text-xs font-bold text-white bg-white/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/30 hover:bg-white/30 transition shadow-sm">
                  View All
               </Link>
            </div>

            {/* Vitals rows — Real data or clean empty state */}
            {latest_vitals ? (
              <div className="space-y-4">
                <div className="bg-[#F8FCFA] p-4 rounded-2xl flex items-center justify-between border border-[#D8E8E2]">
                  <span className="text-sm font-semibold text-[#526B65]">Blood Pressure</span>
                  <span className="text-base font-black text-[#16302B]">
                    {latest_vitals.blood_pressure || 'Not recorded'}
                  </span>
                </div>

                <div className="bg-[#F8FCFA] p-4 rounded-2xl flex items-center justify-between border border-[#D8E8E2]">
                  <span className="text-sm font-semibold text-[#526B65]">Blood Sugar</span>
                  <span className="text-base font-black text-[#2563EB]">
                    {latest_vitals.blood_sugar ? `${latest_vitals.blood_sugar} mg/dL` : 'Not recorded'}
                  </span>
                </div>

                <div className="bg-[#F8FCFA] p-4 rounded-2xl flex items-center justify-between border border-[#D8E8E2]">
                  <span className="text-sm font-semibold text-[#526B65]">BMI Index</span>
                  <span className="text-base font-black text-[#0F8A5F]">
                    {latest_vitals.bmi ? latest_vitals.bmi.toFixed(1) : 'Not recorded'}
                  </span>
                </div>

                <div className="text-[10px] font-medium text-[#526B65] text-right pt-1">
                  Recorded: {latest_vitals.created_at ? new Date(latest_vitals.created_at).toLocaleDateString() : 'Recent'}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-2 bg-[#F8FCFA] rounded-2xl border border-[#D8E8E2] p-4">
                <p className="text-sm font-bold text-[#16302B]">No vitals recorded yet</p>
                <p className="text-xs text-[#526B65]">
                  Your blood pressure, sugar, and BMI vitals will appear here after your first health camp checkup.
                </p>
              </div>
            )}

            <Link
              to="/health-records"
              className="w-full py-3 rounded-xl border border-[#D8E8E2] text-sm font-bold text-[#16302B] hover:bg-[#E8F6EF] transition text-center block shadow-sm"
            >
              Open Health Checkup History
            </Link>
          </div>
        </div>
      </div>

      {/* Grid Section 2: AI Nutrition & Superfood Plan — Matching User Image 1 */}
      <div 
        className="rounded-3xl border border-white/10 shadow-xl flex flex-col md:flex-row overflow-hidden bg-gradient-to-r from-[#102A43] via-[#102A43] to-[#164E63] text-white"
      >
        {/* Content Side (65%) */}
        <div className="flex-1 p-6 sm:p-8 flex flex-col justify-between space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-5">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 mb-1">
                <Apple className="w-6 h-6 text-[#34D399]" />
                AI Nutrition & Dietary Plan
              </h2>
              <p className="text-sm text-[#DCEFE9] mt-1">
                Goal: <span className="font-bold text-[#34D399]">{nutrition_summary?.macro_targets?.goal || 'DASH Diet & Sodium Control'}</span>
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <div className="bg-[#0D382B] text-[#34D399] border border-[#16654C] px-3.5 py-1.5 rounded-xl font-bold text-xs shadow-sm">
                {nutrition_summary?.macro_targets?.daily_calories_kcal || 1950} kcal/day
              </div>
              <Link 
                to="/nutrition" 
                className="bg-white hover:bg-gray-100 text-[#16302B] font-bold text-sm px-5 py-2.5 rounded-xl transition shadow-sm flex items-center gap-1.5"
              >
                <span>View Diet Plan</span>
                <ChevronRight className="w-4 h-4 text-[#16302B]" />
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#DCEFE9]/90 uppercase tracking-wider mb-4">Top Recommended Superfoods</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(nutrition_summary?.top_recommended_foods || []).map((food) => (
                <div 
                  key={food.id} 
                  className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 hover:bg-white/20 transition-all flex items-start space-x-3 group"
                >
                  <div className="p-2 rounded-xl bg-[#0F8A5F]/20 text-[#34D399] flex-shrink-0">
                    <Apple className="w-5 h-5 text-[#34D399]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{food.name}</h4>
                    <p className="text-xs text-[#DCEFE9] mt-1 line-clamp-2">{food.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Visual Side (35%) */}
        <div className="w-full md:w-[35%] h-64 md:h-auto relative border-t md:border-t-0 md:border-l border-white/15 bg-[#102A43]">
          <img 
            src="/images/nutrition_superfoods.jpg" 
            alt="Nutrition and Healthy Superfoods" 
            className="w-full h-full object-cover" 
          />
        </div>

      </div>
    </div>
  );
}

