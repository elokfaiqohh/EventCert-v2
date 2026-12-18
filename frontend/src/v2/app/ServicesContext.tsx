import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Navigate } from 'react-router-dom';
import { createServices, getAppMode, type AppMode } from '../services/createServices';
import { AuthError, type AppServices, type AuthUser, type DemoRole, type Organization } from '../types';
import { LoadingState } from '../components/DataState';

interface ServicesValue { services: AppServices; mode: AppMode }
interface WorkspaceValue {
  organization: Organization;
  organizations: Organization[];
  currentUser: AuthUser | null;
  role: DemoRole;
  setOrganizationId: (id: string) => void;
  setRole: (role: DemoRole) => void;
}

const ServicesContext = createContext<ServicesValue | null>(null);
const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function ServicesProvider({ children }: PropsWithChildren) {
  const [value, setValue] = useState<ServicesValue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mode = getAppMode();

  useEffect(() => {
    let cancelled = false;
    createServices(mode)
      .then((services) => { if (!cancelled) setValue({ services, mode }); })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Service aplikasi gagal dimuat.'); });
    return () => { cancelled = true; };
  }, [mode]);

  if (error) return <main className="app-shell"><div className="center-state"><h1>Mode aplikasi belum siap</h1><p>{error}</p><p>Untuk demo, gunakan VITE_APP_MODE=demo.</p></div></main>;
  if (!value) return <main className="app-shell"><LoadingState label="Menyiapkan workspace…" /></main>;
  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

const apiRoleFor = (user: AuthUser | null, organizationId: string): DemoRole => {
  if (user?.platformRole === 'super_admin') return 'org_admin';
  const membership = user?.organizations.find((organization) => organization.id === organizationId);
  return membership?.role === 'organizer' || membership?.role === 'staff' ? membership.role : 'org_admin';
};

export function WorkspaceProvider({ children }: PropsWithChildren) {
  const serviceValue = useContext(ServicesContext);
  const configuredMode = getAppMode();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState(() => {
    if (configuredMode !== 'demo') return '';
    try { return localStorage.getItem('eventcert.demo.organization') ?? 'org-nusantara'; } catch { return 'org-nusantara'; }
  });
  const [role, setRole] = useState<DemoRole>(() => {
    if (configuredMode !== 'demo') return 'org_admin';
    try { return (localStorage.getItem('eventcert.demo.role') as DemoRole) ?? 'org_admin'; } catch { return 'org_admin'; }
  });

  useEffect(() => {
    if (!serviceValue) return;
    let cancelled = false;
    setWorkspaceError(null);
    setUnauthorized(false);
    const load = async () => {
      let user: AuthUser | null = null;
      if (serviceValue.mode === 'api') {
        try {
          user = await serviceValue.services.auth.me();
        } catch (cause: unknown) {
          if (cancelled) return;
          setOrganizations([]);
          setCurrentUser(null);
          if (cause instanceof AuthError && cause.status === 401) { setUnauthorized(true); return; }
          setWorkspaceError(cause instanceof Error ? cause.message : 'Sesi pengguna gagal diperiksa.');
          return;
        }
        if (cancelled) return;
        setCurrentUser(user);
      }
      try {
        const items = await serviceValue.services.workspace.listOrganizations();
        if (cancelled) return;
        setOrganizations(items);
        if (serviceValue.mode === 'api') {
          const firstId = items[0]?.id ?? '';
          setOrganizationId(firstId);
          setRole(apiRoleFor(user, firstId));
        }
      } catch (cause: unknown) {
        if (cancelled) return;
        setOrganizations([]);
        if (cause instanceof AuthError && cause.status === 401) { setUnauthorized(true); return; }
        setWorkspaceError(cause instanceof Error ? cause.message : 'Organisasi gagal dimuat.');
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [serviceValue]);

  if (!serviceValue) return null;
  if (unauthorized && serviceValue.mode === 'api') return <Navigate to="/login" replace />;
  const organization = organizations.find((item) => item.id === organizationId) ?? organizations[0];
  if (!organization) return <main className="app-shell"><div className="center-state"><h1>{workspaceError ? 'Workspace gagal dimuat' : 'Workspace belum tersedia'}</h1><p>{workspaceError ?? 'Pastikan akun memiliki organisasi aktif.'}</p></div></main>;

  const chooseOrganization = (id: string) => {
    setOrganizationId(id);
    if (serviceValue.mode === 'demo') {
      try { localStorage.setItem('eventcert.demo.organization', id); } catch { /* session still works in memory */ }
    } else {
      setRole(apiRoleFor(currentUser, id));
    }
  };
  const chooseRole = (nextRole: DemoRole) => {
    if (serviceValue.mode !== 'demo') return;
    setRole(nextRole);
    try { localStorage.setItem('eventcert.demo.role', nextRole); } catch { /* session still works in memory */ }
  };

  return (
    <WorkspaceContext.Provider value={{ organization, organizations, currentUser, role, setOrganizationId: chooseOrganization, setRole: chooseRole }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useServices() {
  const value = useContext(ServicesContext);
  if (!value) throw new Error('useServices must be used inside ServicesProvider');
  return value;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return value;
}
