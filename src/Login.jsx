
import { useState } from 'react';
import { supabase } from './lib/supabase';
import './Login.css';

function Login({ onClose, onSignup, onLogin }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    const formData = new FormData(event.currentTarget);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: formData.get('password')
        });

      if (loginError) throw loginError;

      onLogin(data.user);
    } catch (err) {
      setError(err.message || 'Unable to log in.');
    } finally {
      setLoading(false);
    }
  };

  const resendConfirmation = async () => {
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Please enter your email address first.');
      return;
    }

    setLoading(true);

    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: window.location.origin
        }
      });

      if (resendError) throw resendError;

      setMessage(
        'Confirmation email requested. Please check your inbox and spam folder.'
      );
    } catch (err) {
      setError(err.message || 'Unable to resend confirmation email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="auth-layout">

        <aside className="auth-visual-panel">
          <div className="auth-brand">
            <span className="auth-brand-icon">✦</span>
            <span>Opportunity<span>AI</span></span>
          </div>

          <div className="auth-visual-content">
            <span className="auth-eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
            <h2>
              Your potential.
              <br />
              Your next <span>opportunity.</span>
            </h2>
            <p>
              Discover opportunities that match your ambitions.
              Learn, grow and take the next step towards your future.
            </p>

            <div className="auth-feature-list">
              <div><span>✦</span> AI-powered recommendations</div>
              <div><span>✓</span> Opportunities matched to your skills</div>
              <div><span>↗</span> One place for your next big step</div>
            </div>
          </div>

          <div className="auth-visual-footer">
            Made for students. Built for possibilities.
          </div>

          <div className="auth-decoration auth-decoration-one" />
          <div className="auth-decoration auth-decoration-two" />
        </aside>

        <div className="login-card">
          <button
            type="button"
            className="close-login"
            onClick={onClose}
            aria-label="Close login"
          >
            ✕
          </button>

          <div className="auth-form-heading">
            <span className="auth-form-icon">✦</span>
            <span className="auth-form-label">WELCOME BACK</span>
            <h1>Sign in to your account</h1>
            <p>
              Pick up where you left off. Your next opportunity is waiting.
            </p>
          </div>

          <form onSubmit={handleLogin}>
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              name="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              minLength="6"
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in to OpportunityAI ↗'}
            </button>

            <button
              type="button"
              className="auth-secondary-action"
              onClick={resendConfirmation}
              disabled={loading}
            >
              Resend confirmation email
            </button>

            {error && (
              <p className="error-message" role="alert">{error}</p>
            )}

            {message && (
              <p className="success-message" role="status">{message}</p>
            )}
          </form>

          <div className="auth-divider">
            <span />
            <small>NEW TO OPPORTUNITYAI?</small>
            <span />
          </div>

          <p className="signup-text">
            Don't have an account?{' '}
            <button type="button" className="auth-text-button" onClick={onSignup}>
              Create an account
            </button>
          </p>

          <p className="auth-security-note">
            <span>🔒</span> Your account and profile stay secure.
          </p>
        </div>

      </div>
    </div>
  );
}

export default Login;
