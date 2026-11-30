'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, RefreshCw, MapPin, Paperclip, ArrowUpRight, FolderOpen, Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { authPath, reportCategories } from '@/lib/report-navigation';
import { formatCategory, formatDate } from '@/lib/utils';
import type { Complaint, ComplaintStats } from '@/types';
import CategoryBadge from '@/components/CategoryBadge';
import StatusBadge from '@/components/StatusBadge';
import PriorityBadge from '@/components/PriorityBadge';

interface Results {
  complaints: Complaint[];
  stats: ComplaintStats;
  pagination: { total: number; totalPages: number };
}
const summaries = [
  { key: 'total', label: 'Total reports', detail: 'All statuses', icon: FolderOpen },
  { key: 'submitted', label: 'Submitted', detail: 'Received', icon: Clock },
  { key: 'inProgress', label: 'In progress', detail: 'Marked in progress', icon: RefreshCw },
  { key: 'resolved', label: 'Resolved', detail: 'Marked resolved', icon: CheckCircle2 },
] as const;

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const refreshRequested = useRef(false);
  const [refreshMessage, setRefreshMessage] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const query = search.trim();
  const filtered = Boolean(query || status || category);

  useEffect(() => {
    if (!isLoading && !user) router.replace(authPath('login', '/dashboard'));
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    let current = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page) });
    if (query) params.set('search', query);
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    const isRefresh = refreshRequested.current;
    const timer = window.setTimeout(() => {
      api.get<{ data: Results }>('/api/complaints/my?' + params).then(({ data }) => {
        if (!current) return;
        if (page > Math.max(1, data.pagination.totalPages)) {
          setPage(Math.max(1, data.pagination.totalPages));
          return;
        }
        setResults(data);
        if (isRefresh) setRefreshMessage('Reports refreshed.');
      }).catch(() => {
        if (current) {
          setError('Check your connection and try again.');
          setRefreshMessage('');
        }
      }).finally(() => {
        if (current) {
          setLoading(false);
          setRefreshing(false);
          refreshRequested.current = false;
        }
      });
    }, query && !isRefresh ? 200 : 0);
    return () => { current = false; window.clearTimeout(timer); };
  }, [user, query, status, category, page, refresh]);

  function reload() {
    if (refreshRequested.current) return;
    refreshRequested.current = true;
    setRefreshing(true);
    setRefreshMessage('Refreshing reports.');
    setRefresh(n => n + 1);
  }

  function clear() {
    setPage(1);
    setSearch('');
    setStatus('');
    setCategory('');
    searchInput.current?.focus();
  }

  if (!user) return <p className="report-loading" role="status">Loading My reports…</p>;
  return <div className="journey workspace-page">
    <header className="journey-header motion-enter">
      <div><h1>My reports</h1><p>Welcome back, {user.name}.</p></div>
      <Link className="civic-button civic-button-primary" href="/complaints/new"><PlusCircle size={18} />Report an issue</Link>
    </header>
    <section aria-label="Account-wide report totals">
      <h2 className="section-caption">Across all your reports</h2>
      <div className="summary-grid motion-grid">{summaries.map(({ key, label, detail, icon: Icon }) =>
        <article className="summary-card" key={key}><div><Icon size={16} />{label}</div><strong>{results?.stats[key] ?? '—'}</strong><small>{detail}</small></article>
      )}</div>
    </section>
    <section aria-label="Find reports" className="report-card filter-panel motion-enter motion-follow">
      <label>Search reports<input ref={searchInput} type="search" placeholder="Title, description or address" value={search} onChange={e => { setPage(1); setSearch(e.target.value); }} /></label>
      <label>Status<select value={status} onChange={e => { setPage(1); setStatus(e.target.value); }}>
        <option value="">All statuses</option>{['SUBMITTED','IN_PROGRESS','RESOLVED','REJECTED'].map(s => <option key={s} value={s}>{formatCategory(s)}</option>)}
      </select></label>
      <label>Category<select value={category} onChange={e => { setPage(1); setCategory(e.target.value); }}>
        <option value="">All categories</option>{reportCategories.map(c => <option key={c} value={c}>{formatCategory(c)}</option>)}
      </select></label>
      <button className="civic-button civic-button-secondary" aria-disabled={loading || refreshing} onClick={() => { if (!loading && !refreshing) reload(); }} aria-label="Refresh reports"><RefreshCw size={16} aria-hidden="true" />{refreshing ? 'Refreshing…' : 'Refresh'}</button>
      {filtered && <button className="report-link" onClick={clear}>Clear filters</button>}
    </section>
    <p role="status" className="sr-only">{refreshMessage}</p>
    <p role="status" className="section-caption">{loading ? 'Loading reports…' : error ? '' : results && `${results.pagination.total} ${results.pagination.total === 1 ? 'report' : 'reports'}${filtered ? ' matching your filters' : ''}`}</p>
    {loading ? <div className="report-card list-loading" aria-hidden="true"><span /><span /></div> : (error ? <div className="report-card" role="alert"><h2>Couldn’t load reports</h2><p>{error}</p><button className="report-link" onClick={reload}>Try again</button></div>
      : results?.complaints.length ? <div className="space-y-3">{results.complaints.map(item =>
        <article className="report-card citizen-report motion-enter" key={item.id}>
          <div className="report-title"><h2>{item.title}</h2><StatusBadge status={item.status} size="sm" /></div>
          <div className="report-meta"><CategoryBadge category={item.category} /><PriorityBadge priority={item.priority} /><span>#{item.id.slice(0,8).toUpperCase()}</span></div>
          <p className="line-clamp-2">{item.description}</p>
          <div className="report-meta"><span><MapPin size={15} aria-hidden="true" />{item.address}</span><time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time><span><Paperclip size={15} aria-hidden="true" />{item.images.length} {item.images.length === 1 ? 'attachment' : 'attachments'}</span></div>
          <Link className="report-link" href={'/complaints/' + item.id} aria-label={'View report: ' + item.title}>View report <ArrowUpRight size={16} /></Link>
        </article>)}
        {results.pagination.totalPages > 1 && <nav aria-label="Report pages" className="journey-actions pagination"><button className="civic-button civic-button-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {results.pagination.totalPages}</span><button className="civic-button civic-button-secondary" disabled={page >= results.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button></nav>}
      </div> : <div className="report-card empty-state motion-enter"><FolderOpen aria-hidden="true" /><h2>{filtered ? 'No matching reports' : 'Your first report starts here'}</h2><p>{filtered ? 'Try a different search, status or category.' : 'Tell us about an issue in your neighbourhood. You can follow its progress here.'}</p>{filtered ? <button className="report-link" onClick={clear}>Clear filters</button> : <Link className="report-link" href="/complaints/new">Report an issue</Link>}</div>)}
  </div>;
}
