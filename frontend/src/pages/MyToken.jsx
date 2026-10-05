import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Calendar, MapPin, Clock, XCircle, ArrowRight, Users, Timer, CheckCircle, XSquare, SkipForward, PlayCircle } from 'lucide-react';
import { getMyToken, cancelBooking } from '../api/bookings';
import api from '../api/client';
import Spinner from '../components/Spinner';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/Toast';
import usePolling from '../hooks/usePolling';

const POLL_INTERVAL_MS = 5000;

const TOKEN_STATUS_CONFIG = {
  waiting:     { bg: 'from-[#102A43] via-[#102A43] to-[#243B53]',  badge: 'bg-white/20 text-white',    label: 'Waiting' },
  called:      { bg: 'from-[#D97706] to-[#B45309]',  badge: 'bg-white/20 text-white', label: '🔔 Called — Please proceed!' },
  in_progress: { bg: 'from-[#0F8A5F] to-[#08704C]',     badge: 'bg-white/20 text-white', label: '⚡ You are being served now' },
  done:        { bg: 'from-[#08704C] to-[#06573B]',   badge: 'bg-[#E8F7EE] text-[#08704C] border border-[#A9D8C7]',   label: '✅ Completed' },
  skipped:     { bg: 'from-gray-600 to-gray-800',      badge: 'bg-gray-100 text-gray-800',     label: '⏭ Skipped' },
  cancelled:   { bg: 'from-[#DC4C4C] to-[#B91C1C]',        badge: 'bg-[#FDECEC] text-[#DC4C4C]',       label: '✖ Cancelled' },
};


const getStatusIcon = (status) => {
  switch(status) {
    case 'done': return <CheckCircle size={16} />;
    case 'waiting': return <Clock size={16} />;
    case 'called': return <ArrowRight size={16} />;
    case 'in_progress': return <PlayCircle size={16} />;
    case 'cancelled': return <XSquare size={16} />;
    case 'skipped': return <SkipForward size={16} />;
    default: return null;
  }
}

