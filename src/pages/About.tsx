
import { Link } from 'react-router-dom';
import { FiStar, FiEdit, FiHome, FiPlay, FiSave, FiEdit3, FiZap, FiDatabase, FiCode, FiUsers, FiCommand, FiTool } from 'react-icons/fi';
import Navbar from '../components/Navbar';
import './About.css';

export default function About() {
  return (
    <div className="about-page">
      <Navbar />

      <section className="about-hero">
        <div className="about-hero-content">
          <h1>
            About <span className="gradient-text">ArchiView</span>
          </h1>
          <p>
            ArchiView is a modern, intuitive floor plan editor that transforms your
            architectural ideas into stunning 2D plans and immersive 3D visualizations.
            Built for architects, designers, and homeowners alike.
          </p>
        </div>
      </section>

      <section className="about-section">
        <h2><FiStar /> Key Features</h2>
        <p>
          Everything you need to design and visualize your perfect space
        </p>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon"><FiEdit /></div>
            <h3>Intuitive 2D Editor</h3>
            <p>
              Draw walls with simple click and drag. Add doors and windows with precision.
              Our smart tools make floor plan creation effortless and enjoyable.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><FiHome /></div>
            <h3>Rich Furniture Library</h3>
            <p>
              Choose from over 15 furniture types including beds, sofas, tables, kitchens,
              bathrooms, and more. Drag, drop, and rotate to perfect your layout.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><FiPlay /></div>
            <h3>Real-time 3D View</h3>
            <p>
              Switch instantly to 3D mode to see your design come to life. Use orbit
              controls or first-person mode to walk through your space.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><FiSave /></div>
            <h3>Save & Export</h3>
            <p>
              Save your projects to the cloud automatically. Export as JSON to share
              with others or backup your work for later.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><FiEdit3 /></div>
            <h3>Theme Options</h3>
            <p>
              Work comfortably day or night with our beautiful light and dark themes
              that adapt to your preference and save your eyes.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><FiZap /></div>
            <h3>Responsive Design</h3>
            <p>
              Access your projects from any device. ArchiView works seamlessly on
              desktops, tablets, and mobile browsers.
            </p>
          </div>
        </div>
      </section>

      <section className="about-section how-it-works">
        <h2><FiZap /> How It Works</h2>
        <p>Create your dream space in just a few simple steps</p>

        <div className="steps-container">
          <div className="step-item">
            <div className="step-number">1</div>
            <div className="step-content">
              <h3>Draw Your Floor Plan</h3>
              <p>
                Select the wall tool and click to place wall start and end points.
                Walls automatically snap to the grid for precise alignment.
              </p>
            </div>
          </div>

          <div className="step-item">
            <div className="step-number">2</div>
            <div className="step-content">
              <h3>Add Doors & Windows</h3>
              <p>
                Switch to door or window mode and click on walls to add openings.
                Position them exactly where you need for perfect light and flow.
              </p>
            </div>
          </div>

          <div className="step-item">
            <div className="step-number">3</div>
            <div className="step-content">
              <h3>Furnish Your Space</h3>
              <p>
                Open the furniture panel and select from our library. Click anywhere
                on the canvas to place furniture, then rotate as needed.
              </p>
            </div>
          </div>

          <div className="step-item">
            <div className="step-number">4</div>
            <div className="step-content">
              <h3>Explore in 3D</h3>
              <p>
                Click "View 3D" to see your creation come to life. Use orbit mode
                to examine from any angle or first-person mode to walk through.
              </p>
            </div>
          </div>

          <div className="step-item">
            <div className="step-number">5</div>
            <div className="step-content">
              <h3>Save & Share</h3>
              <p>
                Save your project with a name to keep it in your history. Export
                as JSON to share with colleagues or backup your design.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="about-section">
        <h2><FiCommand /> Keyboard Shortcuts</h2>
        <p>Work faster with these handy keyboard shortcuts</p>

        <div className="shortcuts-grid">
          <div className="shortcut-item">
            <div className="shortcut-keys">
              <span className="key">Esc</span>
            </div>
            <span className="shortcut-desc">Cancel current operation</span>
          </div>
          <div className="shortcut-item">
            <div className="shortcut-keys">
              <span className="key">Delete</span>
            </div>
            <span className="shortcut-desc">Delete selected item</span>
          </div>
          <div className="shortcut-item">
            <div className="shortcut-keys">
              <span className="key">R</span>
            </div>
            <span className="shortcut-desc">Rotate selected furniture</span>
          </div>
          <div className="shortcut-item">
            <div className="shortcut-keys">
              <span className="key">1</span>
            </div>
            <span className="shortcut-desc">Wall drawing mode</span>
          </div>
          <div className="shortcut-item">
            <div className="shortcut-keys">
              <span className="key">2</span>
            </div>
            <span className="shortcut-desc">Door placement mode</span>
          </div>
          <div className="shortcut-item">
            <div className="shortcut-keys">
              <span className="key">3</span>
            </div>
            <span className="shortcut-desc">Window placement mode</span>
          </div>
          <div className="shortcut-item">
            <div className="shortcut-keys">
              <span className="key">Scroll</span>
            </div>
            <span className="shortcut-desc">Zoom in/out</span>
          </div>
          <div className="shortcut-item">
            <div className="shortcut-keys">
              <span className="key">Drag</span>
            </div>
            <span className="shortcut-desc">Pan the canvas</span>
          </div>
        </div>
      </section>

      <section className="about-section">
        <h2><FiTool /> Built With</h2>
        <p>Powered by modern web technologies</p>

        <div className="tech-grid">
          <div className="tech-badge"><FiCode /> React 19</div>
          <div className="tech-badge"><FiDatabase /> TypeScript</div>
          <div className="tech-badge"><FiEdit3 /> Three.js</div>
          <div className="tech-badge"><FiZap /> React Three Fiber</div>
          <div className="tech-badge"><FiStar /> React Three Drei</div>
          <div className="tech-badge"><FiZap /> Vite</div>
          <div className="tech-badge"><FiHome /> React Router</div>
          <div className="tech-badge"><FiSave /> LocalStorage</div>
        </div>
      </section>

      <section className="contact-section">
        <h2>Get Started Today</h2>
        <p>
          Ready to bring your architectural vision to life?
          Start creating beautiful floor plans in minutes.
        </p>
        <div className="contact-links">
          <Link to="/playground" className="contact-link">
            <FiEdit3 /> Open Playground
          </Link>
          <Link to="/home" className="contact-link">
            <FiHome /> Go to Home
          </Link>
        </div>
      </section>

      <footer className="about-footer">
        <p>© 2025 ArchiView. All rights reserved.</p>
        <p>Made with <FiUsers /> for architects and designers everywhere.</p>
      </footer>
    </div>
  );
}
