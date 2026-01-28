import { Link } from 'react-router-dom';
import {
  FiCheck,
  FiStar,
  FiHome,
  FiEdit3,
  FiGlobe,
  FiSave,
  FiTarget,
  FiMoon,
  FiHeart,
  FiLogIn,
  FiUserPlus,
  FiPlay
} from 'react-icons/fi';
import './Landing.css';

export default function Landing() {
  return (
    <div className="landing-page">
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="nav-brand">
          <FiHome className="brand-icon" />
          <span>ArchiView</span>
        </div>
        <div className="nav-actions">
          <Link to="/login" className="nav-btn nav-btn-secondary">
            <FiLogIn />
            <span>Sign In</span>
          </Link>
          <Link to="/register" className="nav-btn nav-btn-primary">
            <FiUserPlus />
            <span>Sign Up</span>
          </Link>
        </div>
      </nav>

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
              <Link to="/register" className="cta-primary">
                <FiUserPlus />
                Get Started Free
              </Link>
              <button className="cta-secondary">
                <FiPlay />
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

      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to Design Your Dream Space?</h2>
          <p>Join thousands of architects and designers who trust ArchiView</p>
          <div className="cta-buttons-center">
            <Link to="/register" className="cta-primary large">
              <FiUserPlus />
              Create Free Account
            </Link>
            <Link to="/login" className="cta-secondary large">
              <FiLogIn />
              Sign In
            </Link>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <p>© 2025 ArchiView. Crafted with <FiHeart className="heart-icon" /> for architects and designers.</p>
      </footer>
    </div>
  );
}
