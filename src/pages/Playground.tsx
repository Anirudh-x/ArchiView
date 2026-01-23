import { useState, useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import FloorPlanEditor from '../components/FloorPlanEditor';
import Scene3D from '../components/Scene3D';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { FloorPlan } from '../types/floorplan';
import './Playground.css';

const initialFloorPlan: FloorPlan = {
  walls: [],
  doors: [],
  windows: [],
  rooms: [],
  furniture: [],
  gridSize: 20,
  scale: 50,
};

export default function Playground() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { saveFloorPlan, loadFloorPlan, addHistoryEntry } = useAuth();

  const [floorPlan, setFloorPlan] = useState<FloorPlan>(initialFloorPlan);
  const [viewMode, setViewMode] = useState<'editor' | '3d'>('editor');
  const [controlMode, setControlMode] = useState<'orbit' | 'firstPerson'>('orbit');
  const [projectName, setProjectName] = useState('Untitled Project');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [shouldOpenImport, setShouldOpenImport] = useState(false);

  // Handle import trigger after render
  useEffect(() => {
    if (shouldOpenImport) {
      setShouldOpenImport(false);
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            try {
              const plan = JSON.parse(event.target?.result as string);
              setFloorPlan(plan);
              setProjectName(file.name.replace('.json', ''));
              setCurrentProjectId(null);
              setHasUnsavedChanges(true);
            } catch {
              alert('Invalid floor plan file');
            }
          };
          reader.readAsText(file);
        }
      };
      input.click();
    }
  }, [shouldOpenImport]);

  // Load project from state if navigating from another page
  useEffect(() => {
    const state = location.state as { loadProjectId?: string; openImport?: boolean } | null;

    if (state?.loadProjectId) {
      const project = loadFloorPlan(state.loadProjectId);
      if (project) {
        try {
          const data = JSON.parse(project.data);
          setFloorPlan(data);
          setProjectName(project.name);
          setCurrentProjectId(project.id);
          setHasUnsavedChanges(false);
        } catch {
          console.error('Failed to parse project data');
        }
      }
      // Clear the state to prevent reloading on refresh
      navigate(location.pathname, { replace: true });
    }

    if (state?.openImport) {
      setShouldOpenImport(true);
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, loadFloorPlan, navigate, location.pathname]);

  const handleFloorPlanChange = useCallback((newPlan: FloorPlan) => {
    setFloorPlan(newPlan);
    setHasUnsavedChanges(true);
  }, []);

  const handleSave = () => {
    if (projectName.trim()) {
      saveFloorPlan(projectName.trim(), JSON.stringify(floorPlan));
      setHasUnsavedChanges(false);
      setShowSaveModal(false);
    }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(floorPlan, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectName.replace(/\s+/g, '-').toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);

    if (currentProjectId) {
      addHistoryEntry('export', currentProjectId, projectName);
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const plan = JSON.parse(event.target?.result as string);
            setFloorPlan(plan);
            setProjectName(file.name.replace('.json', ''));
            setCurrentProjectId(null);
            setHasUnsavedChanges(true);
          } catch {
            alert('Invalid floor plan file');
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const handleClear = () => {
    if (hasUnsavedChanges) {
      if (!window.confirm('You have unsaved changes. Are you sure you want to clear?')) {
        return;
      }
    }
    setFloorPlan(initialFloorPlan);
    setProjectName('Untitled Project');
    setCurrentProjectId(null);
    setHasUnsavedChanges(false);
  };

  return (
    <div className="playground-page">
      <Navbar />

      <div className="editor-header">
        <div className="editor-title">
          <span>🎨</span>
          <input
            type="text"
            className="project-name-input"
            value={projectName}
            onChange={(e) => {
              setProjectName(e.target.value);
              setHasUnsavedChanges(true);
            }}
            placeholder="Project name..."
          />
          {hasUnsavedChanges && (
            <span className="unsaved-indicator">
              ● Unsaved
            </span>
          )}
        </div>

        <div className="view-tabs">
          <button
            className={`view-tab ${viewMode === 'editor' ? 'active' : ''}`}
            onClick={() => setViewMode('editor')}
          >
            <span>✏️</span>
            <span>2D Editor</span>
          </button>
          <button
            className={`view-tab ${viewMode === '3d' ? 'active' : ''}`}
            onClick={() => setViewMode('3d')}
          >
            <span>🎮</span>
            <span>3D View</span>
          </button>
        </div>

        {viewMode === '3d' && (
          <div className="control-mode-toggle">
            <button
              className={`mode-btn ${controlMode === 'orbit' ? 'active' : ''}`}
              onClick={() => setControlMode('orbit')}
            >
              🔄 Orbit
            </button>
            <button
              className={`mode-btn ${controlMode === 'firstPerson' ? 'active' : ''}`}
              onClick={() => setControlMode('firstPerson')}
            >
              🚶 Walk
            </button>
          </div>
        )}

        <div className="editor-actions">
          <button className="editor-btn" onClick={handleImport}>
            <span>📂</span>
            <span>Import</span>
          </button>
          <button className="editor-btn" onClick={handleExport}>
            <span>📤</span>
            <span>Export</span>
          </button>
          <button className="editor-btn danger" onClick={handleClear}>
            <span>🗑️</span>
            <span>Clear</span>
          </button>
          <button className="editor-btn primary" onClick={() => setShowSaveModal(true)}>
            <span>💾</span>
            <span>Save</span>
          </button>
        </div>
      </div>

      <div className="editor-container">
        {viewMode === 'editor' ? (
          <FloorPlanEditor
            floorPlan={floorPlan}
            onChange={handleFloorPlanChange}
            theme={theme}
          />
        ) : (
          <Scene3D
            floorPlan={floorPlan}
            viewMode={controlMode}
            onChange={handleFloorPlanChange}
            theme={theme}
          />
        )}
      </div>

      {showSaveModal && (
        <div className="save-modal-overlay" onClick={() => setShowSaveModal(false)}>
          <div className="save-modal" onClick={(e) => e.stopPropagation()}>
            <h3>💾 Save Project</h3>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Enter project name..."
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            />
            <div className="save-modal-actions">
              <button
                className="editor-btn"
                onClick={() => setShowSaveModal(false)}
              >
                Cancel
              </button>
              <button
                className="editor-btn primary"
                onClick={handleSave}
                disabled={!projectName.trim()}
              >
                Save Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
