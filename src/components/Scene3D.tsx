import React, { useRef, useMemo, useEffect, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls, Sky } from '@react-three/drei';
import * as THREE from 'three';
import type { FloorPlan, Wall, Door, Window, Furniture, FurnitureType, Theme } from '../types/floorplan';
import { generateId } from '../utils/geometry';
import './Scene3D.css';

interface Scene3DProps {
  floorPlan: FloorPlan;
  viewMode: 'orbit' | 'firstPerson';
  onChange: (floorPlan: FloorPlan) => void;
  theme: Theme;
}

type EditTool3D = 'select' | 'move' | 'delete' | 'furniture';

// First Person Controls Component
const FirstPersonControls: React.FC = () => {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  const moveSpeed = 0.15;
  const keys = useRef<{ [key: string]: boolean }>({});
  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useFrame(() => {
    if (!controlsRef.current?.isLocked) return;

    direction.current.z = Number(keys.current['KeyW']) - Number(keys.current['KeyS']);
    direction.current.x = Number(keys.current['KeyD']) - Number(keys.current['KeyA']);
    direction.current.normalize();

    velocity.current.x = direction.current.x * moveSpeed;
    velocity.current.z = direction.current.z * moveSpeed;

    controlsRef.current.moveRight(velocity.current.x);
    controlsRef.current.moveForward(velocity.current.z);

    // Clamp Y position to prevent flying
    camera.position.y = 1.7; // Eye height
  });

  return <PointerLockControls ref={controlsRef} />;
};

// Orbit Controls with better navigation
const OrbitControls: React.FC = () => {
  const { camera } = useThree();
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });
  const target = useRef(new THREE.Vector3(0, 0, 0));
  const spherical = useRef(new THREE.Spherical(15, Math.PI / 3, 0));

  useEffect(() => {
    const updateCamera = () => {
      camera.position.setFromSpherical(spherical.current).add(target.current);
      camera.lookAt(target.current);
    };
    updateCamera();

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0 || e.button === 2) {
        isDragging.current = true;
        previousMousePosition.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;

      const deltaX = e.clientX - previousMousePosition.current.x;
      const deltaY = e.clientY - previousMousePosition.current.y;

      if (e.buttons === 1) {
        // Left click: rotate
        spherical.current.theta -= deltaX * 0.01;
        spherical.current.phi -= deltaY * 0.01;
        spherical.current.phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.1, spherical.current.phi));
      } else if (e.buttons === 2) {
        // Right click: pan
        const right = new THREE.Vector3();
        const up = new THREE.Vector3(0, 1, 0);
        camera.getWorldDirection(right).cross(up).normalize();
        target.current.addScaledVector(right, deltaX * 0.02);
        target.current.y += deltaY * 0.02;
      }

      updateCamera();
      previousMousePosition.current = { x: e.clientX, y: e.clientY };
    };

    const handleWheel = (e: WheelEvent) => {
      spherical.current.radius = Math.max(5, Math.min(50, spherical.current.radius + e.deltaY * 0.01));
      updateCamera();
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const canvas = document.querySelector('.scene-3d canvas');
    if (canvas) {
      canvas.addEventListener('mousedown', handleMouseDown as EventListener);
      canvas.addEventListener('mouseup', handleMouseUp);
      canvas.addEventListener('mousemove', handleMouseMove as EventListener);
      canvas.addEventListener('wheel', handleWheel as EventListener);
      canvas.addEventListener('contextmenu', handleContextMenu as EventListener);
    }

    return () => {
      if (canvas) {
        canvas.removeEventListener('mousedown', handleMouseDown as EventListener);
        canvas.removeEventListener('mouseup', handleMouseUp);
        canvas.removeEventListener('mousemove', handleMouseMove as EventListener);
        canvas.removeEventListener('wheel', handleWheel as EventListener);
        canvas.removeEventListener('contextmenu', handleContextMenu as EventListener);
      }
    };
  }, [camera]);

  return null;
};

// Wall Component
const Wall3D: React.FC<{ wall: Wall; scale: number; isSelected: boolean; onClick: () => void }> = ({ wall, scale, isSelected, onClick }) => {
  const geometry = useMemo(() => {
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const length = Math.sqrt(dx * dx + dy * dy) / scale;
    const angle = Math.atan2(dy, dx);
    const height = wall.height;
    const thickness = wall.thickness;

    const centerX = (wall.start.x + wall.end.x) / 2 / scale;
    const centerZ = (wall.start.y + wall.end.y) / 2 / scale;

    return { length, angle, height, thickness, centerX, centerZ };
  }, [wall, scale]);

  return (
    <mesh
      position={[geometry.centerX, geometry.height / 2, geometry.centerZ]}
      rotation={[0, -geometry.angle, 0]}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      <boxGeometry args={[geometry.length, geometry.height, geometry.thickness]} />
      <meshStandardMaterial color={isSelected ? '#00ff88' : '#f5f5f5'} roughness={0.8} />
    </mesh>
  );
};

