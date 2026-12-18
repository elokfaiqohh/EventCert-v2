import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Award, CalendarDays, ChevronDown, Command, LayoutDashboard, LogOut, Menu, RotateCcw, Users, X } from 'lucide-react';
import { useWorkspace, useServices } from '../app/ServicesContext';
import { useToast } from '../components/Toast';
import type { DemoRole } from '../types';

const roleNames: Record<DemoRole, string> = { org_admin: 'Admin', organizer: 'Organizer', staff: 'Staff' };

export function WorkspaceLayout() {
  const { organization, organizations, currentUser, role, setOrganizationId, setRole } = useWorkspace();
  const { services, mode } = useServices();
  const { notify } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = location.pathname.includes('attendance') ? 'Attendance' : location.pathname.includes('/events/') ? 'Event details' : location.pathname.includes('events') ? 'Events' : location.pathname.includes('participants') ? 'Participants' : location.pathname.includes('certificates') ? 'Certificates' : 'Overview';

  const displayName = mode === 'api' ? (currentUser?.name ?? 'API User') : (role === 'staff' ? 'Nadia Rahman' : role === 'organizer' ? 'Raka Pratama' : 'Alya Putri');
  const displayInitials = mode === 'api'
    ? displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'AP'
    : (role === 'staff' ? 'NR' : role === 'organizer' ? 'RP' : 'AP');

  const handleExit = async () => {
    if (mode !== 'api') { navigate('/'); return; }
    try {
      await services.auth.logout();
      navigate('/login', { replace: true });
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'Logout gagal. Silakan coba lagi.', 'error');
    }
  };

  const resetDemo = async () => {
    if (mode !== 'demo') return;
    await services.demoActions?.reset();
    setOrganizationId('org-nusantara');
    setRole('org_admin');
    notify('Demo data dikembalikan ke kondisi awal.', 'info');
    navigate('/demo/dashboard');
    window.setTimeout(() => window.location.reload(), 350);
  };

  const sidebar = <>
    <div className="sidebar-brand"><span className="brand-mark"><Command size={18} /></span><span>eventcert</span><span className="version-label">2.0</span></div>
    <div className="workspace-label">WORKSPACE</div>
    <label className="workspace-select-wrap"><span className="sr-only">Pilih organisasi</span><select value={organization.id} onChange={(event) => setOrganizationId(event.target.value)} aria-label="Pilih organisasi">
      {organizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select><ChevronDown size={15} /></label>
    <div className="workspace-mini"><span className="avatar avatar-org" style={{ background: `${organization.accent}18`, color: organization.accent }}>{organization.initials}</span><span><strong>{organization.name}</strong><small>{mode === 'demo' ? 'Demo workspace' : 'Local API workspace'}</small></span></div>
    <div className="sidebar-section-label">WORKSPACE</div>
    <nav className="side-nav" aria-label="Workspace navigation">
      <NavLink to="/demo/dashboard" onClick={() => setMobileOpen(false)}><LayoutDashboard size={17} /> Overview</NavLink>
      <NavLink to="/demo/events" onClick={() => setMobileOpen(false)}><CalendarDays size={17} /> Events</NavLink>
      <NavLink to="/demo/participants" onClick={() => setMobileOpen(false)}><Users size={17} /> Participants</NavLink>
      <NavLink to="/demo/certificates" onClick={() => setMobileOpen(false)}><Award size={17} /> Certificates</NavLink>
    </nav>
    <div className="sidebar-bottom">
      {mode === 'demo' && <><div className="sidebar-section-label">DEMO CONTROLS</div>
      <label className="switcher-label">Preview role<select value={role} onChange={(event) => setRole(event.target.value as DemoRole)} aria-label="Pilih demo role">
        <option value="org_admin">Organization Admin</option><option value="organizer">Event Organizer</option><option value="staff">Event Staff</option>
      </select></label></>}
      <div className="profile-card"><span className="avatar avatar-user">{displayInitials}</span><span className="profile-copy"><strong>{displayName}</strong><small>{mode === 'demo' ? `${roleNames[role]} - Demo` : `${roleNames[role]} - API`}</small></span><button title={mode === 'api' ? 'Keluar dari sesi API' : 'Kembali ke landing page'} className="profile-exit" onClick={() => { void handleExit(); }}><LogOut size={16} /></button></div>
    </div>
  </>;

  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" aria-label="Tutup navigasi" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <button className="mobile-close icon-button" onClick={() => setMobileOpen(false)} aria-label="Tutup menu"><X size={18} /></button>
      {sidebar}
    </aside>
    <div className="workspace-main">
      <div className="demo-banner"><span><Activity size={15} /> {mode === 'demo' ? 'Interactive demo' : 'Local API mode'}</span><span>{mode === 'demo' ? 'Data fiktif Â· tersimpan di browser ini' : 'Terhubung ke Laravel lokal Â· data backend'}</span>{mode === 'demo' && <button onClick={resetDemo}><RotateCcw size={13} /> Reset data</button>}</div>
      <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setMobileOpen(true)} aria-label="Buka navigasi"><Menu size={20} /></button><div className="breadcrumbs"><span>Workspace</span><span>/</span><strong>{pageTitle}</strong></div><div className="topbar-actions"><span className={`mode-pill mode-${mode}`}>{mode === 'demo' ? 'DEMO MODE' : 'API MODE'}</span><span className="topbar-avatar">{displayInitials.slice(0, 1)}</span></div></header>
      <main className="workspace-content"><Outlet /></main>
      <footer className="workspace-footer">EventCert 2.0 <span>Portfolio demonstration Â· not connected to a hosted backend</span></footer>
    </div>
  </div>;
}


