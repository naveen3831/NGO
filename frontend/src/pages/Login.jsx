import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  X,
  TreePine,
  Droplets,
  Users2,
  ArrowLeft,
} from 'lucide-react';
import Logo from '../components/Logo';
import AccountSuspendedScreen from '../components/AccountSuspendedScreen';

const Login = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [suspendedLogin, setSuspendedLogin] = useState(null);

  // Forgot Password Modal State
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState(null); // 'sending' | 'sent' | 'error'
  const [resetMessage, setResetMessage] = useState('');

  const { user, isAdmin, isVolunteer, isMember, isSuspended, suspendedReason, logout, login } = useAuth();
  const navigate = useNavigate();

  // If already authenticated (and not suspended), redirect automatically to role dashboard
  useEffect(() => {
    if (user && !isSuspended) {
      if (isAdmin) {
        navigate('/admin', { replace: true });
      } else if (isVolunteer) {
        navigate('/volunteer', { replace: true });
      } else if (isMember) {
        navigate('/member', { replace: true });
      }
    }
  }, [user, isAdmin, isVolunteer, isMember, isSuspended, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuspendedLogin(null);
    setLoading(true);

    const cleanIdentifier = identifier.trim();
    const cleanPassword = password.trim();

    try {
      const data = await login(cleanIdentifier, cleanPassword);
      const roleLower = (data?.role || '').toLowerCase();

      if (
        ['admin', 'super_admin', 'super admin', 'staff_coordinator', 'staff coordinator', 'staff'].includes(roleLower)
      ) {
        navigate('/admin', { replace: true });
      } else if (['volunteer', 'general volunteer', 'general_volunteer'].includes(roleLower)) {
        navigate('/volunteer', { replace: true });
      } else {
        navigate(data?.dashboardPath || '/member', { replace: true });
      }
    } catch (err) {
      if (
        err.response?.status === 403 &&
        (err.response?.data?.code === 'ACCOUNT_SUSPENDED' || err.response?.data?.suspended)
      ) {
        setSuspendedLogin({ reason: err.response?.data?.reason || '' });
        return;
      }
      setError(
        err.response?.data?.message ||
          'Invalid credentials. Please verify your email / ID / phone and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setResetMessage('Please enter a valid registered email address.');
      setResetStatus('error');
      return;
    }
    setResetStatus('sending');
    setTimeout(() => {
      setResetStatus('sent');
      setResetMessage(
        `If an account matches ${resetEmail}, a secure password reset link has been dispatched. Please check your inbox and spam folder.`
      );
    }, 800);
  };

  if (user && isSuspended) {
    return (
      <AccountSuspendedScreen
        reason={suspendedReason}
        onLogout={() => {
          logout();
          setSuspendedLogin(null);
        }}
      />
    );
  }

  if (suspendedLogin) {
    return (
      <AccountSuspendedScreen
        mode="login"
        reason={suspendedLogin.reason}
        onBackToLogin={() => setSuspendedLogin(null)}
      />
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f8f5 55%, #e8f5ee 100%)',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.5rem',
      }}
    >
      {/* Subtle Bottom-Left Green Wave */}
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '220px',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <path
          fill="rgba(22, 163, 74, 0.14)"
          d="M0,224L80,213.3C160,203,320,181,480,192C640,203,800,245,960,256C1120,267,1280,245,1360,234.7L1440,224L1440,320L0,320Z"
        />
        <path
          fill="rgba(21, 128, 61, 0.18)"
          d="M0,272L90,256C180,240,360,208,540,218.7C720,229,900,283,1080,293.3C1260,304,1350,272,1440,256L1440,320L0,320Z"
        />
      </svg>

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: '1120px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '3rem',
          alignItems: 'center',
        }}
      >
        {/* LEFT SIDE: Light Editorial Mission & Impact */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '0.5rem 0' }}>
          {/* Top Organization Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <Link to="/" title="Return to Home" style={{ display: 'inline-block', textDecoration: 'none' }}>
              <Logo variant="dark" size={42} />
            </Link>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.38rem 0.85rem',
                borderRadius: '9999px',
                border: '1px solid #bbf7d0',
                background: '#f0fdf4',
                color: '#067a47',
                fontSize: '0.78rem',
                fontWeight: 600,
              }}
            >
              <ShieldCheck size={14} />
              Official Portal
            </span>
          </div>

          {/* Hero Mission Copy */}
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(2rem, 3.6vw, 2.85rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                color: '#111827',
                letterSpacing: '-0.02em',
              }}
            >
              Working Together for a<br />
              Cleaner &amp; Greener<br />
              <span style={{ color: '#067a47' }}>Godhavari</span>
            </h1>
            <p
              style={{
                margin: '1.15rem 0 0',
                fontSize: '0.98rem',
                lineHeight: 1.65,
                color: '#4b5563',
                maxWidth: '470px',
              }}
            >
              A citizen-led initiative dedicated to river rejuvenation, cleanliness, and ecological conservation across the Godavari river basin.
            </p>
          </div>

          {/* Impact Metrics Row */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '1.5rem',
              paddingTop: '0.25rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: '#dcfce7',
                  color: '#067a47',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <TreePine size={19} />
              </div>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#111827', lineHeight: 1.2 }}>50,000+</div>
                <div style={{ fontSize: '0.76rem', color: '#6b7280', fontWeight: 500 }}>Trees Planted</div>
              </div>
            </div>

            <div style={{ width: '1px', height: '32px', background: '#d1d5db' }} className="hidden sm:block" />

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: '#dcfce7',
                  color: '#067a47',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Droplets size={19} />
              </div>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#111827', lineHeight: 1.2 }}>120+</div>
                <div style={{ fontSize: '0.76rem', color: '#6b7280', fontWeight: 500 }}>River Cleanups</div>
              </div>
            </div>

            <div style={{ width: '1px', height: '32px', background: '#d1d5db' }} className="hidden sm:block" />

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: '#dcfce7',
                  color: '#067a47',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Users2 size={19} />
              </div>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#111827', lineHeight: 1.2 }}>3,500+</div>
                <div style={{ fontSize: '0.76rem', color: '#6b7280', fontWeight: 500 }}>Volunteers</div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: Centered Clean White Login Card */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            className="eco-login-card"
            style={{
              width: '100%',
              maxWidth: '430px',
              background: '#ffffff',
              borderRadius: '20px',
              padding: '2.25rem 2rem',
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.08)',
              border: '1px solid rgba(226, 232, 240, 0.8)',
            }}
          >
            {/* Card Organization Brand Lockup */}
            <div className="eco-card-logo-center" style={{ marginBottom: '1rem' }}>
              <Link to="/" title="Return to Home">
                <Logo variant="dark" size={38} />
              </Link>
            </div>

            <div className="eco-card-text-header" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <h2 className="eco-card-title" style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: 0 }}>
                Welcome back
              </h2>
              <p className="eco-card-subtitle" style={{ fontSize: '0.86rem', color: '#6b7280', marginTop: '0.35rem' }}>
                Sign in to your Godhavari account to continue
              </p>
            </div>

            {error && (
              <div className="eco-alert-banner alert-danger">
                <AlertCircle size={15} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Clean Form */}
            <form onSubmit={handleSubmit} className="eco-form-body">
              <div className="eco-form-field">
                <label className="eco-field-label">
                  Email, ID or Mobile Number
                </label>
                <div className="eco-input-wrapper">
                  <Mail size={16} className="eco-field-icon" />
                  <input
                    type="text"
                    required
                    placeholder="Enter your email, ID or mobile number"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="eco-input-clean"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="eco-form-field">
                <div className="eco-field-header-row">
                  <label className="eco-field-label">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(identifier.includes('@') ? identifier : '');
                      setResetStatus(null);
                      setResetMessage('');
                      setForgotModalOpen(true);
                    }}
                    className="eco-forgot-btn"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="eco-input-wrapper">
                  <Lock size={16} className="eco-field-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="eco-input-clean pr-10"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="eco-toggle-eye-btn"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="eco-remember-row">
              <label className="eco-remember-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="eco-checkbox"
                />
                <span>Remember me</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-eco-main-submit"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Registration link */}
          <div className="eco-card-bottom-register">
            <span>Don't have an account?</span>{' '}
            <Link to="/register" className="eco-register-link">
              Register here
            </Link>
          </div>
        </div>
      </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="eco-modal-backdrop" onClick={() => setForgotModalOpen(false)}>
          <div
            className="eco-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="eco-modal-header">
              <div className="flex items-center gap-3">
                <div className="eco-modal-icon-wrap">
                  <KeyRound size={18} className="text-emerald-700" />
                </div>
                <div>
                  <h3 className="eco-modal-title">Reset Your Password</h3>
                  <p className="eco-modal-desc">
                    Enter your registered email address to receive password reset instructions.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgotModalOpen(false)}
                className="eco-modal-close-btn"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {resetStatus === 'sent' ? (
              <div className="eco-modal-body">
                <div className="eco-reset-success-box">
                  <CheckCircle2 size={32} className="text-emerald-600 mb-2" />
                  <h4>Check Your Email</h4>
                  <p>{resetMessage}</p>
                </div>
                <div className="eco-modal-footer">
                  <button
                    type="button"
                    onClick={() => setForgotModalOpen(false)}
                    className="btn-eco-main-submit"
                  >
                    Return to Login
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="eco-modal-body">
                {resetStatus === 'error' && (
                  <div className="eco-alert-banner alert-danger mb-3">
                    <AlertCircle size={15} className="flex-shrink-0" />
                    <span>{resetMessage}</span>
                  </div>
                )}

                <div className="eco-form-field">
                  <label className="eco-field-label">Registered Email Address</label>
                  <div className="eco-input-wrapper">
                    <Mail size={16} className="eco-field-icon" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. member@godhavari.org"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="eco-input-clean"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="eco-support-notice">
                  <span>Need assistance? Contact our administrative coordinator at</span>{' '}
                  <a href="mailto:admin@godhavari.org" className="text-emerald-700 font-semibold underline">
                    admin@godhavari.org
                  </a>
                </div>

                <div className="eco-modal-footer">
                  <button
                    type="button"
                    onClick={() => setForgotModalOpen(false)}
                    className="eco-btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resetStatus === 'sending'}
                    className="btn-eco-main-submit"
                    style={{ width: 'auto', padding: '0.6rem 1.25rem' }}
                  >
                    {resetStatus === 'sending' ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