// Door Component
const Door3D: React.FC<{ door: Door; scale: number; isSelected: boolean; onClick: () => void }> = ({ door, scale, isSelected, onClick }) => {
  const width = door.width;
  const height = door.height;

  return (
    <group
      position={[door.position.x / scale, height / 2, door.position.y / scale]}
      rotation={[0, -door.rotation, 0]}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      {/* Door frame */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[width, height, 0.1]} />
        <meshStandardMaterial color={isSelected ? '#00ff88' : '#8B4513'} roughness={0.6} />
      </mesh>
      {/* Door handle */}
      <mesh position={[width / 2 - 0.15, 0, 0.1]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshStandardMaterial color="#C0C0C0" metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
};

// Window Component
const Window3D: React.FC<{ window: Window; scale: number; isSelected: boolean; onClick: () => void }> = ({ window: win, scale, isSelected, onClick }) => {
  const width = win.width;
  const height = win.height;
  const elevation = win.elevation;

  return (
    <group
      position={[win.position.x / scale, elevation + height / 2, win.position.y / scale]}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      {/* Window frame */}
      <mesh>
        <boxGeometry args={[width, height, 0.05]} />
        <meshStandardMaterial color={isSelected ? '#00ff88' : '#87CEEB'} transparent opacity={0.5} />
      </mesh>
      {/* Window frame border */}
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(width, height, 0.05)]} />
        <lineBasicMaterial color={isSelected ? '#00ff88' : '#4169E1'} />
      </lineSegments>
    </group>
  );
};

// Furniture 3D Components
const FURNITURE_3D_CONFIG: Record<FurnitureType, { color: string; height: number; width: number; depth: number }> = {
  sofa: { color: '#6B5B4F', height: 0.8, width: 2.0, depth: 0.9 },
  table: { color: '#8B4513', height: 0.75, width: 1.2, depth: 0.8 },
  chair: { color: '#654321', height: 0.9, width: 0.5, depth: 0.5 },
  bed: { color: '#F5F5DC', height: 0.5, width: 2.0, depth: 1.8 },
  cabinet: { color: '#8B7355', height: 1.8, width: 1.2, depth: 0.5 },
  tv: { color: '#1a1a1a', height: 0.6, width: 1.4, depth: 0.1 },
  lamp: { color: '#FFE4B5', height: 1.5, width: 0.3, depth: 0.3 },
  bookshelf: { color: '#8B4513', height: 1.8, width: 1.2, depth: 0.35 },
  desk: { color: '#D2691E', height: 0.75, width: 1.4, depth: 0.7 },
  refrigerator: { color: '#C0C0C0', height: 1.8, width: 0.7, depth: 0.7 },
  stove: { color: '#2F4F4F', height: 0.9, width: 0.7, depth: 0.6 },
  sink: { color: '#C0C0C0', height: 0.9, width: 0.6, depth: 0.5 },
  toilet: { color: '#FFFAFA', height: 0.5, width: 0.4, depth: 0.6 },
  bathtub: { color: '#FFFAFA', height: 0.6, width: 0.8, depth: 1.7 },
  plant: { color: '#228B22', height: 1.0, width: 0.4, depth: 0.4 },
  rug: { color: '#8B0000', height: 0.02, width: 2.0, depth: 1.5 },
};

