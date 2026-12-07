
import { useState } from 'react';
import { supabase } from './lib/supabase';
import './Login.css';

function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleReset = async (event) => {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password
      });

      if (updateError) throw updateError;

      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Unable to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Reset Password</h1>
        <p>Create a new password for your OpportunityAI account.</p>

        {success ? (
          <>
            <p style={{ color: 'green' }}>
              Your password has been updated successfully!
            </p>
            <button
              type="button"
              onClick={() => {
                window.location.href = '/';
              }}
            >
              Go to Login
            </button>
          </>
        ) : (
          <form onSubmit={handleReset}>
            <label>New Password</label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter new password"
              minLength="6"
              required
            />

            <label>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Confirm new password"
              minLength="6"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>

            {error && (
              <p style={{ color: 'red', marginTop: '12px' }}>
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

export default ResetPassword;
