import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';

const emptySignup = {
  name: '',
  email: '',
  phone: '',
  organization: '',
  password: '',
  dateOfBirth: '',
  fatherName: '',
  motherName: '',
  birthPlace: '',
};

const emptyRecovery = {
  identifier: '',
  dateOfBirth: '',
  fatherName: '',
  motherName: '',
  birthPlace: '',
  newPassword: '',
};

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login, register, refresh } = useAuth();
  const from = location.state?.from || '/';

  const [mode, setMode] = useState('signin');
  const [signin, setSignin] = useState({ identifier: '', password: '' });
  const [signup, setSignup] = useState(emptySignup);
  const [recovery, setRecovery] = useState(emptyRecovery);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, from, navigate]);

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setInfo('');
    setShowPassword(false);
  };

  const handleSignin = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(signin.identifier, signin.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(signup);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecover = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const data = await api.post('/auth/recover', recovery);
      await refresh();
      setInfo(data.message || 'Password updated successfully.');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      if (err.data?.code === 'account_deleted') {
        setRecovery(emptyRecovery);
      }
    } finally {
      setBusy(false);
    }
  };

  const updateSignup = (field, value) => setSignup((current) => ({ ...current, [field]: value }));
  const updateRecovery = (field, value) => setRecovery((current) => ({ ...current, [field]: value }));

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <div className="auth-visual-head">
          <span className="brand-mark auth-mark">
            <img src="/logo.png" alt="Kinetik Code logo" />
          </span>
          <span>
            <strong>Kinetik Code</strong>
            <small>Volunteer operations</small>
          </span>
        </div>

        <div className="auth-visual-copy">
          <span className="agent-chip">
            <span className="agent-pulse" />
            verified access / password secured
          </span>
          <h1>
            Coordinate <em>good work</em> without the busywork.
          </h1>
          <p>
            One workspace for publishing opportunities, matching volunteers, tracking attendance
            and issuing service certificates.
          </p>
          <ul className="auth-points">
            <li>
              <ShieldCheck size={17} />
              Admin-only publishing and duty assignment.
            </li>
            <li>
              <CalendarCheck2 size={17} />
              Volunteers apply, track shifts and see logged hours.
            </li>
            <li>
              <Sparkles size={17} />
              Password recovery with your security answers.
            </li>
          </ul>
        </div>

        <div className="auth-orbit" aria-hidden="true">
          <span className="orbit-ring" />
          <span className="orbit-ring inner" />
          <div className="orbit-core">
            <ShieldCheck size={22} />
            <strong>ACCESS</strong>
            <small>secure</small>
          </div>
          <span className="orbit-chip admin">ADMIN</span>
          <span className="orbit-chip volunteer">VOLUNTEER</span>
          <span className="orbit-chip session">SESSION</span>
        </div>

        <div className="auth-visual-foot">
          <span>
            <CheckCircle2 size={13} />
            Role-based access
          </span>
          <span>
            <ShieldCheck size={13} />
            HttpOnly sessions
          </span>
          <span>
            <Smartphone size={13} />
            Email or phone sign-in
          </span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          {mode === 'recover' ? (
            <>
              <button type="button" className="auth-back" onClick={() => switchMode('signin')}>
                <ArrowLeft size={14} />
                Back to sign in
              </button>
              <span className="auth-step-icon">
                <KeyRound size={22} />
              </span>
              <h2>Reset password</h2>
              <p className="auth-subtitle">
                Answer your security questions to set a new password. You get 2 attempts.
              </p>

              <form className="auth-form" onSubmit={handleRecover}>
                <div className="field">
                  <label htmlFor="recover-id">Email or phone number</label>
                  <div className="input-icon">
                    <Mail size={16} />
                    <input id="recover-id" value={recovery.identifier} onChange={(e) => updateRecovery('identifier', e.target.value)} placeholder="you@example.com or +91..." required />
                  </div>
                </div>
                <div className="form-grid two">
                  <div className="field">
                    <label htmlFor="recover-dob">Date of birth</label>
                    <div className="input-icon">
                      <CalendarDays size={16} />
                      <input id="recover-dob" type="date" value={recovery.dateOfBirth} onChange={(e) => updateRecovery('dateOfBirth', e.target.value)} required />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="recover-birthplace">Birth place</label>
                    <div className="input-icon">
                      <MapPin size={16} />
                      <input id="recover-birthplace" value={recovery.birthPlace} onChange={(e) => updateRecovery('birthPlace', e.target.value)} placeholder="Your birth place" required />
                    </div>
                  </div>
                </div>
                <div className="form-grid two">
                  <div className="field">
                    <label htmlFor="recover-father">Father name</label>
                    <div className="input-icon">
                      <UserRound size={16} />
                      <input id="recover-father" value={recovery.fatherName} onChange={(e) => updateRecovery('fatherName', e.target.value)} placeholder="Father name" required />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="recover-mother">Mother name</label>
                    <div className="input-icon">
                      <Users size={16} />
                      <input id="recover-mother" value={recovery.motherName} onChange={(e) => updateRecovery('motherName', e.target.value)} placeholder="Mother name" required />
                    </div>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="recover-password">New password</label>
                  <div className="input-icon">
                    <Lock size={16} />
                    <input id="recover-password" type={showPassword ? 'text' : 'password'} value={recovery.newPassword} onChange={(e) => updateRecovery('newPassword', e.target.value)} placeholder="At least 8 characters" minLength={8} required />
                    <button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {info ? <div className="auth-alert info">{info}</div> : null}
                {error ? <div className="auth-alert error">{error}</div> : null}

                <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
                  {busy ? <Loader2 size={16} className="spin" /> : null}
                  Verify & change password
                  {!busy ? <ArrowRight size={16} /> : null}
                </button>
                <p className="auth-hint" style={{ marginTop: 10 }}>
                  Warning: if answers are wrong 2 times, this account will be deleted and you must create a new account.
                </p>
              </form>
            </>
          ) : (
            <>
              <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
                <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'active' : ''} onClick={() => switchMode('signin')}>
                  Sign in
                </button>
                <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>
                  Create account
                </button>
              </div>

              {mode === 'signin' ? (
                <>
                  <h2>Welcome back</h2>
                  <p className="auth-subtitle">Sign in with your email or phone number and password.</p>
                  <form className="auth-form" onSubmit={handleSignin}>
                    <div className="field">
                      <label htmlFor="signin-identifier">Email or phone number</label>
                      <div className="input-icon">
                        <Mail size={16} />
                        <input id="signin-identifier" type="text" autoComplete="username" value={signin.identifier} onChange={(e) => setSignin((c) => ({ ...c, identifier: e.target.value }))} placeholder="you@example.com or +91 98450 12345" required />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="signin-password">Password</label>
                      <div className="input-icon">
                        <Lock size={16} />
                        <input id="signin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={signin.password} onChange={(e) => setSignin((c) => ({ ...c, password: e.target.value }))} placeholder="Your password" required />
                        <button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    {error ? <div className="auth-alert error">{error}</div> : null}

                    <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
                      {busy ? <Loader2 size={16} className="spin" /> : null}
                      Sign in
                      {!busy ? <ArrowRight size={16} /> : null}
                    </button>
                    <button type="button" className="text-link auth-resend" onClick={() => switchMode('recover')}>
                      Forgot password?
                    </button>
                  </form>
                  <p className="auth-hint">Admin accounts are provisioned by your organisation.</p>
                </>
              ) : (
                <>
                  <h2>Join the network</h2>
                  <p className="auth-subtitle">Create a volunteer account and set security answers for password recovery.</p>
                  <form className="auth-form" onSubmit={handleSignup}>
                    <div className="field">
                      <label htmlFor="signup-name">Full name</label>
                      <div className="input-icon">
                        <UserRound size={16} />
                        <input id="signup-name" value={signup.name} onChange={(e) => updateSignup('name', e.target.value)} placeholder="e.g. Aisha Patel" autoComplete="name" required maxLength={80} />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="signup-email">Email address</label>
                      <div className="input-icon">
                        <Mail size={16} />
                        <input id="signup-email" type="email" value={signup.email} onChange={(e) => updateSignup('email', e.target.value)} placeholder="you@example.com" autoComplete="email" required />
                      </div>
                    </div>

                    <div className="form-grid two">
                      <div className="field">
                        <label htmlFor="signup-phone">Mobile number</label>
                        <div className="input-icon">
                          <Smartphone size={16} />
                          <input id="signup-phone" value={signup.phone} onChange={(e) => updateSignup('phone', e.target.value)} placeholder="+91 98450 12345" autoComplete="tel" required />
                        </div>
                      </div>
                      <div className="field">
                        <label htmlFor="signup-org">College / organisation</label>
                        <div className="input-icon">
                          <Building2 size={16} />
                          <input id="signup-org" value={signup.organization} onChange={(e) => updateSignup('organization', e.target.value)} placeholder="e.g. RV College" autoComplete="organization" maxLength={120} />
                        </div>
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="signup-password">Password</label>
                      <div className="input-icon">
                        <Lock size={16} />
                        <input id="signup-password" type={showPassword ? 'text' : 'password'} value={signup.password} onChange={(e) => updateSignup('password', e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
                        <button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="field">
                      <span className="label-text">Security questions (for password recovery)</span>
                    </div>
                    <div className="form-grid two">
                      <div className="field">
                        <label htmlFor="signup-dob">Date of birth</label>
                        <div className="input-icon">
                          <CalendarDays size={16} />
                          <input id="signup-dob" type="date" value={signup.dateOfBirth} onChange={(e) => updateSignup('dateOfBirth', e.target.value)} required />
                        </div>
                      </div>
                      <div className="field">
                        <label htmlFor="signup-birthplace">Birth place</label>
                        <div className="input-icon">
                          <MapPin size={16} />
                          <input id="signup-birthplace" value={signup.birthPlace} onChange={(e) => updateSignup('birthPlace', e.target.value)} placeholder="Your birth place" required />
                        </div>
                      </div>
                    </div>
                    <div className="form-grid two">
                      <div className="field">
                        <label htmlFor="signup-father">Father name</label>
                        <div className="input-icon">
                          <UserRound size={16} />
                          <input id="signup-father" value={signup.fatherName} onChange={(e) => updateSignup('fatherName', e.target.value)} placeholder="Father name" required />
                        </div>
                      </div>
                      <div className="field">
                        <label htmlFor="signup-mother">Mother name</label>
                        <div className="input-icon">
                          <Users size={16} />
                          <input id="signup-mother" value={signup.motherName} onChange={(e) => updateSignup('motherName', e.target.value)} placeholder="Mother name" required />
                        </div>
                      </div>
                    </div>

                    <div className="auth-alert info" style={{ marginTop: 4 }}>
                      SCREEN SHOTE THE QUESTION AND ANSWER BECAUSE THEN LOSTE THE PASSWORD YOU NEED ELSE CREATE NEW ACCOUNT
                    </div>

                    {error ? <div className="auth-alert error">{error}</div> : null}

                    <button
                      type="submit"
                      className="btn btn-primary auth-submit"
                      disabled={busy}
                      title="SCREEN SHOTE THE QUESTION AND ANSWER BECAUSE THEN LOSTE THE PASSWORD YOU NEED ELSE CREATE NEW ACCOUNT"
                    >
                      {busy ? <Loader2 size={16} className="spin" /> : null}
                      Create account
                      {!busy ? <ArrowRight size={16} /> : null}
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </div>

        <p className="auth-footnote">
          Protected by hashed passwords and HttpOnly session cookies.
        </p>
      </section>
    </div>
  );
}