const Furniture3D: React.FC<{
  furniture: Furniture;
  scale: number;
  isSelected: boolean;
  onClick: () => void;
}> = ({ furniture, scale, isSelected, onClick }) => {
  const config = FURNITURE_3D_CONFIG[furniture.type];

  const renderFurniture = () => {
    switch (furniture.type) {
      case 'sofa':
        return (
          <group>
            <mesh position={[0, 0.25, 0]}>
              <boxGeometry args={[config.width, 0.3, config.depth]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : config.color} />
            </mesh>
            <mesh position={[0, 0.5, -config.depth / 2 + 0.1]}>
              <boxGeometry args={[config.width, 0.6, 0.2]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : config.color} />
            </mesh>
            <mesh position={[-config.width / 2 + 0.1, 0.35, 0]}>
              <boxGeometry args={[0.2, 0.4, config.depth]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : config.color} />
            </mesh>
            <mesh position={[config.width / 2 - 0.1, 0.35, 0]}>
              <boxGeometry args={[0.2, 0.4, config.depth]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : config.color} />
            </mesh>
          </group>
        );
      case 'tv':
        return (
          <group>
            <mesh position={[0, 0.7, 0]}>
              <boxGeometry args={[config.width, 0.8, 0.05]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : '#1a1a1a'} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[0.6, 0.3, 0.3]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : '#333333'} />
            </mesh>
          </group>
        );
      case 'lamp':
        return (
          <group>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.15, 0.2, 0.1, 16]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : '#333333'} />
            </mesh>
            <mesh position={[0, 0.7, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 1.2, 8]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : '#C0C0C0'} />
            </mesh>
            <mesh position={[0, 1.3, 0]}>
              <coneGeometry args={[0.2, 0.3, 16, 1, true]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : config.color} side={THREE.DoubleSide} />
            </mesh>
            <pointLight position={[0, 1.2, 0]} intensity={0.5} color="#fff5e0" distance={3} />
          </group>
        );
      case 'plant':
        return (
          <group>
            <mesh position={[0, 0.15, 0]}>
              <cylinderGeometry args={[0.15, 0.12, 0.3, 16]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : '#8B4513'} />
            </mesh>
            <mesh position={[0, 0.6, 0]}>
              <sphereGeometry args={[0.3, 16, 16]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : config.color} />
            </mesh>
          </group>
        );
      case 'bed':
        return (
          <group>
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[config.width, 0.3, config.depth]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : '#8B4513'} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <boxGeometry args={[config.width - 0.1, 0.2, config.depth - 0.1]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : config.color} />
            </mesh>
            <mesh position={[0, 0.5, -config.depth / 2 + 0.3]}>
              <boxGeometry args={[config.width - 0.4, 0.15, 0.4]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : '#FFFFFF'} />
            </mesh>
            <mesh position={[0, 0.6, -config.depth / 2 + 0.05]}>
              <boxGeometry args={[config.width, 0.7, 0.1]} />
              <meshStandardMaterial color={isSelected ? '#00ff88' : '#654321'} />
            </mesh>
          </group>
        );
      default:
        return (
          <mesh>
            <boxGeometry args={[config.width, config.height, config.depth]} />
            <meshStandardMaterial color={isSelected ? '#00ff88' : config.color} />
          </mesh>
        );
    }
  };

  return (
    <group
      position={[furniture.position.x / scale, config.height / 2, furniture.position.y / scale]}
      rotation={[0, furniture.rotation, 0]}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      {renderFurniture()}
      {isSelected && (
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[config.width + 0.1, config.height + 0.1, config.depth + 0.1]} />
          <meshBasicMaterial color="#00ff88" wireframe />
        </mesh>
      )}
    </group>
  );
};

// Floor Component
const Floor: React.FC<{ size: number; theme: Theme }> = ({ size, theme }) => {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[size / 2, 0, size / 2]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color={theme === 'dark' ? '#3a3a5e' : '#e8d4b8'} roughness={0.9} />
    </mesh>
  );
};

