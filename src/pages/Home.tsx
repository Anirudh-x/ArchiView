
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiEdit3,
  FiList,
  FiFolder,
  FiEdit,
  FiUpload,
  FiCalendar,
  FiHome,
  FiZap,
  FiPlus,
  FiDownload,
  FiBookOpen,
  FiTool
} from 'react-icons/fi';
import { HiLightBulb } from 'react-icons/hi';
import Navbar from '../components/Navbar';
import './Home.css';

export default function Home() {
  const { user, floorPlans, history } = useAuth();
  const navigate = useNavigate();

  const recentProjects = floorPlans.slice(0, 4);
  const totalEdits = history.filter(h => h.type === 'edit').length;
  const totalExports = history.filter(h => h.type === 'export').length;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="home-page">
      <Navbar />

      <section className="home-hero">
        <div className="home-hero-content">
          <h1>
            Welcome back, <span className="gradient-text">{user?.username || 'Designer'}</span>!
          </h1>
          <p>
            Continue where you left off or start a new architectural masterpiece.
            Your creativity awaits.
          </p>
          <div className="home-hero-actions">
            <Link to="/playground" className="hero-btn hero-btn-primary">
              <FiEdit3 />
              Open Playground
            </Link>
            <Link to="/history" className="hero-btn hero-btn-secondary">
              <FiList />
              View All Projects
            </Link>
          </div>
        </div>
      </section>

      <section className="quick-stats">
        <div className="stat-card">
          <div className="stat-card-icon"><FiFolder /></div>
          <span className="stat-card-value">{floorPlans.length}</span>
          <span className="stat-card-label">Total Projects</span>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon"><FiEdit /></div>
          <span className="stat-card-value">{totalEdits}</span>
          <span className="stat-card-label">Total Edits</span>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon"><FiUpload /></div>
          <span className="stat-card-value">{totalExports}</span>
          <span className="stat-card-label">Exports</span>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon"><FiCalendar /></div>
          <span className="stat-card-value">
            {user?.createdAt ? formatDate(user.createdAt) : 'N/A'}
          </span>
          <span className="stat-card-label">Member Since</span>
        </div>
      </section>

      <section className="recent-projects">
        <div className="section-header">
          <h2><FiFolder /> Recent Projects</h2>
          {floorPlans.length > 0 && (
            <Link to="/history" className="view-all-link">
              View all →
            </Link>
          )}
        </div>

        {recentProjects.length > 0 ? (
          <div className="projects-grid">
            {recentProjects.map((project) => (
              <div
                key={project.id}
                className="project-card"
                onClick={() => navigate('/playground', { state: { loadProjectId: project.id } })}
              >
                <div className="project-thumbnail"><FiHome /></div>
                <div className="project-info">
                  <h3>{project.name}</h3>
                  <p>Updated {formatDate(project.updatedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-projects">
            <div className="empty-projects-icon"><FiTool /></div>
            <h3>No projects yet</h3>
            <p>Start creating your first floor plan in the playground!</p>
            <Link to="/playground" className="hero-btn hero-btn-primary">
              Create First Project
            </Link>
          </div>
        )}
      </section>

      <section className="quick-actions">
        <div className="section-header">
          <h2><FiZap /> Quick Actions</h2>
        </div>

        <div className="actions-grid">
          <Link to="/playground" className="action-card">
            <div className="action-icon create"><FiPlus /></div>
            <h3>Create New Project</h3>
            <p>Start with a blank canvas and bring your ideas to life.</p>
          </Link>

          <Link to="/playground" state={{ openImport: true }} className="action-card">
            <div className="action-icon import"><FiDownload /></div>
            <h3>Import Floor Plan</h3>
            <p>Load a previously exported JSON file to continue editing.</p>
          </Link>

          <Link to="/about" className="action-card">
            <div className="action-icon explore"><FiBookOpen /></div>
            <h3>Learn More</h3>
            <p>Discover tips and features to make the most of ArchiView.</p>
          </Link>
        </div>
      </section>

      <section className="tips-section">
        <div className="tips-content">
          <h2><HiLightBulb /> Pro Tips</h2>
          <div className="tips-grid">
            <div className="tip-card">
              <div className="tip-number">1</div>
              <div className="tip-content">
                <h4>Use Grid Snapping</h4>
                <p>Hold Shift while drawing walls to snap to perfect angles and alignments.</p>
              </div>
            </div>
            <div className="tip-card">
              <div className="tip-number">2</div>
              <div className="tip-content">
                <h4>First Person Mode</h4>
                <p>Switch to first-person view in 3D mode to walk through your design.</p>
              </div>
            </div>
            <div className="tip-card">
              <div className="tip-number">3</div>
              <div className="tip-content">
                <h4>Furniture Rotation</h4>
                <p>Click on furniture and use the rotation buttons to adjust orientation.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
