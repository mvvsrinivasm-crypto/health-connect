/**
 * StaffQueue — Real-time queue management dashboard for healthcare staff.
 *
 * Features:
 *  - Live polling every 5 seconds
 *  - Call Next Token button
 *  - Mark Done / Skip buttons on active token
 *  - Token list with status badges
 *  - Live stats (waiting / done / skipped)
 *  - Re-queue skipped tokens
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, CheckCircle2, AlertCircle, PlayCircle, SkipForward, RefreshCw, Stethoscope } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../components/Toast';
import usePolling from '../../hooks/usePolling';
import Spinner from '../../components/Spinner';

const POLL_INTERVAL_MS = 5000;

// ─── Status badge colours ───────────────────────────────────────────────────
const STATUS_STYLES = {
  waiting:     'bg-amber-50 text-amber-800 border-amber-200',
  called:      'bg-purple-50 text-purple-800 border-purple-200 animate-pulse',
  in_progress: 'bg-blue-50 text-blue-800 border-blue-200 animate-pulse',
  done:        'bg-emerald-50 text-emerald-800 border-emerald-200',
  skipped:     'bg-gray-100 text-gray-600 border-gray-200',
  cancelled:   'bg-red-50 text-red-700 border-red-200',
};

const STATUS_LABEL = {
  waiting:     'Waiting',
  called:      '🔔 Called',
  in_progress: '⚡ In Progress',
  done:        '✅ Done',
  skipped:     '⏭ Skipped',
  cancelled:   '✖ Cancelled',
};

export default function StaffQueue() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const pollingRef = useRef(null);


  // ── Fetch queue snapshot ──────────────────────────────────────────────────
  const fetchQueue = useCallback(async (signal, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await api.get(`/queue/${eventId}`, { signal });
      setQueueData(data);
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') throw err;
      if (!silent) showToast('Failed to load queue data', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [eventId, showToast]);

  const { forceFetch } = usePolling(
    useCallback((signal) => fetchQueue(signal, true), [fetchQueue]),
    POLL_INTERVAL_MS
  );

  // Initial load
  useEffect(() => {
    fetchQueue(undefined, false);
  }, [fetchQueue]);

  // ── Staff actions ─────────────────────────────────────────────────────────
  const callNext = async () => {
    setActionLoading(true);
    try {
      const { data } = await api.post(`/queue/${eventId}/next`);
      setQueueData(data);
      const called = data.queue?.currently_serving;
      showToast(
        `Now calling: ${called?.token_number || 'next token'}`,
        'success'
      );
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Failed to call next token';
      showToast(msg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const markDone = async (tokenId) => {
    setActionLoading(true);
    try {
      const { data } = await api.post(`/queue/${eventId}/done/${tokenId}`);
      setQueueData(data);
      showToast('Token marked as done ✅', 'success');
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Failed to mark done', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const skipToken = async (tokenId, tokenNumber) => {
    if (!window.confirm(`Skip token ${tokenNumber}?`)) return;
    setActionLoading(true);
    try {
      const { data } = await api.post(`/queue/${eventId}/skip/${tokenId}`);
      setQueueData(data);
      showToast(`Token ${tokenNumber} skipped`, 'info');
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Failed to skip token', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const requeueToken = async (tokenId, tokenNumber) => {
    setActionLoading(true);
    try {
      const { data } = await api.post(`/queue/${eventId}/requeue/${tokenId}`);
      setQueueData(data);
      showToast(`Token ${tokenNumber} re-queued ↩`, 'success');
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Failed to re-queue', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const resetQueue = async () => {
    if (!window.confirm('⚠ Reset ALL tokens to waiting? This cannot be undone.')) return;
    setActionLoading(true);
    try {
      const { data } = await api.post(`/queue/${eventId}/reset`);
      showToast(data.message, 'success');
      fetchQueue();
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Reset failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Spinner size={32} />
      </div>
    );
  }

  if (!queueData) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-gray-500 font-semibold">Queue data unavailable.</p>
      </div>
    );
  }

  const { event, queue } = queueData;
  const { counts, currently_serving, next_waiting, tokens, eta_minutes } = queue;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 page-enter">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D8E8E2]">
        <div>
          <button
            onClick={() => navigate('/staff/queue')}
            className="text-xs font-bold text-[#526B65] hover:text-[#16302B] mb-1.5 flex items-center gap-1 transition-colors"
          >
            <ArrowLeft size={14} /> Back to Health Camps
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#16302B] tracking-tight">{event.title}</h1>
          <p className="text-[#526B65] text-sm mt-0.5">{event.venue} · {event.date}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#526B65] bg-[#F8FCFA] border border-[#D8E8E2] rounded-full px-3 py-1 font-semibold">
            Auto-refresh 5s
          </span>
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
              event.status === 'open'
                ? 'bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]'
                : 'bg-[#FEF2F2] text-[#DC4C4C] border border-[#FECACA]'
            }`}
          >
            {event.status}
          </span>
        </div>
      </div>

      {/* ── Live Stats Bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total',   value: counts.total,       bg: 'bg-white border border-[#D8E8E2] text-[#16302B]' },
          { label: 'Waiting', value: counts.waiting,     bg: 'bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706]' },
          { label: 'Done',    value: counts.done,        bg: 'bg-[#E8F6EF] border border-[#A9D8C7] text-[#08704C]' },
          { label: 'Skipped', value: counts.skipped,     bg: 'bg-gray-100 border border-gray-200 text-[#526B65]' },
          { label: 'Est Wait', value: `${eta_minutes}m`, bg: 'bg-[#E6F5F3] border border-[#CCEDE8] text-[#0F766E]' },
        ].map(({ label, value, bg }) => (
          <div
            key={label}
            className={`${bg} rounded-2xl p-4 text-center shadow-sm`}
          >
            <p className="text-3xl font-black">{value}</p>
            <p className="text-[10px] uppercase font-bold tracking-wider opacity-80 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* ── Currently Serving Card ── */}
      <div className="bg-gradient-to-r from-[#102A43] via-[#102A43] to-[#164E63] text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#DCEFE9]/80">
            Currently Serving
          </p>

          {currently_serving ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-2xl bg-[#0F8A5F] text-white flex items-center justify-center shadow-lg flex-shrink-0">
                  <span className="text-3xl font-black">{currently_serving.sequence_number}</span>
                </div>
                <div>
                  <p className="text-4xl font-black tracking-tight text-[#34D399]">{currently_serving.token_number}</p>
                  <p className="text-[#DCEFE9] font-medium text-base mt-1">
                    {currently_serving.patient_name}
                  </p>
                  <span className={`inline-block text-xs mt-2 px-3 py-1 rounded-full border font-bold ${STATUS_STYLES[currently_serving.status]}`}>
                    {STATUS_LABEL[currently_serving.status]}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                <button
                  id="btn-mark-done"
                  onClick={() => markDone(currently_serving.id)}
                  disabled={actionLoading}
                  className="flex-1 sm:flex-none bg-[#0F8A5F] hover:bg-[#08704C] text-white font-bold text-sm px-6 py-3 rounded-xl transition shadow-md flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={18} /> Mark Done
                </button>
                <button
                  id="btn-skip-current"
                  onClick={() => skipToken(currently_serving.id, currently_serving.token_number)}
                  disabled={actionLoading}
                  className="flex-1 sm:flex-none bg-[#D97706] hover:bg-[#b45d03] text-white font-bold text-sm px-6 py-3 rounded-xl transition shadow-md flex items-center justify-center gap-2"
                >
                  <SkipForward size={18} /> Skip
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4 text-[#DCEFE9] py-4">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center text-white">
                <Stethoscope size={32} />
              </div>
              <div>
                <p className="font-bold text-lg text-white">No patient currently being served</p>
                <p className="text-sm text-[#DCEFE9]/80">Click "Call Next Token" below to begin serving.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Call Next + Next Up ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          id="btn-call-next"
          onClick={callNext}
          disabled={actionLoading || counts.waiting === 0}
          className="w-full py-4 btn-primary text-lg font-black shadow-lg gap-2"
        >
          {actionLoading ? <Spinner size={24} className="text-white" /> : `📢 Call Next Token`}
        </button>

        {next_waiting ? (
          <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#E8F6EF] text-[#08704C] font-black text-lg flex items-center justify-center flex-shrink-0 border border-[#A9D8C7]">
              #{next_waiting.sequence_number}
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#526B65] uppercase tracking-widest">Next Up in Queue</p>
              <p className="font-bold text-[#16302B] text-base">{next_waiting.token_number}</p>
              <p className="text-xs text-[#526B65] font-medium">{next_waiting.patient_name}</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-4 flex items-center justify-center text-[#526B65] text-sm font-semibold">
            No more waiting tokens in queue
          </div>
        )}
      </div>

      {/* ── Full Token List ── */}
      <div className="bg-white rounded-3xl border border-[#D8E8E2] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D8E8E2] flex items-center justify-between">
          <h2 className="font-bold text-[#16302B]">Queue List</h2>
          <span className="text-xs text-[#526B65] font-semibold">{counts.total} total tokens</span>
        </div>

        {tokens.length === 0 ? (
          <div className="p-12 text-center text-[#526B65] text-sm">
            No tokens issued for this health camp yet.
          </div>
        ) : (
          <div className="divide-y divide-[#D8E8E2]/60">
            {tokens.map((token) => (
              <div
                key={token.id}
                className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FCFA] transition-colors ${
                  token.status === 'called' || token.status === 'in_progress'
                    ? 'bg-[#FFFBEB]/40'
                    : token.status === 'done'
                    ? 'bg-[#E8F6EF]/30'
                    : ''
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className="w-9 h-9 rounded-xl bg-[#F8FCFA] border border-[#D8E8E2] text-[#16302B] flex items-center justify-center text-sm font-black flex-shrink-0">
                    {token.sequence_number}
                  </span>
                  <div>
                    <p className="font-bold text-[#16302B]">{token.token_number}</p>
                    <p className="text-xs text-[#526B65] font-medium">{token.patient_name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full border font-bold ${STATUS_STYLES[token.status]}`}
                  >
                    {STATUS_LABEL[token.status]}
                  </span>

                  {/* Action buttons per row */}
                  {token.status === 'waiting' && (
                    <button
                      id={`btn-skip-${token.id}`}
                      onClick={() => skipToken(token.id, token.token_number)}
                      disabled={actionLoading}
                      className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition"
                    >
                      Skip
                    </button>
                  )}

                  {token.status === 'skipped' && (
                    <button
                      id={`btn-requeue-${token.id}`}
                      onClick={() => requeueToken(token.id, token.token_number)}
                      disabled={actionLoading}
                      className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#E6F5F3] text-[#0F766E] hover:bg-[#CCEDE8] border border-[#A9D8C7] transition"
                    >
                      ↩ Re-queue
                    </button>
                  )}

                  {token.status === 'done' && (
                    <button
                      id={`btn-vitals-${token.id}`}
                      onClick={() => navigate(`/staff/health-record/${token.id}`)}
                      className="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-[#E8F6EF] text-[#08704C] hover:bg-[#D8F1E6] border border-[#A9D8C7] transition flex items-center gap-1"
                    >
                      <Stethoscope size={14} /> Record Vitals
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Danger Zone (Admin / Staff: Reset Queue) ── */}
      <div className="border border-[#FECACA] rounded-3xl p-6 bg-[#FEF2F2]/50 space-y-3">
        <h3 className="text-sm font-bold text-[#DC4C4C] flex items-center gap-2">
          <AlertCircle size={16} /> Danger Zone
        </h3>
        <p className="text-xs text-[#DC4C4C] leading-relaxed">
          Reset the entire queue. All in-progress, called, and done tokens will revert to waiting. Use only in emergency situations.
        </p>
        <button
          id="btn-reset-queue"
          onClick={resetQueue}
          disabled={actionLoading}
          className="btn-danger text-xs px-5 py-2 rounded-xl"
        >
          Reset Queue
        </button>
      </div>
    </div>
  );
}
