'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Building2, ExternalLink, ImageOff, MapPin } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Complaint, ComplaintImage } from '@/types';
import { formatDepartment } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import PriorityBadge from '@/components/PriorityBadge';
import CategoryBadge from '@/components/CategoryBadge';
import { Activity, Progress, readableDate } from '@/components/ReportProgress';

function EvidencePhoto({ image, index }: { image: ComplaintImage; index: number }) {
  const [broken, setBroken] = useState(false);
  const src = api.getImageUrl(image.imageUrl);
  return <div className="evidence-item"><div className="evidence-image">{broken ? <div className="evidence-unavailable"><ImageOff size={24} aria-hidden="true" /><span>Photo unavailable</span></div> : <img src={src} alt={`Report evidence ${index + 1}`} onError={() => setBroken(true)} />}</div>{!broken && <a href={src} target="_blank" rel="noopener noreferrer" className="report-link">View full size <ExternalLink size={15} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>}</div>;
}
export default function ComplaintDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const id = params?.id as string;
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (!authLoading && !user) router.push('/login'); }, [user, authLoading, router]);
  useEffect(() => {
    if (!id || !user) return;
    let active = true;
    async function fetchComplaint() {
      try {
        setLoading(true); setError(null);
        const res: any = await api.get(`/api/complaints/${id}`);
        if (!active) return;
        if (res.success && res.data?.complaint) setComplaint(res.data.complaint);
        else setError(res.message || 'Complaint details not found.');
      } catch (err: any) { if (active) setError(err.message || 'Failed to retrieve complaint.'); }
      finally { if (active) setLoading(false); }
    }
    fetchComplaint();
    return () => { active = false; };
  }, [id, user]);
  if (authLoading || loading) return <div className="report-loading" role="status">Loading report…</div>;
  if (error || !complaint) return <div className="report-loading"><h1>Unable to load complaint</h1><p>{error || 'Record does not exist or you do not have permission.'}</p><Link className="report-link" href="/dashboard">Back to My Complaints</Link></div>;
  const { latitude: lat, longitude: lng, aiAnalysis: ai } = complaint;
  const validLocation = typeof lat === 'number' && Number.isFinite(lat) && Math.abs(lat) <= 90 && typeof lng === 'number' && Number.isFinite(lng) && Math.abs(lng) <= 180;
  const genuineAI = complaint.assignmentMethod === 'AI_AUTO' && (ai?.provider === 'gemini' || ai?.provider === 'gemini-vision') && (!ai?.processingStatus || ai.processingStatus === 'COMPLETED');
  const confidence = genuineAI && typeof ai?.categoryConfidence === 'number' && Number.isFinite(ai.categoryConfidence) && ai.categoryConfidence >= 0 && ai.categoryConfidence <= 1 ? Math.round(ai.categoryConfidence * 100) : null;
  const assignmentLabel = complaint.assignmentMethod === 'RULE_FALLBACK' ? 'Rule-based assignment' : complaint.assignmentMethod === 'AI_AUTO' ? 'AI-assisted assignment' : complaint.assignmentMethod === 'MANUAL' ? 'Assigned by an administrator' : null;
  const assigned = !!complaint.department && (complaint.department as string) !== 'UNASSIGNED';
  return <div className="particle-page report-page">
    <header className="report-header motion-enter"><Link href="/dashboard" className="report-back"><ArrowLeft size={17} aria-hidden="true" /> Back to My Complaints</Link><p className="report-kicker">Your report</p><h1>{complaint.title}</h1><div className="report-badges"><StatusBadge status={complaint.status} /><CategoryBadge category={complaint.category} /><PriorityBadge priority={complaint.priority} /></div></header>
    <div className="report-grid motion-grid">
      <section className="report-card report-progress-card"><div className="report-card-heading"><div><h2>Report progress</h2><p>Follow the current status of your report.</p></div></div><Progress status={complaint.status} /></section>
      <Activity history={complaint.statusHistory || []} />
      <section className="report-card report-assignment"><div className="report-side-heading"><h2>Assigned department</h2><Building2 size={19} aria-hidden="true" /></div><p className="department-name">{assigned ? formatDepartment(complaint.department) : 'Not assigned yet'}</p>{assigned && assignmentLabel && <p className="report-muted">{assignmentLabel}</p>}{assigned && confidence !== null && <p className="report-muted">Model confidence: {confidence}%</p>}{assigned && complaint.assignmentReason && <p className="assignment-reason">{complaint.assignmentReason}</p>}{user?.role === 'ADMIN' && (ai || complaint.assignmentMethod) && <details className="routing-details"><summary>Routing details</summary>{ai?.provider && <p>Provider: {ai.provider}</p>}{ai?.modelName && <p>Model: {ai.modelName}</p>}{ai?.processingStatus && <p>Processing status: {ai.processingStatus.replaceAll('_', ' ')}</p>}</details>}</section>
      <section className="report-card report-description"><h2>Description</h2><p>{complaint.description || 'No description provided.'}</p></section>
      <section className="report-card report-photos"><h2>Photo evidence <span>{complaint.images?.length || 0}</span></h2>{complaint.images?.length ? <div className="evidence-grid">{complaint.images.map((image, index) => <EvidencePhoto key={image.id} image={image} index={index} />)}</div> : <p className="report-muted">No photos were attached to this report.</p>}</section>
      <section className="report-card report-location"><div className="report-side-heading"><h2>Location</h2><MapPin size={19} aria-hidden="true" /></div><p className="location-address">{complaint.address?.trim() || 'No address provided.'}</p>{validLocation ? <><a className="report-link map-action" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`} target="_blank" rel="noopener noreferrer">Open in OpenStreetMap <ExternalLink size={15} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a><p className="coordinates">Coordinates: {lat}, {lng}</p></> : <p className="report-muted">Map coordinates are not available.</p>}</section>
      <section className="report-card report-details"><h2>Report details</h2><dl><div><dt>Report ID</dt><dd className="report-id">{complaint.id}</dd></div><div><dt>Reported</dt><dd>{readableDate(complaint.createdAt)}</dd></div><div><dt>Severity</dt><dd>{complaint.severity ? complaint.severity.toLowerCase().replace(/^\w/, c => c.toUpperCase()) : 'Not available'}</dd></div></dl></section>
    </div>
  </div>;
}
