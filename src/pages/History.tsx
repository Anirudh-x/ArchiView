import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiEdit3,
  FiCalendar,
  FiRefreshCw,
  FiDownload,
  FiFolder,
  FiBarChart,
  FiTrash2,
  FiHome,
  FiPlus,
  FiEdit,
  FiUpload,
  FiFileText,
  FiActivity
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import './History.css';

type TabType = 'projects' | 'activity';

export default function History() {
  const [activeTab, setActiveTab] = useState<TabType>('projects');
  const { floorPlans, history, deleteFloorPlan, addHistoryEntry } = useAuth();
  const navigate = useNavigate();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return formatDate(dateString);
  };

  const handleOpenProject = (projectId: string) => {
    navigate('/playground', { state: { loadProjectId: projectId } });
  };

  const handleExportProject = (project: typeof floorPlans[0]) => {
    const dataStr = JSON.stringify(JSON.parse(project.data), null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addHistoryEntry('export', project.id, project.name);
  };

  const handleDeleteProject = (projectId: string, projectName: string) => {
    if (window.confirm(`Are you sure you want to delete "${projectName}"? This action cannot be undone.`)) {
      deleteFloorPlan(projectId);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'create': return <FiPlus />;
      case 'edit': return <FiEdit />;
      case 'export': return <FiUpload />;
      case 'import': return <FiDownload />;
      case 'delete': return <FiTrash2 />;
      default: return <FiFileText />;
    }
  };

  const getActivityTitle = (type: string, name: string) => {
    switch (type) {
      case 'create': return `Created "${name}"`;
      case 'edit': return `Edited "${name}"`;
      case 'export': return `Exported "${name}"`;
      case 'import': return `Imported "${name}"`;
      case 'delete': return `Deleted "${name}"`;
      default: return `Modified "${name}"`;
    }
  };

  return (
    <div className="history-page">
      <Navbar />

      <div className="history-content">
        <div className="history-header">
          <h1><FiFolder /> History</h1>
          <p>View and manage your floor plan projects and activity</p>
        </div>

        <div className="history-tabs">
          <button
            className={`history-tab ${activeTab === 'projects' ? 'active' : ''}`}
            onClick={() => setActiveTab('projects')}
          >
            <FiFolder /> Projects ({floorPlans.length})
          </button>
          <button
            className={`history-tab ${activeTab === 'activity' ? 'active' : ''}`}
            onClick={() => setActiveTab('activity')}
          >
            <FiActivity /> Activity ({history.length})
          </button>
        </div>

        {activeTab === 'projects' && (
          <div className="projects-section">
            {floorPlans.length > 0 ? (
              <div className="projects-grid">
                {floorPlans.map((project) => (
                  <div key={project.id} className="project-card">
                    <div className="project-thumbnail"><FiHome /></div>
                    <div className="project-body">
                      <h3>{project.name}</h3>
                      <div className="project-meta">
                        <span><FiCalendar /> Created: {formatDate(project.createdAt)}</span>
                        <span><FiRefreshCw /> Updated: {getRelativeTime(project.updatedAt)}</span>
                      </div>
                      <div className="project-actions">
                        <button
                          className="project-btn project-btn-primary"
                          onClick={() => handleOpenProject(project.id)}
                        >
                          <FiEdit3 /> Open
                        </button>
                        <button
                          className="project-btn project-btn-secondary"
                          onClick={() => handleExportProject(project)}
                        >
                          <FiDownload /> Export
                        </button>
                        <button
                          className="project-btn project-btn-danger"
                          onClick={() => handleDeleteProject(project.id, project.name)}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon"><FiFolder /></div>
                <h3>No projects yet</h3>
                <p>Start creating your first floor plan in the playground!</p>
                <Link to="/playground" className="empty-state-btn">
                  <FiEdit3 /> Create Project
                </Link>
              </div>
            )}
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="activity-section">
            {history.length > 0 ? (
              <div className="activity-timeline">
                {history.map((entry) => (
                  <div key={entry.id} className="activity-item">
                    <div className={`activity-dot ${entry.type}`}></div>
                    <div className="activity-content">
                      <h4>
                        {getActivityIcon(entry.type)} {getActivityTitle(entry.type, entry.floorPlanName)}
                      </h4>
                      {entry.details && <p>{entry.details}</p>}
                      <div className="activity-time">
                        {formatDate(entry.timestamp)} at {formatTime(entry.timestamp)} • {getRelativeTime(entry.timestamp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon"><FiBarChart /></div>
                <h3>No activity yet</h3>
                <p>Your activity history will appear here once you start creating and editing projects.</p>
                <Link to="/playground" className="empty-state-btn">
                  <FiEdit3 /> Get Started
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
