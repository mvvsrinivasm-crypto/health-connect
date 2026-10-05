/**
 * AdminEvents page — Admin dashboard for Registration Approvals, User Management & Health Camps.
 */

import { useState, useEffect } from 'react';
import { 
  Plus, Calendar, MapPin, Users, CheckCircle, XCircle, Shield, 
  UserCheck, UserX, Search, Filter, Eye, Power, Activity, FileText, 
  Check, X, AlertCircle
} from 'lucide-react';
import { getEvents, createEvent, updateEventStatus } from '../../api/events';
import { getPendingApprovals, approveUser, rejectUser, getAllUsers, toggleUserActive } from '../../api/admin';
import Spinner from '../../components/Spinner';
import PageHeader from '../../components/PageHeader';
import { useToast } from '../../components/Toast';


export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('approvals'); // 'approvals', 'users', 'camps', 'statistics', 'reports'
  
  // Events state
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Approvals state
  const [approvals, setApprovals] = useState([]);
  const [approvalsLoading, setApprovalsLoading] = useState(true);

  // All Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewUser, setViewUser] = useState(null);

  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    venue: '',
    date: '',
    start_time: '09:00',
    end_time: '13:00',
    capacity: 30,
    avg_consultation_time: 10,
    event_type: 'Health Camp',
    status: 'open',
  });

  // Load functions
  const loadEvents = async () => {
    try {
      const res = await getEvents();
      setEvents(res.data.events || []);
    } catch {
      showToast('Failed to load events', 'error');
    } finally {
      setEventsLoading(false);
    }
  };

  const loadApprovals = async () => {
    try {
      const res = await getPendingApprovals();
      setApprovals(res.data.approvals || []);
    } catch {
      showToast('Failed to load pending approvals', 'error');
    } finally {
      setApprovalsLoading(false);
    }
  };

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await getAllUsers({
        role: roleFilter,
        status: statusFilter,
        search: searchQuery
      });
      setUsers(res.data.users || []);
    } catch {
      showToast('Failed to load user list', 'error');
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
    loadApprovals();
  }, []);

  useEffect(() => {
    if (activeTab === 'users') {
      loadUsers();
    }
  }, [activeTab, roleFilter, statusFilter, searchQuery]);

  // --- Handlers for Approvals ---
  const handleApprove = async (id) => {
    if (!window.confirm('Approve this registration?')) return;
    try {
      await approveUser(id);
      showToast('Registration approved successfully', 'success');
      setApprovals(prev => prev.filter(u => u.id !== id));
      if (activeTab === 'users') loadUsers();
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Failed to approve', 'error');
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Are you sure you want to reject this registration?')) return;
    try {
      await rejectUser(id);
      showToast('Registration rejected', 'info');
      setApprovals(prev => prev.filter(u => u.id !== id));
      if (activeTab === 'users') loadUsers();
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Failed to reject', 'error');
    }
  };

  const handleToggleUserActive = async (user) => {
    const actionName = user.is_active ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${actionName} account for ${user.full_name}?`)) return;
    try {
      const res = await toggleUserActive(user.id);
      showToast(res.data.message || `Account ${actionName}d`, 'success');
      loadUsers();
      if (viewUser && viewUser.id === user.id) {
        setViewUser(res.data.user);
      }
    } catch (err) {
      showToast(err.response?.data?.error?.message || `Failed to ${actionName} account`, 'error');
    }
  };

  // --- Handlers for Events ---
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createEvent(formData);
      showToast('Health camp created successfully!', 'success');
      setShowModal(false);
      loadEvents();
      setFormData({
        title: '',
        description: '',
        venue: '',
        date: '',
        start_time: '09:00',
        end_time: '13:00',
        capacity: 30,
        avg_consultation_time: 10,
        event_type: 'Health Camp',
        status: 'open',
      });
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Failed to create camp';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (eventId, currentStatus) => {
    const nextStatus = currentStatus === 'open' ? 'closed' : 'open';
    try {
      await updateEventStatus(eventId, nextStatus);
      showToast(`Event status updated to ${nextStatus}`, 'success');
      loadEvents();
    } catch {
      showToast('Failed to update event status', 'error');
    }
  };

  const pendingStaff = approvals.filter(a => a.role === 'staff');
  const pendingDoctors = approvals.filter(a => a.role === 'doctor');

  const renderRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[#102A43] text-white">Admin</span>;
      case 'doctor':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[#E6F5F3] text-[#0F766E] border border-[#CCEDE8]">Doctor</span>;
      case 'staff':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">Staff</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]">Patient</span>;
    }
  };

  const renderApprovalBadge = (status) => {
    switch (status) {
      case 'approved':
        return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08704C] bg-[#E8F6EF] px-2.5 py-1 rounded-full border border-[#A9D8C7]">✓ Approved</span>;
      case 'rejected':
        return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC4C4C] bg-[#FEF2F2] px-2.5 py-1 rounded-full border border-[#FECACA]">× Rejected</span>;
      default:
        return <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] bg-[#FFFBEB] px-2.5 py-1 rounded-full border border-[#FDE68A] animate-pulse">● Pending</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 page-enter">
      {/* Header */}
      <PageHeader
        title="Administrator Dashboard"
        subtitle="Manage user approvals, system accounts, community health camps, and platform analytics."
      />

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto gap-2 p-1.5 bg-white border border-[#D8E8E2] rounded-2xl w-fit shadow-sm">
        <button
          onClick={() => setActiveTab('statistics')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap font-bold text-sm transition-all ${
            activeTab === 'statistics' ? 'bg-[#E8F6EF] text-[#08704C] shadow-sm' : 'text-[#526B65] hover:text-[#16302B] hover:bg-[#F8FCFA]'
          }`}
        >
          Statistics
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap font-bold text-sm transition-all ${
            activeTab === 'users' ? 'bg-[#E8F6EF] text-[#08704C] shadow-sm' : 'text-[#526B65] hover:text-[#16302B] hover:bg-[#F8FCFA]'
          }`}
        >
          Users
        </button>
        <button
          onClick={() => setActiveTab('approvals')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap font-bold text-sm transition-all flex items-center gap-1.5 ${
            activeTab === 'approvals' ? 'bg-[#E8F6EF] text-[#08704C] shadow-sm' : 'text-[#526B65] hover:text-[#16302B] hover:bg-[#F8FCFA]'
          }`}
        >
          Registration Approvals
          {approvals.length > 0 && (
            <span className="px-2 py-0.5 bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A] rounded-full text-xs font-bold">
              {approvals.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('camps')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap font-bold text-sm transition-all ${
            activeTab === 'camps' ? 'bg-[#E8F6EF] text-[#08704C] shadow-sm' : 'text-[#526B65] hover:text-[#16302B] hover:bg-[#F8FCFA]'
          }`}
        >
          Health Camps
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap font-bold text-sm transition-all ${
            activeTab === 'reports' ? 'bg-[#E8F6EF] text-[#08704C] shadow-sm' : 'text-[#526B65] hover:text-[#16302B] hover:bg-[#F8FCFA]'
          }`}
        >
          Reports
        </button>
      </div>

      {/* ── 1. REGISTRATION APPROVALS TAB ── */}
      {activeTab === 'approvals' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          {/* Top Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-5 text-center">
              <p className="text-xs font-bold text-[#526B65] uppercase tracking-wider">Pending Staff</p>
              <p className="text-3xl font-extrabold text-[#16302B] font-heading mt-1">{pendingStaff.length}</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-5 text-center">
              <p className="text-xs font-bold text-[#526B65] uppercase tracking-wider">Pending Doctors</p>
              <p className="text-3xl font-extrabold text-[#16302B] font-heading mt-1">{pendingDoctors.length}</p>
            </div>
            <div className="bg-[#E8F6EF] rounded-2xl border border-[#A9D8C7] shadow-sm p-5 text-center">
              <p className="text-xs font-bold text-[#08704C] uppercase tracking-wider">Total Pending</p>
              <p className="text-3xl font-extrabold text-[#08704C] font-heading mt-1">{approvals.length}</p>
            </div>
          </div>

          {approvalsLoading ? (
            <div className="min-h-[30vh] flex items-center justify-center">
              <Spinner size={32} />
            </div>
          ) : approvals.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#E8F6EF] text-[#08704C] flex items-center justify-center mx-auto mb-4 border border-[#A9D8C7]">
                <Shield size={28} />
              </div>
              <h3 className="text-xl font-bold text-[#16302B] font-heading">All caught up!</h3>
              <p className="text-sm text-[#526B65] mt-1 max-w-sm mx-auto">There are no pending staff or doctor registrations awaiting administrative review.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* PENDING STAFF SECTION */}
              {pendingStaff.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-[#16302B] font-heading mb-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] inline-block"></span>
                    PENDING STAFF ({pendingStaff.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingStaff.map(user => (
                      <div key={user.id} className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-6 hover:border-[#A9D8C7] transition-all">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h4 className="text-lg font-bold text-[#16302B] font-heading">{user.full_name}</h4>
                            <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-bold uppercase rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                              {user.role}
                            </span>
                          </div>
                          <div className="text-right">
                            {renderApprovalBadge(user.approval_status)}
                            <p className="text-xs text-[#526B65] mt-1.5">
                              Registered: {new Date(user.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5 mb-6 text-sm text-[#526B65] bg-[#F8FCFA] border border-[#E8F2EE] p-4 rounded-xl">
                          <p><span className="font-semibold text-[#16302B]">Email:</span> {user.email}</p>
                          <p><span className="font-semibold text-[#16302B]">Phone:</span> {user.phone || '—'}</p>
                        </div>

                        <div className="flex gap-3">
                          <button 
                            onClick={() => handleApprove(user.id)}
                            className="flex-1 btn-primary text-sm py-2.5 gap-2"
                          >
                            <UserCheck size={16} /> Approve
                          </button>
                          <button 
                            onClick={() => handleReject(user.id)}
                            className="flex-1 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC4C4C] border border-[#FECACA] font-semibold text-sm py-2.5 rounded-xl flex items-center justify-center gap-2 transition"
                          >
                            <UserX size={16} /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PENDING DOCTORS SECTION */}
              {pendingDoctors.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-[#16302B] font-heading mb-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E] inline-block"></span>
                    PENDING DOCTORS ({pendingDoctors.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingDoctors.map(user => (
                      <div key={user.id} className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-6 hover:border-[#A9D8C7] transition-all">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h4 className="text-lg font-bold text-[#16302B] font-heading">{user.full_name}</h4>
                            <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-bold uppercase rounded-full bg-[#E6F5F3] text-[#0F766E] border border-[#CCEDE8]">
                              {user.role}
                            </span>
                          </div>
                          <div className="text-right">
                            {renderApprovalBadge(user.approval_status)}
                            <p className="text-xs text-[#526B65] mt-1.5">
                              Registered: {new Date(user.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5 mb-6 text-sm text-[#526B65] bg-[#F8FCFA] border border-[#E8F2EE] p-4 rounded-xl">
                          <p><span className="font-semibold text-[#16302B]">Email:</span> {user.email}</p>
                          <p><span className="font-semibold text-[#16302B]">Phone:</span> {user.phone || '—'}</p>
                        </div>

                        <div className="flex gap-3">
                          <button 
                            onClick={() => handleApprove(user.id)}
                            className="flex-1 btn-primary text-sm py-2.5 gap-2"
                          >
                            <UserCheck size={16} /> Approve
                          </button>
                          <button 
                            onClick={() => handleReject(user.id)}
                            className="flex-1 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC4C4C] border border-[#FECACA] font-semibold text-sm py-2.5 rounded-xl flex items-center justify-center gap-2 transition"
                          >
                            <UserX size={16} /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── 2. ADMIN USERS TAB (ALL REGISTERED USERS) ── */}
      {activeTab === 'users' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          {/* Controls: Search & Filters */}
          <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-4 flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526B65]" />
              <input
                type="text"
                placeholder="Search users by name, email, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 bg-[#F8FCFA] focus:bg-white text-[#16302B] placeholder-[#526B65]/60 transition-all"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-[#526B65]" />
                <span className="text-xs font-semibold text-[#526B65]">Role:</span>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#D8E8E2] text-xs font-semibold bg-[#F8FCFA] text-[#16302B] focus:outline-none focus:border-[#0F8A5F]"
                >
                  <option value="all">All Roles</option>
                  <option value="patient">Patients</option>
                  <option value="staff">Staff</option>
                  <option value="doctor">Doctors</option>
                  <option value="admin">Admins</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#526B65]">Approval:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#D8E8E2] text-xs font-semibold bg-[#F8FCFA] text-[#16302B] focus:outline-none focus:border-[#0F8A5F]"
                >
                  <option value="all">All Status</option>
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          </div>

          {/* User Table */}
          {usersLoading ? (
            <div className="min-h-[40vh] flex items-center justify-center">
              <Spinner size={32} />
            </div>
          ) : users.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-16 text-center">
              <Users size={48} className="mx-auto text-[#526B65]/40 mb-4" />
              <h3 className="text-xl font-bold text-[#16302B] font-heading">No users found</h3>
              <p className="text-sm text-[#526B65] mt-1">Try adjusting your search criteria or role filters.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-[#D8E8E2] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F8FCFA] border-b border-[#D8E8E2] text-[11px] font-bold text-[#526B65] uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Name</th>
                      <th className="px-6 py-4">Email</th>
                      <th className="px-6 py-4">Phone</th>
                      <th className="px-6 py-4">Role</th>
                      <th className="px-6 py-4">Approval Status</th>
                      <th className="px-6 py-4">Registration Date</th>
                      <th className="px-6 py-4">Account Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8F2EE]">
                    {users.map((user) => (
                      <tr key={user.id} className="hover:bg-[#F3F8F6]/60 transition-colors">
                        <td className="px-6 py-4 font-bold text-[#16302B]">
                          {user.full_name}
                        </td>
                        <td className="px-6 py-4 text-[#526B65] font-medium">
                          {user.email || '—'}
                        </td>
                        <td className="px-6 py-4 text-[#526B65]">
                          {user.phone || '—'}
                        </td>
                        <td className="px-6 py-4">
                          {renderRoleBadge(user.role)}
                        </td>
                        <td className="px-6 py-4">
                          {renderApprovalBadge(user.approval_status)}
                        </td>
                        <td className="px-6 py-4 text-[#526B65] text-xs font-medium">
                          {user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-6 py-4">
                          {user.is_active ? (
                            <span className="text-xs font-bold text-[#08704C] bg-[#E8F6EF] border border-[#A9D8C7] px-2.5 py-0.5 rounded-full">Active</span>
                          ) : (
                            <span className="text-xs font-bold text-[#526B65] bg-[#F1F5F9] border border-[#CBD5E1] px-2.5 py-0.5 rounded-full">Disabled</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Actions for pending accounts */}
                            {user.approval_status === 'pending' && user.role !== 'admin' && (
                              <>
                                <button
                                  onClick={() => handleApprove(user.id)}
                                  className="p-2 rounded-lg bg-[#E8F6EF] text-[#08704C] hover:bg-[#D4EFE2] transition"
                                  title="Approve registration"
                                >
                                  <UserCheck size={16} />
                                </button>
                                <button
                                  onClick={() => handleReject(user.id)}
                                  className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC4C4C] hover:bg-[#FEE2E2] transition"
                                  title="Reject registration"
                                >
                                  <UserX size={16} />
                                </button>
                              </>
                            )}

                            {/* View details */}
                            <button
                              onClick={() => setViewUser(user)}
                              className="p-2 rounded-lg bg-[#F8FCFA] border border-[#D8E8E2] text-[#526B65] hover:bg-[#E8F6EF] hover:text-[#08704C] transition"
                              title="View details"
                            >
                              <Eye size={16} />
                            </button>

                            {/* Activate / Deactivate Toggle */}
                            {user.role !== 'admin' && (
                              <button
                                onClick={() => handleToggleUserActive(user)}
                                className={`p-2 rounded-lg border transition ${
                                  user.is_active 
                                    ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#D97706] hover:bg-[#FDE68A]' 
                                    : 'bg-[#E8F6EF] border-[#A9D8C7] text-[#08704C] hover:bg-[#D4EFE2]'
                                }`}
                                title={user.is_active ? 'Deactivate account' : 'Activate account'}
                              >
                                <Power size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── 3. STATISTICS TAB ── */}
      {activeTab === 'statistics' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-6">
              <div className="w-10 h-10 bg-[#E8F6EF] text-[#08704C] rounded-xl flex items-center justify-center mb-4 border border-[#A9D8C7]">
                <Users size={20} />
              </div>
              <p className="text-xs font-bold text-[#526B65] uppercase tracking-wider">Total Health Camp Registrations</p>
              <p className="text-3xl font-extrabold text-[#16302B] font-heading mt-1">{events.reduce((acc, e) => acc + (e.booked_count || 0), 0)}</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-6">
              <div className="w-10 h-10 bg-[#E6F5F3] text-[#0F766E] rounded-xl flex items-center justify-center mb-4 border border-[#CCEDE8]">
                <Calendar size={20} />
              </div>
              <p className="text-xs font-bold text-[#526B65] uppercase tracking-wider">Scheduled Health Camps</p>
              <p className="text-3xl font-extrabold text-[#16302B] font-heading mt-1">{events.length}</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-6">
              <div className="w-10 h-10 bg-[#FFFBEB] text-[#D97706] rounded-xl flex items-center justify-center mb-4 border border-[#FDE68A]">
                <Shield size={20} />
              </div>
              <p className="text-xs font-bold text-[#526B65] uppercase tracking-wider">Pending Approvals</p>
              <p className="text-3xl font-extrabold text-[#16302B] font-heading mt-1">{approvals.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. REPORTS TAB ── */}
      {activeTab === 'reports' && (
        <div className="animate-in fade-in slide-in-from-bottom-2 bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#E8F6EF] text-[#08704C] flex items-center justify-center mx-auto border border-[#A9D8C7]">
            <FileText size={32} />
          </div>
          <h3 className="text-2xl font-bold text-[#16302B] font-heading">System Reports</h3>
          <p className="text-sm text-[#526B65] max-w-md mx-auto">
            Comprehensive PDF and CSV export for health camp registrations, patient vitals logs, and attendance summaries.
          </p>
        </div>
      )}

      {/* ── 5. CAMPS TAB CONTENT ── */}
      {activeTab === 'camps' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex justify-end">
            <button
              onClick={() => setShowModal(true)}
              className="btn-primary gap-2 text-sm shadow-sm"
            >
              <Plus size={18} /> Create New Health Camp
            </button>
          </div>

          {eventsLoading ? (
            <div className="min-h-[40vh] flex items-center justify-center">
              <Spinner size={32} />
            </div>
          ) : events.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D8E8E2] shadow-sm p-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#E8F6EF] text-[#08704C] flex items-center justify-center mx-auto mb-4 border border-[#A9D8C7]">
                <Calendar size={28} />
              </div>
              <h3 className="text-xl font-bold text-[#16302B] font-heading">No Camps Scheduled</h3>
              <p className="text-sm text-[#526B65] mt-1">Click above to schedule your first health camp event.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-[#D8E8E2] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F8FCFA] border-b border-[#D8E8E2] text-[11px] font-bold text-[#526B65] uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Title & Details</th>
                      <th className="px-6 py-4">Type</th>
                      <th className="px-6 py-4">Date & Time</th>
                      <th className="px-6 py-4">Capacity</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8F2EE]">
                    {events.map((event) => (
                      <tr key={event.id} className="hover:bg-[#F3F8F6]/60 transition-colors">
                        <td className="px-6 py-4 max-w-xs">
                          <p className="font-bold text-[#16302B] truncate">{event.title}</p>
                          <p className="text-xs text-[#526B65] truncate mt-0.5">{event.venue}</p>
                        </td>
                        <td className="px-6 py-4 font-semibold text-[#16302B]">{event.event_type}</td>
                        <td className="px-6 py-4 text-[#526B65] text-xs">
                          <p className="font-bold text-[#16302B]">{event.date}</p>
                          <p className="mt-0.5">{event.start_time} - {event.end_time}</p>
                        </td>
                        <td className="px-6 py-4 font-bold text-[#08704C]">
                          {event.booked_count} / {event.capacity} booked
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 text-xs font-bold uppercase rounded-full border ${
                            event.status === 'open' 
                              ? 'bg-[#E8F6EF] text-[#08704C] border-[#A9D8C7]' 
                              : 'bg-[#F1F5F9] text-[#526B65] border-[#CBD5E1]'
                          }`}>
                            {event.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleToggleStatus(event.id, event.status)}
                            className={`btn-secondary text-xs px-3 py-1.5 gap-1.5 ${
                              event.status === 'open' ? 'text-[#DC4C4C] hover:text-[#B91C1C]' : 'text-[#08704C] hover:text-[#065A3D]'
                            }`}
                          >
                            {event.status === 'open' ? (
                              <>
                                <XCircle size={14} /> Close
                              </>
                            ) : (
                              <>
                                <CheckCircle size={14} /> Open
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal for View User Detail */}
      {viewUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 border border-[#D8E8E2]">
            <div className="flex items-start justify-between border-b border-[#E8F2EE] pb-4">
              <div>
                <h3 className="text-xl font-bold text-[#16302B] font-heading">{viewUser.full_name}</h3>
                <p className="text-xs text-[#526B65] mt-0.5">{viewUser.email}</p>
              </div>
              <button
                onClick={() => setViewUser(null)}
                className="p-1 rounded-full text-[#526B65] hover:bg-[#F3F8F6] hover:text-[#16302B] transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-1.5 border-b border-[#E8F2EE]">
                <span className="text-[#526B65] font-medium">User Role:</span>
                <div>{renderRoleBadge(viewUser.role)}</div>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E8F2EE]">
                <span className="text-[#526B65] font-medium">Approval Status:</span>
                <div>{renderApprovalBadge(viewUser.approval_status)}</div>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E8F2EE]">
                <span className="text-[#526B65] font-medium">Phone Number:</span>
                <span className="font-semibold text-[#16302B]">{viewUser.phone || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E8F2EE]">
                <span className="text-[#526B65] font-medium">Registered On:</span>
                <span className="font-semibold text-[#16302B]">
                  {viewUser.created_at ? new Date(viewUser.created_at).toLocaleString() : '—'}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#526B65] font-medium">Account Access:</span>
                <span className={`font-bold ${viewUser.is_active ? 'text-[#08704C]' : 'text-[#DC4C4C]'}`}>
                  {viewUser.is_active ? 'Active' : 'Deactivated'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E8F2EE] flex justify-end gap-2">
              <button
                onClick={() => setViewUser(null)}
                className="btn-secondary text-sm px-5 py-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal for Creating Camp */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 border border-[#D8E8E2]">
            <div>
              <h2 className="text-2xl font-bold text-[#16302B] font-heading">Create Health Camp</h2>
              <p className="text-sm text-[#526B65] mt-1">Fill in the details to schedule a new community health camp.</p>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#16302B] mb-1">Title *</label>
                <input
                  type="text"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. General Vitals & BMI Screening Camp"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 transition-all bg-[#F8FCFA] focus:bg-white text-[#16302B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#16302B] mb-1">Description *</label>
                <textarea
                  name="description"
                  required
                  rows={3}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe health services offered..."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 transition-all bg-[#F8FCFA] focus:bg-white text-[#16302B]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#16302B] mb-1">Venue *</label>
                <input
                  type="text"
                  name="venue"
                  required
                  value={formData.venue}
                  onChange={handleChange}
                  placeholder="Community Hall, Block C"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 transition-all bg-[#F8FCFA] focus:bg-white text-[#16302B]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#16302B] mb-1">Date *</label>
                  <input
                    type="date"
                    name="date"
                    required
                    value={formData.date}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D8E8E2] text-xs focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 transition-all bg-[#F8FCFA] focus:bg-white text-[#16302B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#16302B] mb-1">Start Time *</label>
                  <input
                    type="time"
                    name="start_time"
                    required
                    value={formData.start_time}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D8E8E2] text-xs focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 transition-all bg-[#F8FCFA] focus:bg-white text-[#16302B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#16302B] mb-1">End Time *</label>
                  <input
                    type="time"
                    name="end_time"
                    required
                    value={formData.end_time}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D8E8E2] text-xs focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 transition-all bg-[#F8FCFA] focus:bg-white text-[#16302B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#16302B] mb-1">Capacity *</label>
                  <input
                    type="number"
                    name="capacity"
                    min="1"
                    max="1000"
                    required
                    value={formData.capacity}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 transition-all bg-[#F8FCFA] focus:bg-white text-[#16302B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#16302B] mb-1">Event Type</label>
                  <select
                    name="event_type"
                    value={formData.event_type}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D8E8E2] text-sm focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/20 transition-all bg-[#F8FCFA] focus:bg-white text-[#16302B]"
                  >
                    <option value="Health Camp">Health Camp</option>
                    <option value="Vaccination">Vaccination</option>
                    <option value="Awareness Program">Awareness Program</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-[#E8F2EE] mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary text-sm px-6 py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary text-sm px-6 py-2.5"
                >
                  {submitting ? <Spinner size={18} className="text-white" /> : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
