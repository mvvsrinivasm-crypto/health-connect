/**
 * StaffEventList — Staff landing page.
 *
 * Shows open/active health camp events and lets staff navigate
 * to the queue management dashboard for any event.
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Clock, Users, ArrowRight, Stethoscope } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../components/Toast';
import Spinner from '../../components/Spinner';

const TYPE_ICON = {
  'Health Camp':       '🏥',
  'Vaccination':       '💉',
  'Awareness Program': '📢',
};

import PageHeader from '../../components/PageHeader';
import EmptyState from '../../components/EmptyState';

export default function StaffEventList() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    api.get('/events')
      .then(({ data }) => setEvents(data.events || []))
      .catch(() => showToast('Failed to load events', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Spinner size={32} />
      </div>
    );
  }

  const activeEvents = events.filter(e => ['open', 'closed'].includes(e.status));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <PageHeader
        title="Staff Queue Dashboard"
        subtitle="Select an active community health camp to manage its live patient queue and consultations."
      />


      {activeEvents.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No Active Health Camps"
          description="No active community health camp sessions found for clinical queue management."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeEvents.map((event) => {
            const fillPct = event.capacity > 0
              ? Math.round((event.booked_count / event.capacity) * 100)
              : 0;
            const icon = TYPE_ICON[event.event_type] || '🏥';

            return (
              <button
                id={`event-card-${event.id}`}
                key={event.id}
                onClick={() => navigate(`/staff/queue/${event.id}`)}
                className="text-left bg-white rounded-3xl border border-[#D8E8E2] shadow-sm hover:shadow-md hover:border-[#A9D8C7] p-6 transition-all group space-y-4 focus:outline-none focus:ring-2 focus:ring-[#0F8A5F]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#E8F6EF] text-[#0F8A5F] flex items-center justify-center text-2xl flex-shrink-0">
                      {icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-[#16302B] group-hover:text-[#0F8A5F] transition-colors">
                        {event.title}
                      </h3>
                      <p className="text-xs text-[#526B65] font-semibold">{event.event_type}</p>
                    </div>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                    event.status === 'open'
                      ? 'bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]'
                      : 'bg-gray-100 text-[#526B65]'
                  }`}>
                    {event.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-[#526B65] bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2]">
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-[#0F8A5F] flex-shrink-0" />
                    <span className="font-semibold text-[#16302B] truncate">{event.venue}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-[#0F8A5F] flex-shrink-0" />
                    <span>{event.date} · {event.start_time}–{event.end_time}</span>
                  </div>
                </div>

                {/* Capacity progress bar */}
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#526B65] mb-1.5">
                    <span>{event.booked_count} patients booked</span>
                    <span>{event.capacity} total capacity</span>
                  </div>
                  <div className="h-2 bg-[#F3F8F6] rounded-full overflow-hidden border border-[#D8E8E2]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        fillPct >= 90 ? 'bg-[#DC4C4C]' :
                        fillPct >= 60 ? 'bg-[#D97706]' : 'bg-[#0F8A5F]'
                      }`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <span className="text-xs font-bold text-[#0F8A5F] group-hover:text-[#08704C] flex items-center gap-1">
                    Manage Live Queue <ArrowRight size={14} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Stat summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
        {[
          { label: 'Total Camps', value: events.length },
          { label: 'Active Open Camps', value: activeEvents.filter(e => e.status === 'open').length },
          { label: 'Total Capacity', value: events.reduce((acc, e) => acc + (e.capacity || 0), 0) },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-5 text-center">
            <p className="text-xs font-bold text-[#526B65] uppercase tracking-wider">{label}</p>
            <p className="text-2xl font-black text-[#16302B] mt-1">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
