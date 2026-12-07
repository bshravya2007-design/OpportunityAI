
import { useState } from 'react';
import { supabase } from './lib/supabase';
import './Login.css';

function Signup({ onClose, onProfile }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSignup = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    const formData = new FormData(event.currentTarget);
    const fullName = formData.get('fullName').trim();
    const email = formData.get('email').trim();
    const password = formData.get('password');

    try {
      const { data, error: signupError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: window.location.origin
        }
      });

      if (signupError) throw signupError;

      if (data.session) {
        onProfile(data.user);
      } else {
        setMessage(
          'Your account has been created! Please check your email to confirm your account, then log in.'
        );
      }
    } catch (err) {
      setError(err.message || 'Unable to create your account.');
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
            <span className="auth-eyebrow">YOUR JOURNEY BEGINS HERE</span>

            <h2>
              Dream bigger.
              <br />
              <span>Discover more.</span>
            </h2>

            <p>
              Build your student profile, discover exciting opportunities
              and let AI help you find the possibilities that fit you.
            </p>

            <div className="auth-feature-list">
              <div><span>✦</span> Personalized opportunity discovery</div>
              <div><span>✓</span> Recommendations based on your skills</div>
              <div><span>↗</span> Your future, one step at a time</div>
            </div>
          </div>

          <div className="auth-visual-footer">
            Made for students. Built for possibilities.
          </div>

          <div className="auth-decoration auth-decoration-one" />
          <div className="auth-decoration auth-decoration-two" />
        </aside>

        <div className="login-card signup-card">
          <button
            type="button"
            className="close-login"
            onClick={onClose}
            aria-label="Close signup"
          >
            ✕
          </button>

          <div className="auth-form-heading">
            <span className="auth-form-icon">✦</span>
            <span className="auth-form-label">GET STARTED FOR FREE</span>
            <h1>Create your account</h1>
            <p>
              Join OpportunityAI and start discovering opportunities
              designed around your potential.
            </p>
          </div>

          <form onSubmit={handleSignup}>
            <label htmlFor="signup-name">Full name</label>
            <input
              id="signup-name"
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              autoComplete="name"
              required
            />

            <label htmlFor="signup-email">Email address</label>
            <input
              id="signup-email"
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <label htmlFor="signup-password">Create password</label>
            <input
              id="signup-password"
              type="password"
              name="password"
              placeholder="At least 6 characters"
              autoComplete="new-password"
              minLength="6"
              required
            />

            <p className="auth-password-hint">
              Use at least 6 characters for your password.
            </p>

            <button type="submit" disabled={loading}>
              {loading ? 'Creating your account...' : 'Create my account ↗'}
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
            <small>ALREADY A MEMBER?</small>
            <span />
          </div>

          <p className="signup-text">
            Already have an account?{' '}
            <button
              type="button"
              className="auth-text-button"
              onClick={onClose}
            >
              Back to login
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

export default Signup;
