'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Circle, XCircle } from 'lucide-react';
import { ComplaintStatus, ComplaintStatusHistory } from '@/types';
import { formatDate } from '@/lib/utils';

const stages: { status: ComplaintStatus; label: string; description: string }[] = [
  { status: 'SUBMITTED', label: 'Submitted', description: 'Your report was received.' },
  { status: 'IN_PROGRESS', label: 'In progress', description: 'Your report is being worked on.' },
  { status: 'RESOLVED', label: 'Resolved', description: 'Your report has been marked resolved.' },
];
const activityLabels: Record<ComplaintStatus, string> = { SUBMITTED: 'Report submitted', IN_PROGRESS: 'Report marked in progress', RESOLVED: 'Report marked resolved', REJECTED: 'Report marked rejected' };
export function readableDate(value?: string | null) {
  return value && !Number.isNaN(new Date(value).getTime()) ? formatDate(value) : 'Date unavailable';
}
export function Progress({ status }: { status: ComplaintStatus }) {
  const previous = useRef(status);
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    if (previous.current === status) return;
    previous.current = status;
    setChanged(true);
    const timer = window.setTimeout(() => setChanged(false), 1000);
    return () => window.clearTimeout(timer);
  }, [status]);
  if (status === 'REJECTED') return <div className="report-rejected"><XCircle size={22} aria-hidden="true" /><div><strong>Report rejected</strong><p>This report has been marked rejected.</p></div></div>;
  const current = stages.findIndex((step) => step.status === status);
  if (current < 0) return <p className="report-muted">Progress is not available for this status.</p>;
  return <ol className="report-progress">{stages.map((step, index) => {
    const state = index < current ? 'complete' : index === current ? 'current' : 'future';
    return <li key={step.status} className={`progress-step ${state}`} aria-current={state === 'current' ? 'step' : undefined}>
      <span className={`progress-marker ${state === 'current' && changed ? 'status-just-changed' : ''}`} aria-hidden="true">{state === 'complete' ? <Check size={18} /> : state === 'current' ? <Circle size={12} fill="currentColor" /> : index + 1}</span>
      <span className="progress-copy"><strong>{step.label}</strong><span className="progress-state">{state === 'complete' ? 'Completed' : state === 'current' ? 'Current status' : 'Upcoming'}</span><span className="progress-desc">{step.description}</span></span>
    </li>;
  })}</ol>;
}
export function Activity({ history }: { history: ComplaintStatusHistory[] }) {
  const sorted = [...history].sort((a, b) => {
    const aTime = Date.parse(a.changedAt || ''); const bTime = Date.parse(b.changedAt || '');
    return (Number.isFinite(bTime) ? bTime : -Infinity) - (Number.isFinite(aTime) ? aTime : -Infinity);
  });
  return <section className="report-card report-activity"><h2>Activity</h2>{sorted.length ? <ol className="activity-list">{sorted.map((item) => <li key={item.id}><span className="activity-dot" aria-hidden="true" /><div><strong>{activityLabels[item.newStatus] || 'Report status updated'}</strong><p>{readableDate(item.changedAt)}</p></div></li>)}</ol> : <p className="report-muted">No activity has been recorded yet.</p>}</section>;
}
