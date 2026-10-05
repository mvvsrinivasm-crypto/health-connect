/**
 * Events page — Browse and filter community health camps.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, Users, ArrowRight, Search, Filter } from 'lucide-react';
import { getEvents } from '../api/events';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import SkeletonLoader from '../components/SkeletonLoader';
import { useToast } from '../components/Toast';

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const { showToast } = useToast();

  const loadEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getEvents();
      setEvents(res.data.events || []);
    } catch (err) {
      setError('Failed to load health camps');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const filteredEvents = events.filter((e) => {
    const matchesSearch =
      e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.venue.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'All' || e.event_type === selectedType;
    return matchesSearch && matchesType;
  });

  const openDrivesCount = events.filter((e) => e.status === 'open').length;
  const totalSpotsRemaining = events.reduce((sum, e) => sum + (e.spots_remaining || 0), 0);

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedType('All');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 page-enter">
      {/* Top Header & Live Status Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F6EF] text-[#08704C] text-xs font-semibold uppercase tracking-wider mb-3 border border-[#A9D8C7]">
            <span className="w-2 h-2 rounded-full bg-[#0F8A5F] animate-pulse"></span>
            Live Camp Registrations Active
          </div>
          <PageHeader
            title="Community Health Camps"
            subtitle="Discover and book digital tokens for upcoming health screening camps near you. Skip waiting lines with guaranteed slot verification."
            className="mb-0"
          />
        </div>

        {/* Live Quick Status Strip (Real Data from API) */}
        {!loading && events.length > 0 && (
          <div className="flex items-center gap-4 bg-white px-5 py-3.5 rounded-2xl border border-[#D8E8E2] shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E8F6EF] flex items-center justify-center text-[#0F8A5F]">
                <Users size={20} />
              </div>
              <div>
                <span className="block font-heading font-bold text-lg text-[#16302B] leading-tight">{openDrivesCount} Active</span>
                <span className="block text-xs font-medium text-[#526B65]">Screening Drives</span>
              </div>
            </div>
            <div className="w-px h-8 bg-[#D8E8E2]"></div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E6F5F3] flex items-center justify-center text-[#0F766E]">
                <Calendar size={20} />
              </div>
              <div>
                <span className="block font-heading font-bold text-lg text-[#16302B] leading-tight">{totalSpotsRemaining}</span>
                <span className="block text-xs font-medium text-[#526B65]">Slots Remaining</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-[#D8E8E2] shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
          <input
            type="text"
            placeholder="Search camp or venue..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] placeholder-[#526B65]/70 focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-white transition-colors"
          />
        </div>

        {/* Filter Group */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-56">
            <Filter size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-[#D8E8E2] text-sm text-[#16302B] focus:outline-none focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] bg-white appearance-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              <option value="Health Camp">Health Camp</option>
              <option value="Vaccination">Vaccination</option>
              <option value="Awareness Program">Awareness Program</option>
            </select>
          </div>

          {(searchTerm || selectedType !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#526B65] hover:text-[#16302B] hover:bg-[#F3F8F6] border border-[#D8E8E2] transition-colors"
              title="Reset search and filters"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Events List */}
      {loading ? (
        <SkeletonLoader count={6} />
      ) : error ? (
        <div className="text-center py-12">
          <h2 className="text-xl font-bold text-red-600 mb-4">{error}</h2>
          <button onClick={loadEvents} className="btn-primary px-6 py-2">Retry</button>
        </div>
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No Health Camps Found"
          description="Try adjusting your search filters or check back later for newly scheduled community camps."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => (
            <div 
              key={event.id} 
              className="bg-white rounded-2xl border border-[#D8E8E2] p-6 shadow-card hover:shadow-card-hover hover:border-[#A9D8C7] transition-all flex flex-col justify-between"
            >
              <div>
                {/* Event Type & Status Badges */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="px-3 py-1 text-xs font-bold rounded-full bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]">
                    {event.event_type}
                  </span>
                  <span className={`px-2.5 py-0.5 text-xs font-bold uppercase rounded-full ${
                    event.status === 'open' ? 'bg-[#E8F7EE] text-[#08704C] border border-[#A9D8C7]' :
                    event.status === 'closed' ? 'bg-[#FFF4E5] text-[#D97706] border border-amber-200' : 'bg-gray-100 text-[#526B65]'
                  }`}>
                    {event.status}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-[#16302B] mb-2 line-clamp-1">{event.title}</h2>
                <p className="text-sm text-[#526B65] line-clamp-2 mb-5 leading-relaxed font-normal">{event.description}</p>

                {/* Details */}
                <div className="space-y-2.5 text-xs text-[#526B65] mb-6 bg-[#F8FCFA] p-4 rounded-xl border border-[#D8E8E2]">
                  <div className="flex items-center gap-2">
                    <Calendar size={15} className="text-[#0F8A5F] flex-shrink-0" />
                    <span className="font-semibold text-[#16302B]">{event.date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={15} className="text-[#0F8A5F] flex-shrink-0" />
                    <span>{event.start_time} - {event.end_time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin size={15} className="text-[#0F8A5F] flex-shrink-0" />
                    <span className="truncate">{event.venue}</span>
                  </div>
                  <div className="flex items-center gap-2 pt-1 border-t border-[#D8E8E2]">
                    <Users size={15} className="text-[#0F8A5F] flex-shrink-0" />
                    <span className="font-bold text-[#08704C]">
                      {event.spots_remaining} of {event.capacity} spots available
                    </span>
                  </div>
                </div>
              </div>

              {/* Action */}
              <Link
                to={`/events/${event.id}`}
                className="btn-primary w-full justify-center gap-2 text-sm py-3"
              >
                View & Book Token
                <ArrowRight size={16} />
              </Link>
            </div>
          ))}

        </div>
      )}
    </div>
  );
}