export default function MyToken() {
  const [booking, setBooking] = useState(null);
  const [history, setHistory] = useState([]);
  const [queuePos, setQueuePos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const { showToast } = useToast();
  const pollingRef = useRef(null);

  useEffect(() => {
    getMyToken()
      .then(res => {
        setBooking(res.data.booking);
        setHistory(res.data.history || []);
      })
      .catch(() => showToast('Failed to load token details', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);


  const fetchQueuePos = useCallback(async (signal) => {
    if (!booking?.event?.id || !booking?.token) return;
    const activeStatuses = ['waiting', 'called', 'in_progress'];
    if (!activeStatuses.includes(booking.token.status)) return;

    try {
      const { data } = await api.get(`/queue/${booking.event.id}/my-position`, { signal });
      setQueuePos(data);

      if (data.token && data.token.status !== booking.token.status) {
        setBooking(prev => ({
          ...prev,
          token: { ...prev.token, ...data.token },
        }));
      }
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') {
        throw err; // rethrow for usePolling to handle
      }
      // Silently ignore other queue position errors
    }
  }, [booking?.event?.id, booking?.token?.status]);

  usePolling(fetchQueuePos, POLL_INTERVAL_MS);

  const handleCancel = async () => {
    if (!booking) return;
    if (!window.confirm('Cancel your digital health token? This cannot be undone.')) return;
    setCancelling(true);
    try {
      await cancelBooking(booking.id);
      showToast('Token cancelled successfully', 'info');
      clearInterval(pollingRef.current);
      setBooking(null);
      setQueuePos(null);
      
      const res = await getMyToken();
      setHistory(res.data.history || []);
    } catch {
      showToast('Failed to cancel booking', 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 page-enter">
      <PageHeader
        title="My Digital Health Token"
        subtitle="Track your active clinic queue in real-time and review your previous health camp visits."
      />

      {/* ── Main Active Token Card ── */}
      {booking && booking.token ? (
        <div className="rounded-3xl overflow-hidden shadow-lg border border-[#D8E8E2] bg-white">
          {(() => {
             const token = booking.token;
             const event = booking.event;
             const statusCfg = TOKEN_STATUS_CONFIG[token.status] || TOKEN_STATUS_CONFIG.waiting;
             const isCalled = token.status === 'called' || token.status === 'in_progress';
             const canCancel = ['waiting', 'called'].includes(token.status);
             return (
               <>
                  {/* Top Navy Banner with Perforated Ticket Divider */}
                  <div className="bg-[#102A43] text-white p-8 sm:p-12 text-center relative overflow-hidden">
                    <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center">
                      <svg width="400" height="200" viewBox="0 0 400 200" fill="none" stroke="currentColor" strokeWidth="1">
                        <path d="M0 50h400M0 100h400M0 150h400M50 0v200M100 0v200M150 0v200M200 0v200M250 0v200M300 0v200M350 0v200" />
                      </svg>
                    </div>

                    <div className="relative z-10 flex flex-col items-center">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-sm text-[#E8F6EF] text-xs font-bold uppercase tracking-widest mb-3 border border-white/15">
                        <Ticket size={14} className="text-[#34D399]" />
                        Active Digital Queue Pass
                      </span>
                      <h2 className="text-5xl sm:text-6xl font-black tracking-tight text-white select-all">
                        {token.token_number}
                      </h2>
                      <p className="mt-2 text-sm text-[#DCEFE9] font-medium">
                        Sequence #{token.sequence_number}
                      </p>
            
                      {isCalled && (
                        <div className="mt-6 bg-[#0F8A5F] rounded-2xl px-6 py-3 inline-block animate-bounce shadow-md border border-white/30">
                          <p className="font-extrabold text-white text-base">
                            {token.status === 'called' ? '🔔 Your turn — Please proceed to the counter!' : '⚡ You are being served now'}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Perforated Ticket Cutouts */}
                    <div className="absolute -bottom-3 left-0 right-0 flex justify-between px-2 overflow-hidden pointer-events-none">
                      <div className="w-6 h-6 rounded-full bg-[#F3F8F6] -ml-3"></div>
                      <div className="flex-1 flex justify-evenly items-center px-4">
                        <span className="w-2 h-0.5 bg-white/30 rounded-full"></span>
                        <span className="w-2 h-0.5 bg-white/30 rounded-full"></span>
                        <span className="w-2 h-0.5 bg-white/30 rounded-full"></span>
                        <span className="w-2 h-0.5 bg-white/30 rounded-full"></span>
                        <span className="w-2 h-0.5 bg-white/30 rounded-full"></span>
                        <span className="w-2 h-0.5 bg-white/30 rounded-full"></span>
                        <span className="w-2 h-0.5 bg-white/30 rounded-full"></span>
                      </div>
                      <div className="w-6 h-6 rounded-full bg-[#F3F8F6] -mr-3"></div>
                    </div>
                  </div>

                  {/* Ticket Body */}
                  <div className="p-6 sm:p-10 space-y-8">
                    <div>
                      <span className="text-xs font-bold text-[#0F8A5F] uppercase tracking-wider block mb-1">
                        Camp Appointment
                      </span>
                      <h3 className="text-2xl font-bold text-[#16302B]">{event.title}</h3>
                      
                      {/* Metadata Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-[#F8FCFA] p-4 sm:p-5 rounded-2xl border border-[#D8E8E2] mt-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white border border-[#D8E8E2] flex items-center justify-center text-[#0F8A5F] shrink-0 shadow-sm">
                             <Calendar size={18} />
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-[#526B65]">Date</p>
                            <p className="text-sm font-bold text-[#16302B]">{event.date}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white border border-[#D8E8E2] flex items-center justify-center text-[#0F766E] shrink-0 shadow-sm">
                             <Clock size={18} />
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-[#526B65]">Timing</p>
                            <p className="text-sm font-bold text-[#16302B]">{event.start_time} – {event.end_time}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-1">
                          <div className="w-10 h-10 rounded-xl bg-white border border-[#D8E8E2] flex items-center justify-center text-[#0F8A5F] shrink-0 shadow-sm">
                             <MapPin size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#526B65]">Venue</p>
                            <p className="text-sm font-bold text-[#16302B] truncate">{event.venue}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Live Queue Tracking Box */}
                    {queuePos && token.status === 'waiting' && (
                      <div className="border border-[#D8E8E2] bg-[#F8FCFA] rounded-2xl p-6 relative overflow-hidden space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="relative flex h-2.5 w-2.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0F8A5F] opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#0F8A5F]"></span>
                            </span>
                            <span className="text-xs font-bold text-[#0F8A5F] uppercase tracking-wider">
                              Live Queue Tracking
                            </span>
                          </div>
                          <span className="text-xs text-[#526B65]">Auto-syncs every 5s</span>
                        </div>

                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="bg-white p-4 rounded-xl border border-[#D8E8E2] shadow-sm">
                            <p className="text-3xl sm:text-4xl font-extrabold text-[#16302B]">{queuePos.position}</p>
                            <p className="text-xs font-semibold text-[#526B65] mt-1">Your Position</p>
                          </div>
                          <div className="bg-white p-4 rounded-xl border border-[#D8E8E2] shadow-sm">
                            <p className="text-3xl sm:text-4xl font-extrabold text-[#0F8A5F]">{queuePos.tokens_ahead}</p>
                            <p className="text-xs font-semibold text-[#526B65] mt-1">People Ahead</p>
                          </div>
                          <div className="bg-white p-4 rounded-xl border border-[#D8E8E2] shadow-sm">
                            <p className="text-3xl sm:text-4xl font-extrabold text-[#0F766E]">~{queuePos.eta_minutes}m</p>
                            <p className="text-xs font-semibold text-[#526B65] mt-1">Est. Wait</p>
                          </div>
                        </div>

                        {queuePos.currently_serving && (
                          <p className="text-xs text-[#526B65] text-center font-medium">
                            Currently serving at desk: <span className="font-bold text-[#16302B]">{queuePos.currently_serving}</span>
                          </p>
                        )}

                        {queuePos.position === 1 && (
                          <div className="bg-[#0F8A5F] text-white text-center rounded-xl py-3 text-sm font-bold shadow-sm">
                            🎉 You're next! Please be ready at the counter.
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#D8E8E2]">
                      <div className={`inline-flex items-center gap-2 text-sm px-4 py-2 rounded-full font-bold w-fit ${statusCfg.badge}`}>
                        {getStatusIcon(token.status)}
                        {statusCfg.label}
                      </div>
                      
                      {canCancel && (
                        <button
                          onClick={handleCancel}
                          disabled={cancelling}
                          className="flex items-center justify-center gap-2 text-sm px-5 py-2.5 rounded-xl bg-[#FEF2F2] text-[#DC4C4C] hover:bg-[#FEE2E2] border border-[#FECACA] font-bold transition-all min-h-touch"
                        >
                          {cancelling ? <Spinner size={16} /> : <XCircle size={18} />}
                          Cancel Token
                        </button>
                      )}
                    </div>
                  </div>
               </>
             );
          })()}
        </div>
      ) : (
        <EmptyState
          icon={Ticket}
          title="No Active Token"
          description="Book a community health camp to receive your digital queue token and track your position live."
          action={
            <Link to="/events" className="btn-primary gap-2 text-sm px-6 py-3 shadow-sm">
              Explore Health Camps <ArrowRight size={16} />
            </Link>
          }
        />
      )}

      {/* ── Token History ── */}
      {history.length > 0 && (
        <div className="pt-6 border-t border-[#D8E8E2]">
          <h3 className="text-2xl font-extrabold text-[#16302B] mb-5 tracking-tight">Token History</h3>
          <div className="space-y-4">
            {history.map((histBooking) => {
               if (booking && booking.id === histBooking.id) return null;

               const t = histBooking.token;
               if (!t) return null;
               
               const sCfg = TOKEN_STATUS_CONFIG[t.status] || TOKEN_STATUS_CONFIG.waiting;
               const isCompleted = t.status === 'done' || histBooking.status === 'completed';

               return (
                 <div key={histBooking.id} className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-5 sm:p-6 hover:shadow-md hover:border-[#A9D8C7] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group">
                    <div className="flex-1 space-y-1.5">
                       <div className="flex items-center gap-3">
                          <span className="font-extrabold text-lg text-[#16302B] tracking-tight">{t.token_number}</span>
                          <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center gap-1 w-fit ${sCfg.badge}`}>
                             {getStatusIcon(t.status)}
                             {t.status}
                          </span>
                       </div>
                       <p className="font-bold text-[#16302B] text-base">{histBooking.event?.title}</p>
                       <div className="flex items-center gap-4 text-xs font-medium text-[#526B65]">
                          <span className="flex items-center gap-1.5"><Calendar size={14} className="text-[#0F8A5F]" /> {histBooking.event?.date}</span>
                          <span className="flex items-center gap-1.5 truncate"><MapPin size={14} className="text-[#0F8A5F]" /> {histBooking.event?.venue}</span>
                       </div>
                    </div>
                    {isCompleted && (
                       <div className="flex-shrink-0">
                          <Link
                            to="/health-records"
                            className="btn-secondary text-xs px-4 py-2 font-bold"
                          >
                            View Record
                          </Link>
                       </div>
                    )}
                 </div>
               );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
