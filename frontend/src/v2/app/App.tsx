import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ServicesProvider, WorkspaceProvider } from './ServicesContext';
import { ToastProvider } from '../components/Toast';
import { PublicLayout } from '../layouts/PublicLayout';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { LandingPage } from '../pages/LandingPage';
import { DashboardPage } from '../pages/DashboardPage';
import { EventsPage } from '../pages/EventsPage';
import { ParticipantsPage } from '../pages/ParticipantsPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { AttendancePage } from '../pages/AttendancePage';
import { CertificatesPage } from '../pages/CertificatesPage';
import { CertificateVerifyPage } from '../pages/CertificateVerifyPage';
import { LoginPage } from '../pages/LoginPage';
import { PublicEventsPage, PublicEventDetailPage, PublicRegistrationPage, RegistrationConfirmationPage } from '../pages/PublicRegistrationPages';

function WorkspaceRoute() { return <WorkspaceProvider><WorkspaceLayout /></WorkspaceProvider>; }

function RoutedApplication() {
  return <BrowserRouter>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/events" element={<PublicEventsPage />} />
        <Route path="/events/:slug" element={<PublicEventDetailPage />} />
        <Route path="/events/:slug/register" element={<PublicRegistrationPage />} />
        <Route path="/registration/confirmation/:registrationCode" element={<RegistrationConfirmationPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Route>
      <Route path="/verify" element={<CertificateVerifyPage />} />
      <Route path="/demo" element={<WorkspaceRoute />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="events/:eventId" element={<EventDetailPage />} />
        <Route path="events/:eventId/attendance" element={<AttendancePage />} />
        <Route path="participants" element={<ParticipantsPage />} />
        <Route path="certificates" element={<CertificatesPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>;
}

export function App() {
  return <ServicesProvider><ToastProvider><RoutedApplication /></ToastProvider></ServicesProvider>;
}
