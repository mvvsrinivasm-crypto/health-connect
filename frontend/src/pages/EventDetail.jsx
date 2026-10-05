/**
 * EventDetail page — Detailed view of a health camp event with instant booking.
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, Users, ArrowLeft, CheckCircle, Ticket, AlertCircle } from 'lucide-react';
import { getEventById, bookEvent } from '../api/events';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Spinner from '../components/Spinner';

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingInProgress, setBookingInProgress] = useState(false);

  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadEvent() {
      try {
        const res = await getEventById(id);
        setEvent(res.data.event);
      } catch (err) {
        showToast('Failed to load camp details', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadEvent();
  }, [id, showToast]);

  const handleBookToken = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to book a digital health token', 'info');
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }

    if (user.role !== 'patient') {
      showToast('Only patient accounts can book health camp tokens', 'warning');
      return;
    }

    setBookingInProgress(true);
    try {
      const res = await bookEvent(id);
      const booking = res.data.booking;
      showToast(`Token generated successfully! Your token is ${booking.token.token_number}`, 'success');
      navigate('/my-token');
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Booking failed. Please try again.';
      showToast(msg, 'error');
    } finally {
      setBookingInProgress(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-800">Health Camp Not Found</h2>
        <Link to="/events" className="btn-secondary mt-4 inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Events
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 page-enter space-y-6">
      <Link to="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-[#526B65] hover:text-[#16302B] transition-colors">
        <ArrowLeft size={16} /> Back to All Health Camps
      </Link>

      <div className="bg-white rounded-3xl border border-[#D8E8E2] shadow-sm p-6 sm:p-10 space-y-6">
        {/* Badges */}
        <div className="flex items-center justify-between gap-3">
          <span className="px-3.5 py-1 text-xs font-semibold rounded-full bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]">
            {event.event_type}
          </span>
          <span className={`px-3 py-1 text-xs font-bold uppercase rounded-full ${
            event.status === 'open' 
              ? 'bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]' 
              : 'bg-[#FEF2F2] text-[#DC4C4C] border border-[#FECACA]'
          }`}>
            {event.status}
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#16302B] tracking-tight">{event.title}</h1>
          <p className="text-[#526B65] text-base leading-relaxed mt-3 font-normal">{event.description}</p>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F8FCFA] p-5 rounded-2xl border border-[#D8E8E2]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#E8F6EF] text-[#0F8A5F] flex items-center justify-center flex-shrink-0">
              <Calendar size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#526B65]">Date</p>
              <p className="text-sm font-bold text-[#16302B]">{event.date}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#E6F5F3] text-[#0F766E] flex items-center justify-center flex-shrink-0">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#526B65]">Timing</p>
              <p className="text-sm font-bold text-[#16302B]">{event.start_time} - {event.end_time}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#E8F6EF] text-[#0F8A5F] flex items-center justify-center flex-shrink-0">
              <MapPin size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#526B65]">Venue</p>
              <p className="text-sm font-bold text-[#16302B] truncate">{event.venue}</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#E8F6EF] text-[#08704C] flex items-center justify-center flex-shrink-0">
              <Users size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#526B65]">Availability</p>
              <p className="text-sm font-bold text-[#08704C]">
                {event.spots_remaining} / {event.capacity} spots remaining
              </p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        {event.status === 'open' && event.spots_remaining > 0 ? (
          <button
            onClick={handleBookToken}
            disabled={bookingInProgress}
            className="btn-primary w-full py-3.5 text-base font-bold gap-2 shadow-sm rounded-xl"
          >
            {bookingInProgress ? (
              <Spinner size={20} className="text-white" />
            ) : (
              <>
                <Ticket size={20} />
                Book Digital Health Token Now
              </>
            )}
          </button>
        ) : (
          <div className="flex items-center gap-2 p-4 bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A] rounded-xl text-sm font-semibold">
            <AlertCircle size={20} className="flex-shrink-0" />
            <span>Bookings for this camp are currently closed or capacity has been reached.</span>
          </div>
        )}
      </div>
    </div>
  );
}
