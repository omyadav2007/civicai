'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Complaint } from '@/types';
import AdminReportQueue from '@/components/AdminReportQueue';
import {
  Inbox,
  Search,
  RefreshCw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export default function AdminComplaintsPage() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') || '';

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const request = useRef(0);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(initialStatus);
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('');
  const [priority, setPriority] = useState('');
  const [department, setDepartment] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Sync if URL search param status changes
  useEffect(() => {
    if (initialStatus !== status) {
      setStatus(initialStatus);
      setPage(1);
    }
  }, [initialStatus]);

  const fetchComplaints = useCallback(async () => {
    const id = ++request.current;
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '12');
      if (search.trim()) params.append('search', search.trim());
      if (status) params.append('status', status);
      if (category) params.append('category', category);
      if (severity) params.append('severity', severity);
      if (priority) params.append('priority', priority);
      if (department) params.append('department', department);
      if (sortBy) params.append('sortBy', sortBy);
      if (sortOrder) params.append('sortOrder', sortOrder);

      const res: any = await api.get(`/api/admin/complaints?${params.toString()}`);
      if (id !== request.current) return;
      if (res.success && res.data) {
        setComplaints(res.data.complaints || []);
        setTotal(res.data.pagination?.total || 0);
        setTotalPages(res.data.pagination?.totalPages || 1);
      } else {
        setError(res.message || 'Failed to retrieve complaints.');
      }
    } catch (err: any) {
      if (id === request.current) setError(err.message || 'Error communicating with backend.');
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [page, search, status, category, severity, priority, department, sortBy, sortOrder]);

  useEffect(() => {
    fetchComplaints();
    return () => { request.current += 1; };
  }, [fetchComplaints]);

  const handleResetFilters = () => {
    setSearch('');
    setStatus('');
    setCategory('');
    setSeverity('');
    setPriority('');
    setDepartment('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/admin/complaints');
    }
  };

  const queueNames: Record<string, string> = {
    SUBMITTED: 'Pending triage',
    IN_PROGRESS: 'In progress',
    RESOLVED: 'Resolved reports',
    REJECTED: 'Rejected reports',
  };
  const hasFilters = Boolean(search || status || category || severity || priority || department ||
    sortBy !== 'createdAt' || sortOrder !== 'desc');

  return (
    <div className="space-y-6 motion-grid">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold text-teal-600 uppercase tracking-widest">
            Report queue
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            {queueNames[status] || 'All reports'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            <span role="status">{loading ? 'Loading reports…' : error ? 'Reports unavailable' :
              total === 1 ? '1 matching report' : total + ' matching reports'}</span>
          </p>
        </div>

        <button
          onClick={fetchComplaints}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 shadow-sm transition-all self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search reports"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by title, description, address, or citizen name..."
              className="w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {hasFilters && <button
            onClick={handleResetFilters}
            className="text-xs text-slate-500 hover:text-slate-800 underline px-2 py-1 font-medium whitespace-nowrap self-end md:self-auto"
          >
            Clear filters
          </button>}
        </div>

        {/* Dropdowns row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-3 pt-3 border-t border-slate-100">
          {/* Status */}
          <label className="admin-filter-label">Status
          <select
            value={status}
            onChange={(e) => {
              const newStatus = e.target.value;
              setStatus(newStatus);
              setPage(1);
              if (typeof window !== 'undefined') {
                const newUrl = newStatus ? `/admin/complaints?status=${newStatus}` : '/admin/complaints';
                window.history.replaceState(null, '', newUrl);
              }
            }}
            className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </select>
          </label>

          {/* Category */}
          <label className="admin-filter-label">Category
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="">All Categories</option>
            <option value="OVERFLOWING_DUSTBIN">Overflowing Dustbin</option>
            <option value="ILLEGAL_GARBAGE_DUMPING">Illegal Garbage Dumping</option>
            <option value="UNCOLLECTED_GARBAGE">Uncollected Garbage</option>
            <option value="GARBAGE_BLOCKING_DRAIN">Garbage Blocking Drain</option>
            <option value="OPEN_GARBAGE_DUMP">Open Garbage Dump</option>
            <option value="MISSED_GARBAGE_COLLECTION">Missed Garbage Collection</option>
            <option value="GENERAL_WASTE_MANAGEMENT">General Waste Management</option>
            <option value="GARBAGE">Garbage (General)</option>
            <option value="POTHOLE">Pothole</option>
            <option value="ROAD_DAMAGE">Road Damage</option>
            <option value="WATER_LEAKAGE">Water Leakage</option>
            <option value="DRAINAGE">Drainage</option>
            <option value="STREETLIGHT">Streetlight</option>
            <option value="OTHER">Other</option>
          </select>
          </label>

          {/* Severity */}
          <label className="admin-filter-label">Severity
          <select
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="">All Severities</option>
            <option value="HIGH">High Severity</option>
            <option value="MEDIUM">Medium Severity</option>
            <option value="LOW">Low Severity</option>
            <option value="PENDING">Pending</option>
          </select>
          </label>

          {/* Priority */}
          <label className="admin-filter-label">Priority
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="">All Priorities</option>
            <option value="HIGH">High Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="LOW">Low Priority</option>
          </select>
          </label>

          {/* Department */}
          <label className="admin-filter-label">Department
          <select
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setPage(1);
            }}
            className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="">All Departments</option>
            <option value="ROAD_MAINTENANCE">Road Maintenance</option>
            <option value="SANITATION">Sanitation</option>
            <option value="WATER_SUPPLY">Water Supply</option>
            <option value="DRAINAGE">Drainage</option>
            <option value="ELECTRICITY">Electricity</option>
            <option value="PUBLIC_WORKS">Public Works</option>
            <option value="UNASSIGNED">Unassigned</option>
          </select>
          </label>

          {/* Sort By */}
          <label className="admin-filter-label">Sort by
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split('-');
              setSortBy(sb);
              setSortOrder(so);
              setPage(1);
            }}
            className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium"
          >
            <option value="createdAt-desc">Newest First</option>
            <option value="createdAt-asc">Oldest First</option>
            <option value="priority-desc">Priority (High to Low)</option>
            <option value="status-asc">Status</option>
          </select>
          </label>
        </div>
      </div>

      {/* Main Table Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500">Loading reports…</p>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center text-rose-800 space-y-2">
          <AlertTriangle className="w-8 h-8 mx-auto text-rose-600" />
          <h3 className="font-bold">Error loading complaints</h3>
          <p className="text-xs text-rose-600">{error}</p>
          <button type="button" onClick={fetchComplaints} className="admin-report-action">Try again</button>
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Inbox className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No complaints found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No incident reports match the current filter criteria.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition-colors"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <AdminReportQueue reports={complaints} />

          {/* Pagination Controls */}
          <div className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <div>
              Showing page <span className="font-bold text-slate-900">{page}</span> of{' '}
              <span className="font-bold text-slate-900">{totalPages}</span> ({total} total results)
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
