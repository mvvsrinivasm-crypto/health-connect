import { CheckCircle, Clock, PlayCircle, XSquare, SkipForward, AlertCircle, ArrowRight } from 'lucide-react';

export default function StatusBadge({ status, type = 'general', className = '' }) {
  const normalized = (status || '').toLowerCase();

  const configs = {
    // Approval / Account Statuses
    approved:  { bg: 'bg-[#E8F6EF] text-[#08704C] border-[#A9D8C7]', icon: CheckCircle, label: '✓ Approved' },
    pending:   { bg: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', icon: Clock, label: '● Pending' },
    rejected:  { bg: 'bg-[#FEF2F2] text-[#DC4C4C] border-[#FECACA]', icon: XSquare, label: '× Rejected' },
    active:    { bg: 'bg-[#E8F6EF] text-[#08704C] border-[#A9D8C7]', icon: CheckCircle, label: 'Active' },
    disabled:  { bg: 'bg-gray-100 text-[#526B65] border-gray-200', icon: XSquare, label: 'Disabled' },

    // Token & Queue Statuses
    waiting:     { bg: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', icon: Clock, label: '● Waiting' },
    called:      { bg: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE] animate-pulse', icon: ArrowRight, label: '→ Called' },
    in_progress: { bg: 'bg-[#E6F5F3] text-[#0F766E] border-[#CCEDE8] animate-pulse', icon: PlayCircle, label: '⚡ In Progress' },
    done:        { bg: 'bg-[#E8F6EF] text-[#08704C] border-[#A9D8C7]', icon: CheckCircle, label: '✓ Completed' },
    completed:   { bg: 'bg-[#E8F6EF] text-[#08704C] border-[#A9D8C7]', icon: CheckCircle, label: '✓ Completed' },
    skipped:     { bg: 'bg-gray-100 text-[#526B65] border-gray-200', icon: SkipForward, label: '⏭ Skipped' },
    cancelled:   { bg: 'bg-[#FEF2F2] text-[#DC4C4C] border-[#FECACA]', icon: XSquare, label: '× Cancelled' },

    // Event Statuses
    open:        { bg: 'bg-[#E8F6EF] text-[#08704C] border-[#A9D8C7]', icon: CheckCircle, label: 'Open' },
    closed:      { bg: 'bg-gray-100 text-[#526B65] border-gray-200', icon: XSquare, label: 'Closed' },

    // Clinical Vitals
    normal:      { bg: 'bg-[#E8F6EF] text-[#08704C] border-[#A9D8C7]', icon: CheckCircle, label: 'Normal' },
    elevated:    { bg: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', icon: AlertCircle, label: 'Elevated' },
    high:        { bg: 'bg-[#FEF2F2] text-[#DC4C4C] border-[#FECACA]', icon: AlertCircle, label: 'High' },
  };

  const config = configs[normalized] || {
    bg: 'bg-[#F8FCFA] text-[#526B65] border-[#D8E8E2]',
    icon: null,
    label: status || '—'
  };

  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${config.bg} ${className}`}>
      {Icon && <Icon size={12} className="flex-shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
}
