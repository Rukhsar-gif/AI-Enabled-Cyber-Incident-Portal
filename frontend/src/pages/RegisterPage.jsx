
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, UserPlus, UserCheck } from 'lucide-react';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    fullName: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Public registration always creates a regular User account.
      // Analyst / Admin rights are granted later by an administrator.
      if (formData.password.length < 8 || !/[A-Za-z]/.test(formData.password) || !/\d/.test(formData.password)) {
        setError('Password must be at least 8 characters and include a letter and a number.');
        setLoading(false);
        return;
      }

      await register({
        ...formData,
        role: 'USER',
      });

      navigate('/');
    } catch (err) {
      if (err.response?.data?.fieldErrors) {
        setError(
          Object.values(err.response.data.fieldErrors).join('. ')
        );
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(`${err.message}. Check backend connection.`);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div
        className="auth-card animate-scale-in"
        style={{ maxWidth: '440px' }}
      >
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <Shield size={24} />
          </div>

          <h2
            style={{
              fontSize: '1.15rem',
              textAlign: 'center',
            }}
          >
            AI-Enabled Cyber Incident & Safety Portal for Defence
          </h2>
        </div>

        <h1 className="auth-title">Create Account</h1>

        <p className="auth-subtitle">
          Create an account to report and track cyber incidents
        </p>

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Public registration is restricted to SOC Analysts */}
          <div
            className="form-group"
            style={{
              marginBottom: 'var(--space-4)',
              padding: '14px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              background: 'rgba(59, 130, 246, 0.08)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div style={{ color: '#60a5fa' }}>
              <UserCheck size={24} />
            </div>

            <div>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: '14px',
                  color: '#fff',
                }}
              >
                User Account
              </div>

              <div
                style={{
                  fontSize: '11px',
                  color: 'var(--color-text-muted)',
                  marginTop: '3px',
                }}
              >
                Report incidents and follow their progress. Analyst and admin access is granted by an administrator.
              </div>
            </div>
          </div>

          <div className="form-group">
            <label
              className="form-label"
              htmlFor="reg-fullname"
            >
              Full Name
            </label>

            <input
              id="reg-fullname"
              type="text"
              name="fullName"
              className="form-input"
              placeholder="Your full name"
              value={formData.fullName}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label
              className="form-label"
              htmlFor="reg-username"
            >
              Username
            </label>

            <input
              id="reg-username"
              type="text"
              name="username"
              className="form-input"
              placeholder="Choose a username"
              value={formData.username}
              onChange={handleChange}
              required
              minLength={3}
              maxLength={50}
              autoFocus
            />

            <span
              style={{
                fontSize: '11px',
                color: 'var(--color-text-muted)',
                display: 'block',
                marginTop: '4px',
              }}
            >
              Must be between 3 and 50 characters
            </span>
          </div>

          <div className="form-group">
            <label
              className="form-label"
              htmlFor="reg-email"
            >
              Email
            </label>

            <input
              id="reg-email"
              type="email"
              name="email"
              className="form-input"
              placeholder="your@email.com"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label
              className="form-label"
              htmlFor="reg-password"
            >
              Password
            </label>

            <input
              id="reg-password"
              type="password"
              name="password"
              className="form-input"
              placeholder="At least 8 characters"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={8}
            />

            <span
              style={{
                fontSize: '11px',
                color: 'var(--color-text-muted)',
                display: 'block',
                marginTop: '4px',
              }}
            >
              At least 8 characters, with a letter and a number
            </span>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={loading}
            style={{ width: '100%' }}
            id="register-submit"
          >
            {loading ? (
              <span
                className="spinner"
                style={{
                  width: 18,
                  height: 18,
                  borderWidth: 2,
                }}
              />
            ) : (
              <>
                <UserPlus size={18} />
                Create Account
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
