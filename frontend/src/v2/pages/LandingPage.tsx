import { ArrowDownRight, ArrowRight, BadgeCheck, BarChart3, CalendarDays, Check, ChevronRight, CircleCheck, Globe, PlayCircle, QrCode, ShieldCheck, Sparkles, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useServices } from '../app/ServicesContext';
import { publicAccessConfig } from '../app/publicAccess';

const features = [
  { icon: CalendarDays, title: 'Event operations', description: 'Keep schedules, registration windows, capacity, and event status in one calm workspace.' },
  { icon: QrCode, title: 'Confident check-in', description: 'Give event teams a fast QR flow, with a clear manual fallback and duplicate protection.' },
  { icon: BadgeCheck, title: 'Certificates people trust', description: 'Issue digital certificates and let anyone verify them from a public link.' },
];

type AccessKind = 'demo' | 'live';

interface AccessCardProps {
  kind: AccessKind;
  title: string;
  description: string;
  note: string;
  href: string;
  sameOrigin: boolean;
}

function AccessCard({ kind, title, description, note, href, sameOrigin }: AccessCardProps) {
  const Icon = kind === 'demo' ? PlayCircle : Globe;
  const content = <><span className="access-card-icon"><Icon size={20} /></span><span className="access-card-copy"><strong>{title} <ArrowRight size={15} /></strong><span>{description}</span><small className="access-card-note">{note}</small></span></>;
  if (href) {
    const className = `access-card access-card-${kind}`;
    if (sameOrigin) return <Link to={href} className={className}>{content}</Link>;
    return <a href={href} className={className} target="_blank" rel="noopener noreferrer">{content}</a>;
  }
  return <div className={`access-card access-card-${kind} is-disabled`} aria-disabled="true">{content}</div>;
}

