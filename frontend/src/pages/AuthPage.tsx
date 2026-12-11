import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

/** Shared layout for the login and registration forms. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isLogin = mode === 'login';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      navigate((location.state as { from?: string } | null)?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Logo />
        <div className="relative z-10">
          <h1 className="text-6xl leading-[0.95] font-extrabold tracking-tight">Your next<br />front-row seat<br /><span className="text-flame">starts here.</span></h1>
          <p className="mt-6 max-w-sm text-paper/70">Concerts, conferences, sports and theatre — book in seconds, cancel any time before the show.</p>
        </div>
        <div className="flex gap-3 text-xs text-paper/60">
          {['Concerts', 'Conferences', 'Sports', 'Theatre'].map((c) => <span key={c} className="rounded-full border border-paper/20 px-3 py-1">{c}</span>)}
        </div>
        <div className="absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-flame/90 blur-3xl" aria-hidden />
      </aside>

      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden"><Logo /></div>
          <h2 className="text-4xl font-extrabold tracking-tight">{isLogin ? 'Welcome back' : 'Create account'}</h2>
          <p className="mt-2 text-sm text-ink-soft">
            {isLogin ? 'New here? ' : 'Already have an account? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-semibold text-ink underline decoration-flame decoration-2 underline-offset-4">
              {isLogin ? 'Create an account' : 'Log in'}
            </Link>
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {!isLogin && (
              <label className="block"><span className="label">Full name</span><input required autoComplete="name" className="field" value={name} onChange={(e) => setName(e.target.value)} /></label>
            )}
            <label className="block"><span className="label">Email</span><input required type="email" autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="block">
              <span className="label">Password</span>
              <input required type="password" minLength={isLogin ? 1 : 6} autoComplete={isLogin ? 'current-password' : 'new-password'} className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
              {!isLogin && <span className="mt-1 block text-xs text-ink-soft">At least 6 characters.</span>}
            </label>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button type="submit" className="btn-primary w-full py-3" disabled={loading}>{loading ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
          </form>

          {isLogin && (
            <div className="mt-8 rounded-2xl border border-dashed border-line p-4 text-xs text-ink-soft">
              <p className="font-semibold text-ink">Demo accounts (after <code className="font-mono">npm run seed</code>)</p>
              <p className="mt-1 font-mono">admin@ticketly.dev / Admin@123</p>
              <p className="font-mono">user@ticketly.dev / User@123</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
