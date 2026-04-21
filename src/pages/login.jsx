import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // ── Input handler ────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setError(''); // clear error on typing
    setFormData((prevState) => ({
      ...prevState,
      [name]: value
    }));
  };

  // ── Submit → POST /api/login/ ────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      // ── Handle backend errors ──────────────────────────────────────────
      if (!response.ok) {
        setError(data.error || 'Login failed. Please try again.');
        return;
      }

      // ── Store JWT tokens ───────────────────────────────────────────────
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);

      // ── Store basic user info (optional) ──────────────────────────────
      localStorage.setItem('user', JSON.stringify(data.user));

      // ── Redirect to dashboard ──────────────────────────────────────────
      navigate('/dashboard');

    } catch (err) {
      // Network / server unreachable
      setError('Unable to connect to server. Please try again later.');

    } finally {
      setLoading(false);
    }
  };

  // ── UI ───────────────────────────────────────────────────────────────────
  return (
    <div className="auth-card">
      <h2>Welcome Back</h2>
      <p className="subtitle">Please enter your username and password.</p>

      {/* Error Banner */}
      {error && (
        <div className="error-banner">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form">

        {/* Username */}
        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            name="username"
            value={formData.username}
            onChange={handleChange}
            placeholder="Enter your username"
            autoComplete="username"
            required
            disabled={loading}
          />
        </div>

        {/* Password */}
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            disabled={loading}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
            <Link to="/forgot-password" className="forgot-link">
              Forgot Password?
            </Link>
          </div>
        </div>

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

      </form>

      <p className="auth-footer">
        Contact admin if you don't have an account.
      </p>
    </div>
  );
};

export default Login;