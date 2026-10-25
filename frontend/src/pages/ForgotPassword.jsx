import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import './Auth.css';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown === 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const sendResetLink = async (e) => {
    if (e) e.preventDefault();
    if (cooldown > 0) return;

    setError('');
    try {
      await axios.post(`${API_URL}/api/auth/forgot-password`, { email });
      setSubmitted(true);
      setCooldown(30);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={sendResetLink}>
        <h2>Reset your password</h2>
        {error && <p className="auth-error">{error}</p>}
        {submitted ? (
          <>
            <p className="auth-success">
              If an account exists for {email}, a reset link has been sent. Check your inbox (and spam folder).
            </p>
            <button type="button" onClick={sendResetLink} disabled={cooldown > 0}>
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Email'}
            </button>
          </>
        ) : (
          <>
            <input type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <button type="submit">Send Reset Link</button>
          </>
        )}
      </form>
    </div>
  );
}

export default ForgotPassword;