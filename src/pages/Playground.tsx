import { useState, useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FiEdit3,
  FiSave,
  FiEdit,
  FiBox,
  FiRefreshCcw,
  FiUser,
  FiFolder,
  FiUpload,
  FiTrash2
} from 'react-icons/fi';
import FloorPlanEditor from '../components/FloorPlanEditor';
import Scene3D from '../components/Scene3D';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { analyzeFloorPlanImage, createSimpleFloorPlan } from '../services/floorPlanAnalyzer';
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
  const { saveFloorPlan, loadFloorPlan, addHistoryEntry, geminiApiKey } = useAuth();

  const [floorPlan, setFloorPlan] = useState<FloorPlan>(initialFloorPlan);
  const [viewMode, setViewMode] = useState<'editor' | '3d'>('editor');
  const [controlMode, setControlMode] = useState<'orbit' | 'firstPerson'>('orbit');
  const [projectName, setProjectName] = useState('Untitled Project');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [shouldOpenImport, setShouldOpenImport] = useState(false);
  const [_isAnalyzing, setIsAnalyzing] = useState(false);
  const [_analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Process image with AI
  const processImageWithAI = async (dataUrl: string, width: number, height: number, fileName: string) => {
    setIsAnalyzing(true);
    setAnalyzeError(null);

    try {
      if (!geminiApiKey) {
        throw new Error('Please add your Gemini API key in Settings to use AI analysis.');
      }

      const analyzedPlan = await analyzeFloorPlanImage(dataUrl, geminiApiKey, width, height);

      // Keep background image for reference while editing
      analyzedPlan.backgroundImage = {
        dataUrl,
        width,
        height,
        opacity: 0.3,
        position: { x: 0, y: 0 },
        scale: 1,
      };

      setFloorPlan(analyzedPlan);
      setProjectName(fileName.replace(/\.[^/.]+$/, ''));
      setCurrentProjectId(null);
      setHasUnsavedChanges(true);
      setViewMode('3d'); // Switch to 3D view to show the result
    } catch (error) {
      console.error('AI analysis failed:', error);
      setAnalyzeError(error instanceof Error ? error.message : 'Analysis failed');

      // Fallback: create simple floor plan with background
      const simplePlan = createSimpleFloorPlan(width, height);
      simplePlan.backgroundImage = {
        dataUrl,
        width,
        height,
        opacity: 0.5,
        position: { x: 0, y: 0 },
        scale: 1,
      };
      setFloorPlan(simplePlan);
      setProjectName(fileName.replace(/\.[^/.]+$/, ''));
      setCurrentProjectId(null);
      setHasUnsavedChanges(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handle import trigger after render
  useEffect(() => {
    if (shouldOpenImport) {
      setShouldOpenImport(false);
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,.jpg,.jpeg,.png,.gif,.webp';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const isImage = file.type.startsWith('image/');

          if (isImage) {
            // Handle image import with AI analysis
            const reader = new FileReader();
            reader.onload = (event) => {
              const dataUrl = event.target?.result as string;
              const img = new Image();
              img.onload = () => {
                processImageWithAI(dataUrl, img.width, img.height, file.name);
              };
              img.src = dataUrl;
            };
            reader.readAsDataURL(file);
          } else {
            // Handle JSON import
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
        }
      };
      input.click();
    }
  }, [shouldOpenImport, geminiApiKey]);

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
    input.accept = '.json,.jpg,.jpeg,.png,.gif,.webp';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const isImage = file.type.startsWith('image/');

        if (isImage) {
          // Handle image import as background reference
          const reader = new FileReader();
          reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            const img = new Image();
            img.onload = () => {
              const newFloorPlan: FloorPlan = {
                ...initialFloorPlan,
                backgroundImage: {
                  dataUrl,
                  width: img.width,
                  height: img.height,
                  opacity: 0.5,
                  position: { x: 0, y: 0 },
                  scale: 1,
                },
              };
              setFloorPlan(newFloorPlan);
              setProjectName(file.name.replace(/\.[^/.]+$/, ''));
              setCurrentProjectId(null);
              setHasUnsavedChanges(true);
            };
            img.src = dataUrl;
          };
          reader.readAsDataURL(file);
        } else {
          // Handle JSON import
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
          <FiEdit3 />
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
            <span><FiEdit /></span>
            <span>2D Editor</span>
          </button>
          <button
            className={`view-tab ${viewMode === '3d' ? 'active' : ''}`}
            onClick={() => setViewMode('3d')}
          >
            <span><FiBox /></span>
            <span>3D View</span>
          </button>
        </div>

        {viewMode === '3d' && (
          <div className="control-mode-toggle">
            <button
              className={`mode-btn ${controlMode === 'orbit' ? 'active' : ''}`}
              onClick={() => setControlMode('orbit')}
            >
              <FiRefreshCcw /> Orbit
            </button>
            <button
              className={`mode-btn ${controlMode === 'firstPerson' ? 'active' : ''}`}
              onClick={() => setControlMode('firstPerson')}
            >
              <FiUser /> Walk
            </button>
          </div>
        )}

        <div className="editor-actions">
          <button className="editor-btn" onClick={handleImport}>
            <span><FiFolder /></span>
            <span>Import</span>
          </button>
          <button className="editor-btn" onClick={handleExport}>
            <span><FiUpload /></span>
            <span>Export</span>
          </button>
          <button className="editor-btn danger" onClick={handleClear}>
            <span><FiTrash2 /></span>
            <span>Clear</span>
          </button>
          <button className="editor-btn primary" onClick={() => setShowSaveModal(true)}>
            <FiSave />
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
            <h3><FiSave /> Save Project</h3>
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