// Main Scene Content
const SceneContent: React.FC<{
  floorPlan: FloorPlan;
  viewMode: 'orbit' | 'firstPerson';
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  theme: Theme;
}> = ({
  floorPlan,
  viewMode,
  selectedId,
  onSelect,
  theme,
}) => {
    const floorSize = 30; // meters

    return (
      <>
        {/* Lighting */}
        <ambientLight intensity={theme === 'dark' ? 0.3 : 0.5} />
        <directionalLight
          position={[10, 20, 10]}
          intensity={theme === 'dark' ? 0.8 : 1.2}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <pointLight position={[5, 2.5, 5]} intensity={0.5} color="#fff5e0" />
        <hemisphereLight args={[theme === 'dark' ? '#1a1a2e' : '#87CEEB', theme === 'dark' ? '#1a1a2e' : '#e8d4b8', 0.3]} />

        {/* Sky - only in light theme for better visibility */}
        {theme === 'light' && <Sky sunPosition={[100, 20, 100]} />}

        {/* Dark theme background */}
        {theme === 'dark' && <color attach="background" args={['#0f0f1a']} />}

        {/* Floor - NO CEILING for top-down view */}
        <Floor size={floorSize} theme={theme} />

        {/* Walls */}
        {floorPlan.walls.map((wall) => (
          <Wall3D
            key={wall.id}
            wall={wall}
            scale={floorPlan.scale}
            isSelected={selectedId === wall.id}
            onClick={() => onSelect(wall.id)}
          />
        ))}

        {/* Doors */}
        {floorPlan.doors.map((door) => (
          <Door3D
            key={door.id}
            door={door}
            scale={floorPlan.scale}
            isSelected={selectedId === door.id}
            onClick={() => onSelect(door.id)}
          />
        ))}

        {/* Windows */}
        {floorPlan.windows.map((win) => (
          <Window3D
            key={win.id}
            window={win}
            scale={floorPlan.scale}
            isSelected={selectedId === win.id}
            onClick={() => onSelect(win.id)}
          />
        ))}

        {/* Furniture */}
        {floorPlan.furniture.map((f) => (
          <Furniture3D
            key={f.id}
            furniture={f}
            scale={floorPlan.scale}
            isSelected={selectedId === f.id}
            onClick={() => onSelect(f.id)}
          />
        ))}

        {/* Grid helper */}
        <gridHelper
          args={[floorSize, floorSize, theme === 'dark' ? '#444444' : '#999999', theme === 'dark' ? '#333333' : '#cccccc']}
          position={[floorSize / 2, 0.01, floorSize / 2]}
        />

        {/* Click to deselect */}
        <mesh
          position={[floorSize / 2, -0.1, floorSize / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={() => onSelect(null)}
          visible={false}
        >
          <planeGeometry args={[floorSize * 2, floorSize * 2]} />
        </mesh>

        {/* Controls */}
        {viewMode === 'firstPerson' ? <FirstPersonControls /> : <OrbitControls />}
      </>
    );
  };

const FURNITURE_OPTIONS: { type: FurnitureType; icon: string; label: string }[] = [
  { type: 'sofa', icon: '🛋️', label: 'Sofa' },
  { type: 'table', icon: '🪑', label: 'Table' },
  { type: 'chair', icon: '💺', label: 'Chair' },
  { type: 'bed', icon: '🛏️', label: 'Bed' },
  { type: 'cabinet', icon: '🗄️', label: 'Cabinet' },
  { type: 'tv', icon: '📺', label: 'TV' },
  { type: 'lamp', icon: '💡', label: 'Lamp' },
  { type: 'bookshelf', icon: '📚', label: 'Bookshelf' },
  { type: 'desk', icon: '🖥️', label: 'Desk' },
  { type: 'refrigerator', icon: '🧊', label: 'Fridge' },
  { type: 'stove', icon: '🍳', label: 'Stove' },
  { type: 'sink', icon: '🚰', label: 'Sink' },
  { type: 'toilet', icon: '🚽', label: 'Toilet' },
  { type: 'bathtub', icon: '🛁', label: 'Bathtub' },
  { type: 'plant', icon: '🌿', label: 'Plant' },
  { type: 'rug', icon: '🟫', label: 'Rug' },
];

const Scene3D: React.FC<Scene3DProps> = ({ floorPlan, viewMode, onChange, theme }) => {
  const [showInstructions, setShowInstructions] = useState(true);
  const [editTool, setEditTool] = useState<EditTool3D>('select');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedFurnitureType, setSelectedFurnitureType] = useState<FurnitureType>('sofa');
  const [showFurniturePanel, setShowFurniturePanel] = useState(false);

  const handleSelect = useCallback((id: string | null) => {
    if (editTool === 'delete' && id) {
      // Delete the selected item
      const isWall = floorPlan.walls.some(w => w.id === id);
      const isDoor = floorPlan.doors.some(d => d.id === id);
      const isWindow = floorPlan.windows.some(w => w.id === id);
      const isFurniture = floorPlan.furniture.some(f => f.id === id);

      if (isWall) {
        onChange({
          ...floorPlan,
          walls: floorPlan.walls.filter(w => w.id !== id),
          doors: floorPlan.doors.filter(d => d.wallId !== id),
          windows: floorPlan.windows.filter(w => w.wallId !== id),
        });
      } else if (isDoor) {
        onChange({ ...floorPlan, doors: floorPlan.doors.filter(d => d.id !== id) });
      } else if (isWindow) {
        onChange({ ...floorPlan, windows: floorPlan.windows.filter(w => w.id !== id) });
      } else if (isFurniture) {
        onChange({ ...floorPlan, furniture: floorPlan.furniture.filter(f => f.id !== id) });
      }
      setSelectedId(null);
    } else {
      setSelectedId(id);
    }
  }, [editTool, floorPlan, onChange]);

  const addFurnitureAt = useCallback((position: { x: number; z: number }) => {
    const newFurniture: Furniture = {
      id: generateId(),
      type: selectedFurnitureType,
      position: { x: position.x * floorPlan.scale, y: position.z * floorPlan.scale },
      rotation: 0,
      scale: { x: 1, y: 1, z: 1 },
    };
    onChange({
      ...floorPlan,
      furniture: [...floorPlan.furniture, newFurniture],
    });
  }, [selectedFurnitureType, floorPlan, onChange]);

  const rotateFurniture = useCallback((direction: 1 | -1) => {
    if (!selectedId) return;
    const furniture = floorPlan.furniture.find(f => f.id === selectedId);
    if (!furniture) return;

    onChange({
      ...floorPlan,
      furniture: floorPlan.furniture.map(f =>
        f.id === selectedId
          ? { ...f, rotation: f.rotation + (Math.PI / 4) * direction }
          : f
      ),
    });
  }, [selectedId, floorPlan, onChange]);

  return (
    <div className={`scene-3d ${theme}`}>
      {/* 3D Edit Toolbar */}
      <div className="edit-toolbar-3d">
        <button
          className={`edit-btn ${editTool === 'select' ? 'active' : ''}`}
          onClick={() => setEditTool('select')}
          title="Select"
        >
          👆 Select
        </button>
        <button
          className={`edit-btn ${editTool === 'furniture' ? 'active' : ''}`}
          onClick={() => {
            setEditTool('furniture');
            setShowFurniturePanel(!showFurniturePanel);
          }}
          title="Add Furniture"
        >
          🛋️ Furniture
        </button>
        <button
          className={`edit-btn ${editTool === 'delete' ? 'active' : ''}`}
          onClick={() => setEditTool('delete')}
          title="Delete"
        >
          🗑️ Delete
        </button>
        {selectedId && floorPlan.furniture.some(f => f.id === selectedId) && (
          <>
            <div className="toolbar-separator" />
            <button className="edit-btn" onClick={() => rotateFurniture(-1)} title="Rotate Left">
              ↺ Rotate
            </button>
            <button className="edit-btn" onClick={() => rotateFurniture(1)} title="Rotate Right">
              ↻ Rotate
            </button>
          </>
        )}
      </div>

      {/* Furniture Panel for 3D */}
      {showFurniturePanel && editTool === 'furniture' && (
        <div className="furniture-panel-3d">
          <div className="panel-header">
            <h3>Add Furniture</h3>
            <button className="close-btn" onClick={() => setShowFurniturePanel(false)}>×</button>
          </div>
          <div className="furniture-grid">
            {FURNITURE_OPTIONS.map(({ type, icon, label }) => (
              <button
                key={type}
                className={`furniture-btn ${selectedFurnitureType === type ? 'active' : ''}`}
                onClick={() => {
                  setSelectedFurnitureType(type);
                  addFurnitureAt({ x: 5, z: 5 });
                }}
              >
                <span>{icon}</span>
                <label>{label}</label>
              </button>
            ))}
          </div>
          <p className="hint">Click a furniture to add it to the scene</p>
        </div>
      )}

      {showInstructions && (
        <div className="instructions">
          <button className="close-btn" onClick={() => setShowInstructions(false)}>×</button>
          <h3>🎮 Controls</h3>
          {viewMode === 'firstPerson' ? (
            <ul>
              <li><strong>Click</strong> to start</li>
              <li><strong>WASD</strong> - Move</li>
              <li><strong>Mouse</strong> - Look around</li>
              <li><strong>ESC</strong> - Exit</li>
            </ul>
          ) : (
            <ul>
              <li><strong>Left Click + Drag</strong> - Rotate view</li>
              <li><strong>Right Click + Drag</strong> - Pan</li>
              <li><strong>Scroll</strong> - Zoom in/out</li>
              <li><strong>Click object</strong> - Select</li>
            </ul>
          )}
        </div>
      )}
      <Canvas
        shadows
        camera={{
          position: viewMode === 'firstPerson' ? [3, 1.7, 3] : [15, 10, 15],
          fov: viewMode === 'firstPerson' ? 75 : 50,
          near: 0.1,
          far: 1000,
        }}
      >
        <SceneContent
          floorPlan={floorPlan}
          viewMode={viewMode}
          selectedId={selectedId}
          onSelect={handleSelect}
          theme={theme}
        />
      </Canvas>
    </div>
  );
};

export default Scene3D;
