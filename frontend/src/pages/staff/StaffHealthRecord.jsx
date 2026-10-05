import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, FileText, HeartPulse, Scale, Activity, ShieldCheck } from 'lucide-react';
import { getHealthRecordByToken, createHealthRecord } from '../../api/health_records';
import { useToast } from '../../components/Toast';
import Spinner from '../../components/Spinner';

const StaffHealthRecord = () => {
  const { tokenId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [existingRecord, setExistingRecord] = useState(null);

  const [formData, setFormData] = useState({
    token_id: parseInt(tokenId, 10),
    blood_pressure_systolic: '',
    blood_pressure_diastolic: '',
    heart_rate: '',
    temperature: '',
    weight_kg: '',
    height_cm: '',
    blood_sugar: '',
    spo2: '',
    notes: ''
  });

  // Calculate live BMI
  const weight = parseFloat(formData.weight_kg);
  const height = parseFloat(formData.height_cm);
  let liveBmi = null;
  let bmiCategory = null;

  if (weight > 0 && height > 0) {
    const heightM = height / 100;
    liveBmi = (weight / (heightM * heightM)).toFixed(1);
    if (liveBmi < 18.5) bmiCategory = { label: 'Underweight', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    else if (liveBmi < 25) bmiCategory = { label: 'Normal weight', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    else if (liveBmi < 30) bmiCategory = { label: 'Overweight', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    else bmiCategory = { label: 'Obese', color: 'text-rose-700 bg-rose-50 border-rose-200' };
  }

  useEffect(() => {
    // Check if record already exists for this token
    const fetchExisting = async () => {
      setLoading(true);
      try {
        const res = await getHealthRecordByToken(tokenId);
        if (res.health_record) {
          setExistingRecord(res.health_record);
        }
      } catch (err) {
        // If 404, no record yet (expected for new entry)
      } finally {
        setLoading(false);
      }
    };
    fetchExisting();
  }, [tokenId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      token_id: parseInt(tokenId, 10),
      blood_pressure_systolic: formData.blood_pressure_systolic ? parseInt(formData.blood_pressure_systolic, 10) : null,
      blood_pressure_diastolic: formData.blood_pressure_diastolic ? parseInt(formData.blood_pressure_diastolic, 10) : null,
      heart_rate: formData.heart_rate ? parseInt(formData.heart_rate, 10) : null,
      temperature: formData.temperature ? parseFloat(formData.temperature) : null,
      weight_kg: formData.weight_kg ? parseFloat(formData.weight_kg) : null,
      height_cm: formData.height_cm ? parseFloat(formData.height_cm) : null,
      blood_sugar: formData.blood_sugar ? parseFloat(formData.blood_sugar) : null,
      spo2: formData.spo2 ? parseFloat(formData.spo2) : null,
      notes: formData.notes || null,
    };

    try {
      await createHealthRecord(payload);
      showToast('Health checkup record saved successfully!', 'success');
      navigate(-1);
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Failed to save health record';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D8E8E2]">
        <div>
          <span className="text-[#0F8A5F] font-bold text-xs uppercase tracking-wider">Clinical Care</span>
          <h1 className="text-3xl font-extrabold text-[#16302B] mt-1 tracking-tight">Health Checkup Vitals Entry</h1>
          <p className="text-[#526B65] text-sm mt-0.5">Record vitals and observations for Token #{tokenId}</p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="btn-secondary text-sm gap-2"
        >
          <ArrowLeft size={16} /> Back to Queue
        </button>
      </div>

      {existingRecord ? (
        /* If record already exists, show read-only view */
        <div className="bg-white border border-[#D8E8E2] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center space-x-3 bg-[#E8F6EF] border border-[#A9D8C7] p-4 rounded-2xl text-[#08704C]">
            <CheckCircle size={24} className="text-[#0F8A5F] flex-shrink-0" />
            <div>
              <h3 className="font-bold text-[#16302B]">Health Record Already Filed</h3>
              <p className="text-xs text-[#08704C] mt-0.5">Vitals were recorded on {new Date(existingRecord.created_at).toLocaleString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2]">
              <span className="text-xs font-semibold text-[#526B65] block mb-1">Blood Pressure</span>
              <span className="text-lg font-black text-[#16302B]">{existingRecord.blood_pressure || 'Not recorded'}</span>
            </div>
            <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2]">
              <span className="text-xs font-semibold text-[#526B65] block mb-1">Heart Rate</span>
              <span className="text-lg font-black text-[#16302B]">{existingRecord.heart_rate ? `${existingRecord.heart_rate} bpm` : 'Not recorded'}</span>
            </div>
            <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2]">
              <span className="text-xs font-semibold text-[#526B65] block mb-1">BMI</span>
              <span className="text-lg font-black text-[#0F8A5F]">{existingRecord.bmi || 'Not recorded'}</span>
            </div>
            <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2]">
              <span className="text-xs font-semibold text-[#526B65] block mb-1">SpO2</span>
              <span className="text-lg font-black text-[#0F8A5F]">{existingRecord.spo2 ? `${existingRecord.spo2}%` : 'Not recorded'}</span>
            </div>
          </div>

          {existingRecord.notes && (
            <div className="bg-[#E8F6EF] p-5 rounded-2xl border border-[#A9D8C7]">
              <span className="text-xs font-bold text-[#08704C] block mb-1">Clinical Notes</span>
              <p className="text-[#16302B] text-sm leading-relaxed">{existingRecord.notes}</p>
            </div>
          )}
        </div>
      ) : (
        /* Form for entering health record */
        <form onSubmit={handleSubmit} className="bg-white border border-[#D8E8E2] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          {/* Live BMI Banner */}
          {liveBmi && (
            <div className={`p-4 rounded-2xl border flex items-center justify-between ${bmiCategory.color}`}>
              <div className="flex items-center space-x-3">
                <Scale size={24} className="flex-shrink-0" />
                <div>
                  <span className="text-xs uppercase font-bold tracking-wider block">Calculated Body Mass Index (BMI)</span>
                  <span className="text-xl font-black">{liveBmi} kg/m²</span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-current">
                {bmiCategory.label}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Blood Pressure Systolic */}
            <div>
              <label className="block text-xs font-bold text-[#16302B] mb-1.5">
                Blood Pressure Systolic (mmHg)
              </label>
              <input
                type="number"
                name="blood_pressure_systolic"
                value={formData.blood_pressure_systolic}
                onChange={handleChange}
                placeholder="e.g. 120"
                min="50"
                max="260"
                className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl px-4 py-2.5 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
              />
            </div>

            {/* Blood Pressure Diastolic */}
            <div>
              <label className="block text-xs font-bold text-[#16302B] mb-1.5">
                Blood Pressure Diastolic (mmHg)
              </label>
              <input
                type="number"
                name="blood_pressure_diastolic"
                value={formData.blood_pressure_diastolic}
                onChange={handleChange}
                placeholder="e.g. 80"
                min="30"
                max="160"
                className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl px-4 py-2.5 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
              />
            </div>

            {/* Heart Rate */}
            <div>
              <label className="block text-xs font-bold text-[#16302B] mb-1.5">
                Heart Rate (bpm)
              </label>
              <input
                type="number"
                name="heart_rate"
                value={formData.heart_rate}
                onChange={handleChange}
                placeholder="e.g. 72"
                min="30"
                max="220"
                className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl px-4 py-2.5 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
              />
            </div>

            {/* Temperature */}
            <div>
              <label className="block text-xs font-bold text-[#16302B] mb-1.5">
                Body Temperature (°F)
              </label>
              <input
                type="number"
                step="0.1"
                name="temperature"
                value={formData.temperature}
                onChange={handleChange}
                placeholder="e.g. 98.6"
                min="90"
                max="110"
                className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl px-4 py-2.5 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
              />
            </div>

            {/* Weight */}
            <div>
              <label className="block text-xs font-bold text-[#16302B] mb-1.5">
                Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                name="weight_kg"
                value={formData.weight_kg}
                onChange={handleChange}
                placeholder="e.g. 70.5"
                min="1"
                max="300"
                className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl px-4 py-2.5 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
              />
            </div>

            {/* Height */}
            <div>
              <label className="block text-xs font-bold text-[#16302B] mb-1.5">
                Height (cm)
              </label>
              <input
                type="number"
                step="0.1"
                name="height_cm"
                value={formData.height_cm}
                onChange={handleChange}
                placeholder="e.g. 175"
                min="30"
                max="250"
                className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl px-4 py-2.5 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
              />
            </div>

            {/* Blood Sugar */}
            <div>
              <label className="block text-xs font-bold text-[#16302B] mb-1.5">
                Blood Sugar / Glucose (mg/dL)
              </label>
              <input
                type="number"
                step="0.1"
                name="blood_sugar"
                value={formData.blood_sugar}
                onChange={handleChange}
                placeholder="e.g. 95.0"
                min="20"
                max="600"
                className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl px-4 py-2.5 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
              />
            </div>

            {/* SpO2 */}
            <div>
              <label className="block text-xs font-bold text-[#16302B] mb-1.5">
                Oxygen Saturation SpO2 (%)
              </label>
              <input
                type="number"
                step="0.1"
                name="spo2"
                value={formData.spo2}
                onChange={handleChange}
                placeholder="e.g. 98.0"
                min="50"
                max="100"
                className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl px-4 py-2.5 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
              />
            </div>
          </div>

          {/* Clinical Notes */}
          <div>
            <label className="block text-xs font-bold text-[#16302B] mb-1.5">
              Clinical Observations & Staff Notes
            </label>
            <textarea
              name="notes"
              rows="3"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Enter consultation summary, recommendations, or observed symptoms..."
              className="w-full bg-[#F8FCFA] border border-[#D8E8E2] rounded-xl p-4 text-sm text-[#16302B] placeholder-[#526B65]/60 focus:bg-white focus:ring-2 focus:ring-[#0F8A5F] focus:border-[#0F8A5F] transition"
            />
          </div>

          {/* Submit Action */}
          <div className="flex justify-end gap-3 pt-4 border-t border-[#D8E8E2]">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn-secondary text-sm px-6 py-2.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary text-sm px-8 py-2.5 gap-2"
            >
              {submitting ? (
                <Spinner size={18} className="text-white" />
              ) : (
                <span>Save Health Record</span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default StaffHealthRecord;
