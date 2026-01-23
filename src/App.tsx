import { useState, useCallback } from 'react';
import FloorPlanEditor from './components/FloorPlanEditor';
import Scene3D from './components/Scene3D';
import type { FloorPlan } from './types/floorplan';
import { useTheme } from './context/ThemeContext';
import './App.css';

const initialFloorPlan: FloorPlan = {
  walls: [],
  doors: [],
  windows: [],
  rooms: [],
  furniture: [],
  gridSize: 20,
  scale: 50, // 50 pixels per meter
};

function App() {
  const [floorPlan, setFloorPlan] = useState<FloorPlan>(initialFloorPlan);
  const [viewMode, setViewMode] = useState<'editor' | '3d'>('editor');
  const [controlMode, setControlMode] = useState<'orbit' | 'firstPerson'>('orbit');
  const { theme, toggleTheme } = useTheme();

  const handleFloorPlanChange = useCallback((newPlan: FloorPlan) => {
    setFloorPlan(newPlan);
  }, []);

  const exportFloorPlan = () => {
    const dataStr = JSON.stringify(floorPlan, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'floor-plan.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const importFloorPlan = () => {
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
          } catch (err) {
            alert('Invalid floor plan file');
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  return (
    <div className={`app ${theme}`}>
      <header className="app-header">
        <div className="logo">
          <span className="logo-icon">🏠</span>
          <h1>ArchiView</h1>
        </div>
        <nav className="nav-tabs">
          <button
            className={`nav-tab ${viewMode === 'editor' ? 'active' : ''}`}
            onClick={() => setViewMode('editor')}
          >
            <span>✏️</span>
            2D Editor
          </button>
          <button
            className={`nav-tab ${viewMode === '3d' ? 'active' : ''}`}
            onClick={() => setViewMode('3d')}
          >
            <span>🎮</span>
            3D View
          </button>
        </nav>
        <div className="header-actions">
          {viewMode === '3d' && (
            <div className="control-toggle">
              <button
                className={`toggle-btn ${controlMode === 'orbit' ? 'active' : ''}`}
                onClick={() => setControlMode('orbit')}
              >
                🔄 Orbit
              </button>
              <button
                className={`toggle-btn ${controlMode === 'firstPerson' ? 'active' : ''}`}
                onClick={() => setControlMode('firstPerson')}
              >
                🚶 Walk
              </button>
            </div>
          )}
          <button className="action-btn theme-toggle" onClick={toggleTheme} title="Toggle Theme">
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <button className="action-btn" onClick={importFloorPlan}>
            📂 Import
          </button>
          <button className="action-btn" onClick={exportFloorPlan}>
            💾 Export
          </button>
        </div>
      </header>
      <main className="app-main">
        {viewMode === 'editor' ? (
          <FloorPlanEditor floorPlan={floorPlan} onChange={handleFloorPlanChange} theme={theme} />
        ) : (
          <Scene3D floorPlan={floorPlan} viewMode={controlMode} onChange={handleFloorPlanChange} theme={theme} />
        )}
      </main>
    </div>
  );
}

export default App;
