import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Password reset requested for:', email);
    setIsSubmitted(true);
  };

  return (
    <div className="auth-card">
      <h2>Reset Password</h2>
      <p className="subtitle">
        Enter the email address associated with your account and we'll send you a link to reset your password.
      </p>

      {isSubmitted ? (
        <div className="success-message">
          <p>Check your email! We've sent a password reset link to <strong>{email}</strong>.</p>
          <Link to="/login" className="submit-btn" style={{ display: 'block', textAlign: 'center', textDecoration: 'none', marginTop: '16px' }}>
            Back to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>

          <button type="submit" className="submit-btn">Send Reset Link</button>
        </form>
      )}

      {!isSubmitted && (
        <p className="auth-footer">
          Remember your password? <Link to="/login">Sign in</Link>
        </p>
      )}
    </div>
  );
};

export default ForgotPassword;