'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AdminReportQueue from '@/components/AdminReportQueue';
import { api } from '@/lib/api';
import { AdminDashboardData } from '@/types';
import { formatCategory, formatDepartment } from '@/lib/utils';
import {
  Inbox,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Copy,
  TrendingUp,
  Search,
  Layers,
  Sparkles,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res: any = await api.get('/api/admin/dashboard');
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res.message || 'Failed to fetch dashboard data.');
      }
    } catch (err: any) {
      setError(err.message || 'Server error loading admin metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 min-h-[60vh] flex items-center justify-center p-12">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">Aggregating municipal telemetry from database...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center text-rose-800 space-y-3 max-w-md mx-auto my-12">
        <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
        <h3 className="font-bold text-base">Error Loading Dashboard</h3>
        <p className="text-xs text-rose-600">{error || 'Unknown error occurred.'}</p>
        <button
          onClick={fetchDashboardData}
          className="px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 transition-colors"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const { kpi, distributions, recentComplaints } = data;

  // Filter recent complaints client-side for quick search
  const filteredRecent = recentComplaints.filter((c) => {
    const matchSearch =
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.address.toLowerCase().includes(search.toLowerCase()) ||
      c.citizen?.name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-8 motion-grid">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold text-teal-600 uppercase tracking-widest flex items-center gap-1.5">
            CivicAI administration
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
            Operations overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Review new reports and monitor municipal workload.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchDashboardData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 shadow-sm transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Data
          </button>
          <Link
            href="/admin/complaints?status=SUBMITTED"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
          >
            <Inbox className="w-3.5 h-3.5" />
            Open triage queue
          </Link>
        </div>
      </div>

      {/* 6 Core KPI Cards (Connected directly to database) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {/* Total */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Reports</span>
            <Inbox className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{kpi.total}</div>
          <div className="text-[10px] text-slate-400 mt-1">Stored in database</div>
        </div>

        {/* Submitted */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-sky-100 shadow-sm bg-gradient-to-br from-white to-sky-50/30">
          <div className="flex items-center justify-between text-sky-600 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Pending Triage</span>
            <Clock className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-sky-800">{kpi.submitted}</div>
          <div className="text-[10px] text-sky-600/80 mt-1">Requires dispatch</div>
        </div>

        {/* In Progress */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-100 shadow-sm bg-gradient-to-br from-white to-amber-50/30">
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">In Progress</span>
            <RefreshCw className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-800">{kpi.inProgress}</div>
          <div className="text-[10px] text-amber-600/80 mt-1">Field team active</div>
        </div>

        {/* Resolved */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-100 shadow-sm bg-gradient-to-br from-white to-emerald-50/30">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-800">{kpi.resolved}</div>
          <div className="text-[10px] text-emerald-600/80 mt-1">Successfully fixed</div>
        </div>

        {/* High Priority */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-rose-100 shadow-sm bg-gradient-to-br from-white to-rose-50/30">
          <div className="flex items-center justify-between text-rose-600 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">High Priority</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-rose-800">{kpi.highPriority}</div>
          <div className="text-[10px] text-rose-600/80 mt-1">Urgent attention</div>
        </div>

        {/* Duplicate Candidates */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-teal-100 shadow-sm bg-gradient-to-br from-white to-teal-50/30">
          <div className="flex items-center justify-between text-teal-600 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">AI Duplicates</span>
            <Copy className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-teal-800">{kpi.duplicateCandidates}</div>
          <div className="text-[10px] text-teal-600/80 mt-1">Clusters detected</div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden space-y-4 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent reports</h2>
            <p className="text-xs text-slate-500">Search the latest reports or open the full queue.</p>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search recent reports"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter recent..."
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>
            <select
              aria-label="Recent report status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-700 font-medium"
            >
              <option value="">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>


        {filteredRecent.length ? <AdminReportQueue reports={filteredRecent.slice(0, 6)} /> :
          <p className="py-6 text-center text-sm text-slate-600" role="status">No recent reports match your filters.</p>}
        <Link href="/admin/complaints" className="admin-report-action">View all reports</Link>
      </div>

      {/* Sprint 3: Gemini Vision & Automatic Assignment Metrics */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 p-5 rounded-2xl text-white border border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-700/80 pb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-300">
              Report routing
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Auto-Assigned (AI)</span>
            <div className="text-xl font-black text-teal-300">{kpi.aiAutoAssigned ?? 0}</div>
            <div className="text-[10px] text-slate-400">Gemini Vision routing</div>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Fallback Assigned</span>
            <div className="text-xl font-black text-sky-300">{kpi.fallbackAssigned ?? 0}</div>
            <div className="text-[10px] text-slate-400">Rule-based classifier</div>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Flagged for Review</span>
            <div className="text-xl font-black text-amber-300">{kpi.requiresReview ?? 0}</div>
            <div className="text-[10px] text-slate-400">Marked for staff review</div>
          </div>

          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Processing Failures</span>
            <div className="text-xl font-black text-emerald-400">{kpi.processingFailures ?? 0}</div>
            <div className="text-[10px] text-slate-400">Reports with processing errors</div>
          </div>
        </div>
      </div>

      {/* Analytics Distributions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4 items-start">
        {/* Category Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">By Category</h3>
            <Layers className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="space-y-2">
            {distributions.category.map((c) => {
              const pct = kpi.total > 0 ? Math.round((c.count / kpi.total) * 100) : 0;
              return (
                <div key={c.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{formatCategory(c.category)}</span>
                    <span className="text-slate-400 font-mono text-[11px]">{c.count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-teal-500 h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Priority Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">By Priority</h3>
            <TrendingUp className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="space-y-2">
            {distributions.priority.map((p) => {
              const pct = kpi.total > 0 ? Math.round((p.count / kpi.total) * 100) : 0;
              const barColor =
                p.priority === 'HIGH' ? 'bg-rose-500' : p.priority === 'MEDIUM' ? 'bg-amber-500' : 'bg-slate-400';
              return (
                <div key={p.priority} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{formatCategory(p.priority)}</span>
                    <span className="text-slate-400 font-mono text-[11px]">{p.count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div className={`${barColor} h-full rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Lifecycle Status</h3>
            <Clock className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="space-y-2">
            {distributions.status.map((s) => {
              const pct = kpi.total > 0 ? Math.round((s.count / kpi.total) * 100) : 0;
              const barColor =
                s.status === 'RESOLVED' ? 'bg-emerald-500' : s.status === 'IN_PROGRESS' ? 'bg-amber-500' : 'bg-sky-500';
              return (
                <div key={s.status} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{formatCategory(s.status)}</span>
                    <span className="text-slate-400 font-mono text-[11px]">{s.count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div className={`${barColor} h-full rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Department Workload */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Department Queue</h3>
            <Layers className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="space-y-2">
            {distributions.department.map((d) => {
              const pct = kpi.total > 0 ? Math.round((d.count / kpi.total) * 100) : 0;
              return (
                <div key={d.department} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 truncate max-w-[130px]">{formatDepartment(d.department)}</span>
                    <span className="text-slate-400 font-mono text-[11px]">{d.count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-sky-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </div>
  );
}
