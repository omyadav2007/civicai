'use client';

import { authPath, reportPath } from '@/lib/report-navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Camera, MapPin, Sparkles, ClipboardCheck, TriangleAlert, Trash2, Droplets, Waves, Lightbulb, MessagesSquare, Check, Clock3, Circle, ArrowUpRight } from 'lucide-react';

const steps = [
  { icon: Camera, title: 'Describe the issue', text: 'Choose a category and describe what needs attention. Add a photo if you have one.' },
  { icon: MapPin, title: 'Add the location', text: 'Enter a street or landmark. You can also add a map pin.' },
  { icon: Sparkles, title: 'Submit your report', text: 'Send your report and get a reference number. CivicAI uses the issue category to assign a department.' },
  { icon: ClipboardCheck, title: 'Follow the updates', text: 'Open My reports to see the status of your report.' },
];
const categories = [
  { icon: TriangleAlert, category: 'ROAD_DAMAGE', title: 'Road damage', example: 'Potholes and broken paths' },
  { icon: Trash2, category: 'GARBAGE', title: 'Waste & garbage', example: 'Overflowing public bins' },
  { icon: Droplets, category: 'WATER_LEAKAGE', title: 'Water leakage', example: 'Leaking water pipes' },
  { icon: Waves, category: 'DRAINAGE', title: 'Drainage', example: 'Blocked street drains' },
  { icon: Lightbulb, category: 'STREETLIGHT', title: 'Streetlights', example: 'Lights that are not working' },
  { icon: MessagesSquare, category: 'OTHER', title: 'Something else', example: 'Another local concern' },
];

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const reportLink = (category?: string) => user || isLoading ? reportPath(category) : authPath('login', reportPath(category));
  const trackLink = user ? (user.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard') : isLoading ? '/dashboard' : authPath('login', '/dashboard');
  return (
    <div className="civic-home">
      <section className="home-hero">
        <div className="home-container hero-layout">
          <div className="hero-content motion-enter">
            <h1>A better city starts <span>with you.</span></h1>
            <p className="hero-lede">Report a neighborhood issue and follow its progress, all in one place.</p>
            <div className="hero-actions">
              <Link href={reportLink()} className="civic-button civic-button-primary">Report an issue</Link>
              <Link href={trackLink} className="civic-button civic-button-secondary">Track a report</Link>
            </div>
          </div>
          <div className="example-scene motion-enter motion-follow">
          <div className="report-example" aria-label="Illustrative example of a report and its progress">
            <div className="example-top"><span>Example report</span></div>
            <div className="example-body">
              <div className="example-heading"><div className="example-icon"><TriangleAlert size={25} aria-hidden="true" /></div><div><p className="example-category">ROAD DAMAGE</p><h2>Pothole near the park</h2><p>Example neighborhood location</p></div></div>
              <div className="example-status"><span><Clock3 size={16} aria-hidden="true" /> In progress</span></div>
              <div className="example-divider" />
              <p className="example-timeline-title">Report progress</p>
              <ol className="example-timeline"><li><span className="timeline-mark"><Check size={14} aria-hidden="true" /></span><div><strong>Submitted</strong><small>Report received</small></div></li><li aria-current="step"><span className="timeline-mark current"><Clock3 size={15} aria-hidden="true" /></span><div><strong>In progress</strong><small>Current stage</small></div></li><li className="timeline-future"><span className="timeline-mark"><Circle size={10} aria-hidden="true" /></span><div><strong>Resolved</strong><small>Pending</small></div></li></ol>
            </div>
          </div>
          </div>
        </div>
        <div className="hero-bottom-line" />
      </section>
      <section className="workflow-section" id="how-it-works">
        <div className="home-container workflow-layout"><div className="section-heading"><h2>How it works</h2><p>Four simple steps to share a problem and stay informed.</p></div><ol className="workflow-list">{steps.map((step) => <li className="workflow-step motion-reveal" key={step.title}><div className="step-icon"><step.icon size={22} aria-hidden="true" /></div><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol></div>
      </section>
      <section className="categories-section"><div className="home-container"><div className="categories-heading"><div><h2>What can you report?</h2></div><p>Choose a category to start your report.</p></div><div className="category-grid">{categories.map((category) => <Link className="category-card motion-reveal" href={reportLink(category.category)} key={category.title}><div className="category-card-top"><span className="category-icon"><category.icon size={23} aria-hidden="true" /></span><ArrowUpRight size={18} aria-hidden="true" /></div><h3>{category.title}</h3><p>{category.example}</p></Link>)}</div></div></section>
      <section className="home-cta"><div className="home-container"><div className="cta-inner motion-reveal"><div><h2>See it. Report it. Track it.</h2></div><Link href={reportLink()} className="civic-button civic-button-light">Report an issue</Link></div></div></section>
    </div>
  );
}