export function LandingPage() {
  const { mode } = useServices();
  const demoHref = mode === 'demo' ? '/demo/dashboard' : publicAccessConfig.demoUrl;
  const liveHref = mode === 'api' ? '/login' : publicAccessConfig.liveUrl;
  const demoSameOrigin = mode === 'demo';
  const liveSameOrigin = mode === 'api';

  const demoNote = mode === 'demo'
    ? 'You are in Demo Mode. No account required and no backend requests.'
    : publicAccessConfig.demoUrl
      ? 'Opens the interactive demo deployment.'
      : 'Demo URL will be added after deployment.';

  const liveNote = mode === 'api'
    ? 'You are in API Mode. Sign in with a demo account after it is provided and verified.'
    : publicAccessConfig.liveUrl
      ? 'Opens the live application connected to the Laravel API.'
      : 'Live application access is being prepared. Demo credentials will be shared after verification.';

  return <>
    <main>
      <section className="hero-section">
        <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> EVENT OPERATIONS, MADE CLEAR</div><h1>From the first signup<br />to the <span>final certificate.</span></h1><p>One thoughtful workspace for event teams to manage registrations, welcome attendees, and issue certificates worth keeping.</p><div className="hero-actions"><Link to="/demo/dashboard" className="button button-primary button-lg">Explore the workspace <ArrowRight size={17} /></Link><Link className="text-link" to="/events">Browse open events <ArrowDownRight size={16} /></Link></div><div className="hero-proof"><div className="proof-avatars"><span>AP</span><span>RP</span><span>NR</span></div><span>Designed for teams running events that matter</span></div></div>
        <div className="hero-visual" aria-label="EventCert dashboard product preview">
          <div className="preview-glow" />
          <div className="preview-window"><div className="preview-top"><span className="preview-brand"><span className="brand-mark"><BadgeCheck size={15} /></span> EventCert</span><span className="preview-chip">Workspace</span></div><div className="preview-body"><div className="preview-sidebar"><i /><i /><i /><i /></div><div className="preview-content"><div className="preview-heading"><div><small>MONDAY, DECEMBER 14, 2026</small><strong>Good morning, Alya</strong></div><span>+ New event</span></div><div className="preview-kpis"><div><small>Events</small><b>8</b><em>+2 this month</em></div><div><small>Participants</small><b>1,284</b><em>Across 8 events</em></div><div><small>Attendance</small><b>86%</b><em>+4.2% this month</em></div></div><div className="preview-chart"><div className="preview-chart-title"><b>Registration activity</b><span>Last 6 months�O,</span></div><div className="preview-bars">{[36, 52, 44, 70, 58, 86, 67, 100, 74, 88, 64, 94].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div><div className="preview-months"><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></div><div className="preview-event"><span className="event-date-tile"><b>10</b><small>APR</small></span><span><b>Nusantara Product Summit</b><small>Jakarta Convention Center A� 184 registered</small></span><span className="mini-status">Published</span></div></div></div></div>
          <div className="floating-note note-top"><span><CircleCheck size={16} /></span><div><b>Check-in complete</b><small>Attendance recorded</small></div></div>
          <div className="floating-note note-bottom"><span className="note-award"><BadgeCheck size={17} /></span><div><b>Certificate verified</b><small>Credential is authentic</small></div></div>
        </div>
        <a className="scroll-cue" href="#features">SCROLL TO EXPLORE <ChevronRight size={14} /></a>
      </section>

      <section className="trust-strip"><span>BUILT FOR THE DETAILS THAT MAKE AN EVENT FEEL EFFORTLESS</span><div><span><Check size={15} /> One workspace</span><span><Check size={15} /> Clear attendance</span><span><Check size={15} /> Verifiable credentials</span></div></section>

      <section id="access" className="access-section"><div className="section-heading"><div className="eyebrow">CHOOSE HOW TO EXPLORE</div><h2>Two ways to try EventCert.</h2><p>Use the interactive demo for a no-setup walkthrough, or open the live application for the full-stack Laravel and PostgreSQL experience.</p></div><div className="access-grid"><AccessCard kind="demo" title="Try Interactive Demo" description="Explore EventCert features through an interactive demo without creating an account." note={demoNote} href={demoHref} sameOrigin={demoSameOrigin} /><AccessCard kind="live" title="Explore Live Application" description="Experience the full-stack application powered by Laravel API and PostgreSQL." note={liveNote} href={liveHref} sameOrigin={liveSameOrigin} /></div></section>

      <section id="features" className="marketing-section feature-section"><div className="section-heading"><div className="eyebrow">ONE CONNECTED WORKFLOW</div><h2>Less admin behind the scenes.<br /><span>More room for the experience.</span></h2><p>Bring every important moment around your event into one considered workflow.</p></div><div className="feature-grid">{features.map(({ icon: Icon, title, description }, index) => <article className="feature-card" key={title}><div className={`feature-icon feature-icon-${index}`}><Icon size={21} /></div><span className="feature-index">0{index + 1}</span><h3>{title}</h3><p>{description}</p><Link to="/demo/dashboard">Explore in demo <ArrowRight size={14} /></Link></article>)}</div></section>

      <section id="how-it-works" className="workflow-section"><div className="workflow-copy"><div className="eyebrow">A BETTER EVENT JOURNEY</div><h2>Every handoff,<br />already thought through.</h2><p>EventCert keeps the practical work connected, from the moment someone registers to the moment their certificate is verified.</p><Link to="/demo/dashboard" className="text-link">Try each step yourself <ArrowRight size={15} /></Link></div><div className="workflow-steps"><div><span className="step-number">01</span><span className="step-icon"><CalendarDays size={18} /></span><span><b>Publish</b><small>Set the event details, capacity, and registration window.</small></span></div><div><span className="step-number">02</span><span className="step-icon"><UsersRound size={18} /></span><span><b>Welcome</b><small>Keep participant records clear and check attendees in.</small></span></div><div><span className="step-number">03</span><span className="step-icon"><BadgeCheck size={18} /></span><span><b>Recognize</b><small>Issue credentials that anyone can verify.</small></span></div></div></section>

      <section id="technology" className="tech-section"><div className="tech-copy"><div className="eyebrow">A REAL FULL-STACK PROJECT</div><h2>A polished demo.<br />A real local backend.</h2><p>The public preview runs entirely in your browser. The companion Laravel API is designed to run locally with PostgreSQL�?"no hosted backend required.</p><div className="tech-badges"><span>React + TypeScript</span><span>Laravel 12</span><span>PostgreSQL</span><span>Sanctum</span></div></div><div className="architecture-card"><div className="arch-heading"><span className="arch-dot" /> TWO MODES, ONE PRODUCT</div><div className="arch-row"><span className="arch-icon"><Sparkles size={17} /></span><span><b>Public demo</b><small>Mock services A� browser storage</small></span><span className="arch-status">AVAILABLE</span></div><div className="arch-divider" /><div className="arch-row"><span className="arch-icon arch-icon-blue"><ShieldCheck size={17} /></span><span><b>Local API</b><small>Laravel A� PostgreSQL A� private files</small></span><span className="arch-status arch-local">RUN LOCALLY</span></div><div className="arch-note"><BarChart3 size={15} /> Same typed service contracts power both experiences.</div></div></section>

      <section className="closing-cta"><div><span className="eyebrow">YOUR NEXT EVENT STARTS HERE</span><h2>See the whole journey<br />come together.</h2><p>Explore EventCert with fictional, resettable demo data.</p><Link to="/demo/dashboard" className="button button-white button-lg">Open interactive demo <ArrowRight size={17} /></Link></div><span className="cta-orbit orbit-one" /><span className="cta-orbit orbit-two" /><span className="cta-award"><BadgeCheck size={38} /></span></section>
    </main>
    <div className="demo-disclosure"><ShieldCheck size={17} /><span><strong>About this demo</strong> This interactive preview uses fictional data saved in your browser. No account or backend connection is required.</span><Link to="/demo/dashboard">Try it <ArrowRight size={14} /></Link></div>
  </>;
}
