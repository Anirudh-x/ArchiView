import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiCheck, FiStar, FiHome, FiEdit3, FiGlobe, FiSave, FiTarget, FiMoon, FiHeart } from 'react-icons/fi';
import './Landing.css';

export default function Landing() {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (activeTab === 'login') {
        const success = await login(email, password);
        if (success) {
          navigate('/home');
        } else {
          setError('Invalid email or password');
        }
      } else {
        if (password !== confirmPassword) {
          setError('Passwords do not match');
          setIsLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters');
          setIsLoading(false);
          return;
        }
        const success = await register(username, email, password);
        if (success) {
          navigate('/home');
        } else {
          setError('Email already exists');
        }
      }
    } catch {
      setError('An error occurred. Please try again.');
    }

    setIsLoading(false);
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setUsername('');
    setConfirmPassword('');
    setError('');
  };

  return (
    <div className="landing-page">
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-text">
            <h1>
              Design Your Space in <span>3D</span>
            </h1>
            <p>
              ArchiView transforms your floor plan ideas into stunning 3D visualizations.
              Create, edit, and explore your architectural designs with our intuitive tools.
            </p>
            <div className="hero-features">
              <div className="feature-item">
                <div className="feature-icon"><FiCheck /></div>
                <span>2D Floor Plans</span>
              </div>
              <div className="feature-item">
                <div className="feature-icon"><FiCheck /></div>
                <span>3D Visualization</span>
              </div>
              <div className="feature-item">
                <div className="feature-icon"><FiCheck /></div>
                <span>Furniture Library</span>
              </div>
            </div>
            <div className="cta-buttons">
              <button
                className="cta-primary"
                onClick={() => setActiveTab('register')}
              >
                Get Started Free
              </button>
              <button className="cta-secondary">
                Watch Demo
              </button>
            </div>
          </div>

          <div className="hero-visual">
            <div className="preview-container">
              <div className="preview-floor-plan">
                <div className="room-preview">
                  <div className="furniture-preview bed"></div>
                  <div className="furniture-preview sofa"></div>
                  <div className="furniture-preview table"></div>
                </div>
              </div>
              <div className="preview-badge"><FiStar /> Real-time Preview</div>
            </div>
          </div>

          <div className="auth-container">
            <div className="auth-card">
              <div className="auth-tabs">
                <button
                  className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('login');
                    resetForm();
                  }}
                >
                  Sign In
                </button>
                <button
                  className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('register');
                    resetForm();
                  }}
                >
                  Sign Up
                </button>
              </div>

              <form className="auth-form" onSubmit={handleSubmit}>
                {activeTab === 'register' && (
                  <div className="form-group">
                    <label htmlFor="username">Username</label>
                    <input
                      type="text"
                      id="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                      required
                    />
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password">Password</label>
                  <input
                    type="password"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                </div>

                {activeTab === 'register' && (
                  <div className="form-group">
                    <label htmlFor="confirmPassword">Confirm Password</label>
                    <input
                      type="password"
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your password"
                      required
                    />
                  </div>
                )}

                {error && <div className="auth-error">{error}</div>}

                <button
                  type="submit"
                  className="auth-submit"
                  disabled={isLoading}
                >
                  {isLoading
                    ? 'Please wait...'
                    : activeTab === 'login'
                      ? 'Sign In'
                      : 'Create Account'
                  }
                </button>
              </form>

              <div className="auth-divider">or continue with</div>

              <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '0.9rem' }}>
                {activeTab === 'login'
                  ? "Don't have an account? "
                  : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(activeTab === 'login' ? 'register' : 'login');
                    resetForm();
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#667eea',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {activeTab === 'login' ? 'Sign up' : 'Sign in'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="stat-item">
          <span className="stat-number">10K+</span>
          <span className="stat-label">Floor Plans Created</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">50+</span>
          <span className="stat-label">Furniture Types</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">100%</span>
          <span className="stat-label">Free to Use</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">24/7</span>
          <span className="stat-label">Cloud Saved</span>
        </div>
      </section>

      <section className="features-section">
        <h2>Why Choose ArchiView?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-card-icon"><FiHome /></div>
            <h3>Intuitive 2D Editor</h3>
            <p>Draw walls, add doors and windows with simple click and drag. Our smart tools make floor plan creation effortless.</p>
          </div>
          <div className="feature-card">
            <div className="feature-card-icon"><FiEdit3 /></div>
            <h3>Rich Furniture Library</h3>
            <p>Choose from beds, sofas, tables, kitchens, and more. Drag and drop to furnish your space instantly.</p>
          </div>
          <div className="feature-card">
            <div className="feature-card-icon"><FiGlobe /></div>
            <h3>Real-time 3D View</h3>
            <p>See your design come to life in 3D. Walk through your space with orbit or first-person controls.</p>
          </div>
          <div className="feature-card">
            <div className="feature-card-icon"><FiSave /></div>
            <h3>Save & Export</h3>
            <p>Save your projects to the cloud. Export as JSON to share or continue editing later.</p>
          </div>
          <div className="feature-card">
            <div className="feature-card-icon"><FiTarget /></div>
            <h3>Precision Tools</h3>
            <p>Grid snapping, measurement tools, and precise rotation controls for professional results.</p>
          </div>
          <div className="feature-card">
            <div className="feature-card-icon"><FiMoon /></div>
            <h3>Dark & Light Themes</h3>
            <p>Work comfortably day or night with our beautiful theme options that adapt to your preference.</p>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <p>© 2025 ArchiView. Crafted with <FiHeart /> for architects and designers.</p>
      </footer>
    </div>
  );
}
