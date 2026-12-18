import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, LogIn } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useServices } from '../app/ServicesContext';
import { Button } from '../components/Button';

export function LoginPage() {
  const { services, mode } = useServices();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(mode === 'api');

  useEffect(() => {
    if (mode !== 'api') return;
    let cancelled = false;
    services.auth.me()
      .then(() => { if (!cancelled) navigate('/demo/dashboard', { replace: true }); })
      .catch(() => { if (!cancelled) setCheckingSession(false); });
    return () => { cancelled = true; };
  }, [mode, services, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLocaleLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setError('Masukkan password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await services.auth.login(normalizedEmail, password);
      navigate('/demo/dashboard', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login gagal. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (mode !== 'api') {
    return <main className="public-content">
      <section className="panel" style={{ maxWidth: 480, margin: '40px auto', textAlign: 'center' }}>
        <h1>Mode demo tidak memerlukan login</h1>
        <p>Semua data demo berjalan di browser tanpa akun atau koneksi backend.</p>
        <Link className="button button-primary button-md" to="/demo/dashboard">Buka workspace demo</Link>
      </section>
    </main>;
  }

  return <main className="public-content">
    <Link className="back-link" to="/"><ArrowLeft size={15} /> Kembali ke beranda</Link>
    <div className="public-registration-layout">
      <section className="public-registration-intro">
        <div className="eyebrow">WORKSPACE API</div>
        <h1>Masuk ke<br />workspace Anda</h1>
        <p>Gunakan akun yang terhubung ke organisasi aktif. Sesi dikelola oleh Laravel Sanctum dan tidak disimpan di data demo browser.</p>
      </section>
      <form className="public-registration-form" onSubmit={submit} noValidate>
        <h2>Login organizer</h2>
        <p>Masukkan email dan password akun EventCert Anda.</p>
        {checkingSession ? <p>Memeriksa sesi aktif...</p> : <>
          <label>Email<input type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? 'login-error' : undefined} /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? 'login-error' : undefined} /></label>
          {error && <div id="login-error" className="public-form-error" role="alert">{error}</div>}
          <Button type="submit" size="md" disabled={submitting}>{submitting ? 'Memeriksa...' : 'Masuk ke workspace'} <LogIn size={16} /></Button>
        </>}
      </form>
    </div>
  </main>;
}
