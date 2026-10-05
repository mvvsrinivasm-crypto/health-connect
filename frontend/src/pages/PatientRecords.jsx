import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Calendar, User, Activity, AlertCircle } from 'lucide-react';
import { getMyHealthRecords } from '../api/health_records';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import SkeletonLoader from '../components/SkeletonLoader';

const PatientRecords = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMyHealthRecords();
      setRecords(data.health_records || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load health records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const getBmiBadge = (bmi) => {
    if (!bmi) return null;
    let label = 'Normal';
    let colorClass = 'bg-emerald-50 text-emerald-700 border border-emerald-200';

    if (bmi < 18.5) {
      label = 'Underweight';
      colorClass = 'bg-amber-50 text-amber-700 border border-amber-200';
    } else if (bmi >= 25 && bmi < 30) {
      label = 'Overweight';
      colorClass = 'bg-amber-50 text-amber-700 border border-amber-200';
    } else if (bmi >= 30) {
      label = 'Obese';
      colorClass = 'bg-red-50 text-red-700 border border-red-200';
    }

    return (
      <span className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${colorClass}`}>
        BMI {bmi} ({label})
      </span>
    );
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <PageHeader title="Health Records" subtitle="View your vitals, screening results, and doctor notes from past health camps." />
        <SkeletonLoader count={3} />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <PageHeader
          title="Health Records"
          subtitle="View your vitals, screening results, and doctor notes from previous health camps."
        />
        <Link
          to="/events"
          className="btn-primary text-sm px-5 py-2.5 shadow-sm"
        >
          Book New Health Camp
        </Link>
      </div>

      {error && records.length > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </div>
          <button onClick={fetchRecords} className="btn-secondary px-3 py-1 text-xs">Retry</button>
        </div>
      )}

      {error && records.length === 0 ? (
        <div className="text-center py-12">
          <h2 className="text-xl font-bold text-red-600 mb-4">{error}</h2>
          <button onClick={fetchRecords} className="btn-primary px-6 py-2">Retry</button>
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Health Records Yet"
          description="Your health checkup vitals and doctor notes will appear here automatically after attending a HealthConnect camp consultation."
          actionText="Explore Health Camps"
          actionLink="/events"
        />
      ) : (
        <div className="space-y-6">
          {records.map((record) => (
            <div
              key={record.id}
              className="bg-white border border-[#D8E8E2] rounded-3xl p-6 sm:p-8 shadow-sm hover:shadow-md hover:border-[#A9D8C7] transition-all relative overflow-hidden space-y-6"
            >
              {/* Top Bar: Event & Date */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between pb-6 border-b border-[#D8E8E2] gap-4">
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-[#16302B]">{record.event_title || 'Health Camp Screening'}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#526B65]">
                    <span className="flex items-center gap-1.5 bg-[#F8FCFA] px-3 py-1.5 rounded-lg border border-[#D8E8E2]">
                       <Calendar size={14} className="text-[#0F8A5F]" /> 
                       {new Date(record.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                    <span className="flex items-center gap-1.5 bg-[#F8FCFA] px-3 py-1.5 rounded-lg border border-[#D8E8E2]">
                       <Activity size={14} className="text-[#0F766E]" />
                       Token #{record.token_number || record.token_id}
                    </span>
                    {record.recorded_by_name && (
                      <span className="flex items-center gap-1.5 bg-[#F8FCFA] px-3 py-1.5 rounded-lg border border-[#D8E8E2]">
                        <User size={14} className="text-[#0F8A5F]" /> 
                        Attended by {record.recorded_by_name}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0">
                  {getBmiBadge(record.bmi)}
                </div>
              </div>

              {/* Vitals Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                <div className="bg-[#E6F5F3] p-4 rounded-2xl border border-[#CCEDE8]">
                  <span className="text-[10px] text-[#0F766E] uppercase font-bold tracking-wider block mb-1">Blood Pressure</span>
                  <span className="text-lg font-black text-[#0F766E] block">{record.blood_pressure || 'Not recorded'}</span>
                  {record.blood_pressure && <span className="text-xs font-semibold text-[#526B65] block mt-0.5">mmHg</span>}
                </div>

                <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2]">
                  <span className="text-[10px] text-[#526B65] uppercase font-bold tracking-wider block mb-1">Heart Rate</span>
                  <span className="text-lg font-black text-[#16302B] block">{record.heart_rate ? `${record.heart_rate} bpm` : 'Not recorded'}</span>
                  <span className="text-xs font-semibold text-[#7A918B] block mt-0.5">Pulse Rate</span>
                </div>

                <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2]">
                  <span className="text-[10px] text-[#526B65] uppercase font-bold tracking-wider block mb-1">Temperature</span>
                  <span className="text-lg font-black text-[#16302B] block">{record.temperature ? `${record.temperature}°F` : 'Not recorded'}</span>
                  <span className="text-xs font-semibold text-[#7A918B] block mt-0.5">Body Temp</span>
                </div>

                <div className="bg-[#EEF4FF] p-4 rounded-2xl border border-blue-100">
                  <span className="text-[10px] text-[#2563EB] uppercase font-bold tracking-wider block mb-1">Blood Sugar</span>
                  <span className="text-lg font-black text-[#2563EB] block">{record.blood_sugar ? `${record.blood_sugar} mg/dL` : 'Not recorded'}</span>
                  <span className="text-xs font-semibold text-[#2563EB]/80 block mt-0.5">Fasting / Random</span>
                </div>

                <div className="bg-[#E8F6EF] p-4 rounded-2xl border border-[#A9D8C7]">
                  <span className="text-[10px] text-[#08704C] uppercase font-bold tracking-wider block mb-1">SpO2 Oxygen</span>
                  <span className="text-lg font-black text-[#0F8A5F] block">{record.spo2 ? `${record.spo2}%` : 'Not recorded'}</span>
                  <span className="text-xs font-semibold text-[#08704C] block mt-0.5">Saturation</span>
                </div>

                <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2]">
                  <span className="text-[10px] text-[#526B65] uppercase font-bold tracking-wider block mb-1">Weight & Height</span>
                  <span className="text-sm font-black text-[#16302B] block mt-1">
                    {record.weight_kg ? `${record.weight_kg}kg` : 'Not recorded'}
                  </span>
                  <span className="text-sm font-black text-[#16302B] block">
                    {record.height_cm ? `${record.height_cm}cm` : ''}
                  </span>
                </div>
              </div>

              {/* Notes */}
              {record.notes && (
                <div className="bg-[#E8F6EF] border border-[#A9D8C7] p-5 rounded-2xl text-sm text-[#16302B]">
                  <span className="font-bold text-[#08704C] flex items-center gap-2 mb-2">
                    <FileText size={16} className="text-[#0F8A5F]" /> Doctor Observations & Advice:
                  </span>
                  <p className="leading-relaxed font-normal">{record.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PatientRecords;


