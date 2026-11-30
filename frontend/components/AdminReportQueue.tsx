import Link from 'next/link';
import { ArrowUpRight, MapPin } from 'lucide-react';
import CategoryBadge from '@/components/CategoryBadge';
import PriorityBadge from '@/components/PriorityBadge';
import StatusBadge from '@/components/StatusBadge';
import { formatDate, formatDepartment } from '@/lib/utils';
import type { Complaint } from '@/types';

export default function AdminReportQueue({ reports }: { reports: Complaint[] }) {
  return <ul className="admin-report-queue" aria-label="Report results">
    {reports.map(report => {
      const href = '/admin/complaints/' + report.id;
      const analysis = report.aiAnalysis;
      const duplicates = analysis?.duplicateCandidateIds?.length ?? 0;

      return <li className="admin-report-row" key={report.id}>
        <div className="admin-report-identity">
          <Link href={href} className="admin-report-title">{report.title}</Link>
          <p><MapPin size={14} aria-hidden="true" /><span>{report.address}</span></p>
          <p className="admin-report-reference">#{report.id.slice(0, 8).toUpperCase()} · {formatDate(report.createdAt)}</p>
        </div>
        <div className="admin-report-assignment">
          <div><CategoryBadge category={report.category} /></div>
          <p>{formatDepartment(report.department)}</p>
        </div>
        <div className="admin-report-badges">
          <StatusBadge status={report.status} size="sm" />
          <PriorityBadge priority={report.priority} />
        </div>
        <Link href={href} className="admin-report-action" aria-label={'Review ' + report.title}>
          Review <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
        <details className="admin-report-extra">
          <summary>Report metadata</summary>
          <dl>
            <div><dt>Reported by</dt><dd>{report.citizen?.name || 'Citizen'}{report.citizen?.email && <> · {report.citizen.email}</>}</dd></div>
            <div><dt>Severity</dt><dd>{report.severity ? report.severity.toLowerCase() : 'Pending'}</dd></div>
            {analysis && <div><dt>AI priority score</dt><dd>{analysis.priorityScore}/100{duplicates > 0 && <> · {duplicates} possible {duplicates === 1 ? 'duplicate' : 'duplicates'}</>}</dd></div>}
          </dl>
        </details>
      </li>;
    })}
  </ul>;
}
