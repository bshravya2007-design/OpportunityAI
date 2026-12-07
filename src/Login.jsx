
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

      setMessage('Confirmation email requested. Please check your inbox and spam folder.');
    } catch (err) {
      setError(err.message || 'Unable to resend confirmation email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <button type="button" className="close-login" onClick={onClose}>
          ✕
        </button>

        <h1>Welcome Back!</h1>
        <p>Sign in to explore opportunities made for you.</p>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>
          <input
            type="email"
            name="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Enter your password"
            required
            minLength="6"
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Please wait...' : 'Login'}
          </button>

          <button
            type="button"
            onClick={resendConfirmation}
            disabled={loading}
            style={{ marginTop: '10px' }}
          >
            Resend confirmation email
          </button>

          {error && <p style={{ color: 'red' }}>{error}</p>}
          {message && <p style={{ color: 'green' }}>{message}</p>}
        </form>

        <p className="signup-text">
          Don't have an account?{' '}
          <a
            href="#"
            onClick={(event) => {
              event.preventDefault();
              onSignup();
            }}
          >
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
}

export default Login;
