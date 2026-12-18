import { ArrowRight, Award, CalendarDays } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { useServices } from '../app/ServicesContext';

export function PublicLayout() {
  const { mode } = useServices();
  return <div className="public-shell">
    <header className="marketing-nav">
      <Link to="/" className="brand-lockup"><span className="brand-mark"><Award size={19} /></span><span>eventcert</span></Link>
      <nav><Link to="/events">Events</Link><a href="/#features">Product</a><a href="/#how-it-works">How it works</a><Link to="/verify">Verify certificate</Link>{mode === 'api' && <Link to="/login">Masuk</Link>}</nav>
      <Link to="/demo/dashboard" className="button button-primary button-sm">Try the demo <ArrowRight size={15} /></Link>
    </header>
    <Outlet />
    <footer className="marketing-footer"><span><CalendarDays size={15} /> EventCert 2.0</span><span>Interactive portfolio demo Â· fictional data</span></footer>
  </div>;
}

