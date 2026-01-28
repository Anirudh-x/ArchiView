import React, { useRef, useState, useCallback, useEffect } from 'react';
import type { FloorPlan, Wall, Door, Window, Point, DrawingTool, EditorState, Furniture, FurnitureType, Theme } from '../types/floorplan';
import { generateId, snapToGrid, findClosestWall, getPointOnWall, getWallAngle } from '../utils/geometry';
import {
  FiMousePointer,
  FiTrash2,
  FiFile,
  FiDelete,
  FiGrid,
  FiImage
} from 'react-icons/fi';
import {
  GiBrickWall,
  GiDoor,
  GiWindow,
  GiSofa,
  GiTable,
  GiOfficeChair,
  GiBed,
  GiLockers,
  GiRetroController,
  GiCeilingLight,
  GiBookshelf,
  GiDesk,
  GiGasStove,
  GiWashingMachine,
  GiBathtub,
  GiPlantsAndAnimals,
  GiMirrorMirror,
  GiFireplace,
  GiGrandPiano,
  GiDrippingTube
} from 'react-icons/gi';
import {
  MdTableRestaurant,
  MdChair,
  MdMicrowave,
  MdOutlineTableBar,
  MdOutlineWeekend,
  MdRectangle
} from 'react-icons/md';
import { TbArmchair, TbWashDryclean, TbFridge } from 'react-icons/tb';
import { BiCloset } from 'react-icons/bi';
import { LuBath } from 'react-icons/lu';
import { FaToilet } from 'react-icons/fa6';
import './FloorPlanEditor.css';

interface FloorPlanEditorProps {
  floorPlan: FloorPlan;
  onChange: (floorPlan: FloorPlan) => void;
  theme: Theme;
}

const GRID_SIZE = 20;
const WALL_HEIGHT = 3; // meters
const WALL_THICKNESS = 0.2; // meters
const DOOR_WIDTH = 1; // meters
const DOOR_HEIGHT = 2.1; // meters
const WINDOW_WIDTH = 1.2; // meters
const WINDOW_HEIGHT = 1.2; // meters
const WINDOW_ELEVATION = 0.9; // meters from floor

// Icon components for furniture - using React Icons
const FURNITURE_ICON_COMPONENTS: Record<FurnitureType, React.ComponentType> = {
  sofa: GiSofa,
  table: GiTable,
  chair: GiOfficeChair,
  bed: GiBed,
  cabinet: GiLockers,
  tv: GiRetroController,
  lamp: GiCeilingLight,
  bookshelf: GiBookshelf,
  desk: GiDesk,
  refrigerator: TbFridge,
  stove: GiGasStove,
  sink: GiDrippingTube,
  toilet: FaToilet,
  bathtub: GiBathtub,
  plant: GiPlantsAndAnimals,
  rug: MdRectangle,
  wardrobe: BiCloset,
  diningtable: MdTableRestaurant,
  coffeetable: MdOutlineTableBar,
  armchair: TbArmchair,
  ottoman: MdOutlineWeekend,
  dresser: GiLockers,
  nightstand: MdChair,
  mirror: GiMirrorMirror,
  washer: GiWashingMachine,
  dryer: TbWashDryclean,
  dishwasher: GiWashingMachine,
  microwave: MdMicrowave,
  shower: LuBath,
  fireplace: GiFireplace,
  piano: GiGrandPiano,
  aquarium: GiDrippingTube,
};

const FURNITURE_SIZES: Record<FurnitureType, { width: number; height: number }> = {
  sofa: { width: 60, height: 30 },
  table: { width: 40, height: 40 },
  chair: { width: 20, height: 20 },
  bed: { width: 50, height: 70 },
  cabinet: { width: 40, height: 20 },
  tv: { width: 50, height: 10 },
  lamp: { width: 15, height: 15 },
  bookshelf: { width: 40, height: 15 },
  desk: { width: 50, height: 25 },
  refrigerator: { width: 25, height: 25 },
  stove: { width: 30, height: 25 },
  sink: { width: 25, height: 20 },
  toilet: { width: 20, height: 25 },
  bathtub: { width: 30, height: 60 },
  plant: { width: 15, height: 15 },
  rug: { width: 50, height: 40 },
  wardrobe: { width: 50, height: 25 },
  diningtable: { width: 60, height: 40 },
  coffeetable: { width: 35, height: 25 },
  armchair: { width: 30, height: 30 },
  ottoman: { width: 25, height: 25 },
  dresser: { width: 40, height: 20 },
  nightstand: { width: 20, height: 20 },
  mirror: { width: 30, height: 5 },
  washer: { width: 25, height: 25 },
  dryer: { width: 25, height: 25 },
  dishwasher: { width: 25, height: 25 },
  microwave: { width: 20, height: 15 },
  shower: { width: 35, height: 35 },
  fireplace: { width: 50, height: 20 },
  piano: { width: 55, height: 25 },
  aquarium: { width: 40, height: 15 },
};

const FloorPlanEditor: React.FC<FloorPlanEditorProps> = ({ floorPlan, onChange, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [editorState, setEditorState] = useState<EditorState>({
    tool: 'wall',
    isDrawing: false,
    startPoint: null,
    selectedId: null,
    snapToGrid: true,
    selectedFurnitureType: 'sofa',
  });
  const [mousePos, setMousePos] = useState<Point>({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const [showFurniturePanel, setShowFurniturePanel] = useState(false);
  const [backgroundImageEl, setBackgroundImageEl] = useState<HTMLImageElement | null>(null);

  // Load background image when floorPlan.backgroundImage changes
  useEffect(() => {
    if (floorPlan.backgroundImage?.dataUrl) {
      const img = new Image();
      img.onload = () => setBackgroundImageEl(img);
      img.src = floorPlan.backgroundImage.dataUrl;
    } else {
      setBackgroundImageEl(null);
    }
  }, [floorPlan.backgroundImage?.dataUrl]);

  // Resize canvas to fit container
  useEffect(() => {
    const updateSize = () => {
      const container = canvasRef.current?.parentElement;
      if (container) {
        setCanvasSize({
          width: container.clientWidth,
          height: container.clientHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Draw the floor plan
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Theme-based colors
    const bgColor = theme === 'dark' ? '#1a1a2e' : '#ffffff';
    const gridColor = theme === 'dark' ? '#2a2a4e' : '#e5e7eb';
    const crosshairColor = theme === 'dark' ? '#ffffff40' : '#00000040';

    // Clear canvas
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Draw background image if present
    if (backgroundImageEl && floorPlan.backgroundImage) {
      ctx.save();
      ctx.globalAlpha = floorPlan.backgroundImage.opacity;
      const bgImg = floorPlan.backgroundImage;
      const scaledWidth = bgImg.width * bgImg.scale;
      const scaledHeight = bgImg.height * bgImg.scale;
      ctx.drawImage(
        backgroundImageEl,
        bgImg.position.x,
        bgImg.position.y,
        scaledWidth,
        scaledHeight
      );
      ctx.restore();
    }

    // Draw walls
    floorPlan.walls.forEach((wall) => {
      ctx.strokeStyle = wall.id === editorState.selectedId ? '#00ff88' : wall.color;
      ctx.lineWidth = wall.thickness * floorPlan.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wall.start.x, wall.start.y);
      ctx.lineTo(wall.end.x, wall.end.y);
      ctx.stroke();
    });

    // Draw doors
    floorPlan.doors.forEach((door) => {
      ctx.fillStyle = door.id === editorState.selectedId ? '#00ff88' : '#8B4513';
      const doorWidth = door.width * floorPlan.scale;
      ctx.save();
      ctx.translate(door.position.x, door.position.y);
      ctx.rotate(door.rotation);
      ctx.fillRect(-doorWidth / 2, -5, doorWidth, 10);
      // Door swing arc
      ctx.strokeStyle = '#8B451380';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-doorWidth / 2, 0, doorWidth, -Math.PI / 2, 0);
      ctx.stroke();
      ctx.restore();
    });

    // Draw windows
    floorPlan.windows.forEach((window) => {
      ctx.fillStyle = window.id === editorState.selectedId ? '#00ff88' : '#87CEEB';
      const windowWidth = window.width * floorPlan.scale;
      ctx.save();
      ctx.translate(window.position.x, window.position.y);
      ctx.fillRect(-windowWidth / 2, -3, windowWidth, 6);
      ctx.strokeStyle = '#4169E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(-windowWidth / 2, -3, windowWidth, 6);
      ctx.restore();
    });

    // Draw furniture
    floorPlan.furniture.forEach((furniture) => {
      const size = FURNITURE_SIZES[furniture.type];
      ctx.save();
      ctx.translate(furniture.position.x, furniture.position.y);
      ctx.rotate(furniture.rotation);

      // Draw furniture rectangle
      ctx.fillStyle = furniture.id === editorState.selectedId ? '#00ff8840' : (theme === 'dark' ? '#3a3a5e' : '#d1d5db');
      ctx.strokeStyle = furniture.id === editorState.selectedId ? '#00ff88' : (theme === 'dark' ? '#667eea' : '#2563eb');
      ctx.lineWidth = 2;
      ctx.fillRect(-size.width / 2, -size.height / 2, size.width, size.height);
      ctx.strokeRect(-size.width / 2, -size.height / 2, size.width, size.height);

      // Draw furniture label (abbreviated)
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme === 'dark' ? '#ffffff' : '#1a1a1a';
      const label = furniture.type.slice(0, 3).toUpperCase();
      ctx.fillText(label, 0, 0);

      ctx.restore();
    });

    // Draw current wall being created
    if (editorState.isDrawing && editorState.startPoint && editorState.tool === 'wall') {
      ctx.strokeStyle = '#00ff8880';
      ctx.lineWidth = WALL_THICKNESS * floorPlan.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(editorState.startPoint.x, editorState.startPoint.y);
      ctx.lineTo(mousePos.x, mousePos.y);
      ctx.stroke();
    }

    // Draw furniture preview when placing
    if (editorState.tool === 'furniture') {
      const size = FURNITURE_SIZES[editorState.selectedFurnitureType];
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.translate(mousePos.x, mousePos.y);
      ctx.fillStyle = theme === 'dark' ? '#3a3a5e' : '#d1d5db';
      ctx.strokeStyle = theme === 'dark' ? '#667eea' : '#2563eb';
      ctx.lineWidth = 2;
      ctx.fillRect(-size.width / 2, -size.height / 2, size.width, size.height);
      ctx.strokeRect(-size.width / 2, -size.height / 2, size.width, size.height);
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme === 'dark' ? '#ffffff' : '#1a1a1a';
      const label = editorState.selectedFurnitureType.slice(0, 3).toUpperCase();
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    // Draw crosshair at mouse position
    ctx.strokeStyle = crosshairColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mousePos.x - 10, mousePos.y);
    ctx.lineTo(mousePos.x + 10, mousePos.y);
    ctx.moveTo(mousePos.x, mousePos.y - 10);
    ctx.lineTo(mousePos.x, mousePos.y + 10);
    ctx.stroke();

  }, [floorPlan, editorState, mousePos, canvasSize, theme, backgroundImageEl]);

  const getMousePosition = useCallback((e: React.MouseEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    let point: Point = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };

    if (editorState.snapToGrid) {
      point = snapToGrid(point, GRID_SIZE);
    }

    return point;
  }, [editorState.snapToGrid]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const point = getMousePosition(e);

    switch (editorState.tool) {
      case 'wall':
        setEditorState((prev) => ({
          ...prev,
          isDrawing: true,
          startPoint: point,
        }));
        break;

      case 'door': {
        const wall = findClosestWall(point, floorPlan.walls, 20);
        if (wall) {
          const doorPos = getPointOnWall(point, wall);
          const newDoor: Door = {
            id: generateId(),
            position: doorPos,
            width: DOOR_WIDTH,
            height: DOOR_HEIGHT,
            wallId: wall.id,
            rotation: getWallAngle(wall),
          };
          onChange({
            ...floorPlan,
            doors: [...floorPlan.doors, newDoor],
          });
        }
        break;
      }

      case 'window': {
        const wall = findClosestWall(point, floorPlan.walls, 20);
        if (wall) {
          const windowPos = getPointOnWall(point, wall);
          const newWindow: Window = {
            id: generateId(),
            position: windowPos,
            width: WINDOW_WIDTH,
            height: WINDOW_HEIGHT,
            wallId: wall.id,
            elevation: WINDOW_ELEVATION,
          };
          onChange({
            ...floorPlan,
            windows: [...floorPlan.windows, newWindow],
          });
        }
        break;
      }

      case 'furniture': {
        const newFurniture: Furniture = {
          id: generateId(),
          type: editorState.selectedFurnitureType,
          position: point,
          rotation: 0,
          scale: { x: 1, y: 1, z: 1 },
        };
        onChange({
          ...floorPlan,
          furniture: [...floorPlan.furniture, newFurniture],
        });
        break;
      }

      case 'select': {
        // Check if clicking on furniture first
        const clickedFurniture = floorPlan.furniture.find((f) => {
          const size = FURNITURE_SIZES[f.type];
          const dx = point.x - f.position.x;
          const dy = point.y - f.position.y;
          return Math.abs(dx) < size.width / 2 && Math.abs(dy) < size.height / 2;
        });
        if (clickedFurniture) {
          setEditorState((prev) => ({ ...prev, selectedId: clickedFurniture.id }));
          break;
        }
        // Check if clicking on a wall
        const wall = findClosestWall(point, floorPlan.walls, 15);
        if (wall) {
          setEditorState((prev) => ({ ...prev, selectedId: wall.id }));
        } else {
          setEditorState((prev) => ({ ...prev, selectedId: null }));
        }
        break;
      }

      case 'delete': {
        // Check furniture first
        const furnitureToDelete = floorPlan.furniture.find((f) => {
          const size = FURNITURE_SIZES[f.type];
          const dx = point.x - f.position.x;
          const dy = point.y - f.position.y;
          return Math.abs(dx) < size.width / 2 && Math.abs(dy) < size.height / 2;
        });
        if (furnitureToDelete) {
          onChange({
            ...floorPlan,
            furniture: floorPlan.furniture.filter((f) => f.id !== furnitureToDelete.id),
          });
          break;
        }
        // Check walls
        const wallToDelete = findClosestWall(point, floorPlan.walls, 15);
        if (wallToDelete) {
          onChange({
            ...floorPlan,
            walls: floorPlan.walls.filter((w) => w.id !== wallToDelete.id),
            doors: floorPlan.doors.filter((d) => d.wallId !== wallToDelete.id),
            windows: floorPlan.windows.filter((w) => w.wallId !== wallToDelete.id),
          });
        }
        break;
      }
    }
  }, [editorState.tool, editorState.selectedFurnitureType, floorPlan, onChange, getMousePosition]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const point = getMousePosition(e);
    setMousePos(point);
  }, [getMousePosition]);

  const handleMouseUp = useCallback(() => {
    if (editorState.isDrawing && editorState.startPoint && editorState.tool === 'wall') {
      const endPoint = mousePos;

      // Only create wall if it has some length
      if (Math.abs(endPoint.x - editorState.startPoint.x) > 10 ||
        Math.abs(endPoint.y - editorState.startPoint.y) > 10) {
        const newWall: Wall = {
          id: generateId(),
          start: editorState.startPoint,
          end: endPoint,
          height: WALL_HEIGHT,
          thickness: WALL_THICKNESS,
          color: '#e0e0e0',
        };
        onChange({
          ...floorPlan,
          walls: [...floorPlan.walls, newWall],
        });
      }
    }

    setEditorState((prev) => ({
      ...prev,
      isDrawing: false,
      startPoint: null,
    }));
  }, [editorState, mousePos, floorPlan, onChange]);

  const setTool = (tool: DrawingTool) => {
    setEditorState((prev) => ({
      ...prev,
      tool,
      isDrawing: false,
      startPoint: null,
      selectedId: null,
    }));
  };

  const clearAll = () => {
    onChange({
      ...floorPlan,
      walls: [],
      doors: [],
      windows: [],
      rooms: [],
      furniture: [],
    });
  };

  const loadSamplePlan = () => {
    // Create a sample L-shaped apartment
    const baseX = 100;
    const baseY = 100;

    const sampleWalls: Wall[] = [
      // Outer walls
      { id: generateId(), start: { x: baseX, y: baseY }, end: { x: baseX + 400, y: baseY }, height: WALL_HEIGHT, thickness: WALL_THICKNESS, color: '#e0e0e0' },
      { id: generateId(), start: { x: baseX + 400, y: baseY }, end: { x: baseX + 400, y: baseY + 200 }, height: WALL_HEIGHT, thickness: WALL_THICKNESS, color: '#e0e0e0' },
      { id: generateId(), start: { x: baseX + 400, y: baseY + 200 }, end: { x: baseX + 200, y: baseY + 200 }, height: WALL_HEIGHT, thickness: WALL_THICKNESS, color: '#e0e0e0' },
      { id: generateId(), start: { x: baseX + 200, y: baseY + 200 }, end: { x: baseX + 200, y: baseY + 350 }, height: WALL_HEIGHT, thickness: WALL_THICKNESS, color: '#e0e0e0' },
      { id: generateId(), start: { x: baseX + 200, y: baseY + 350 }, end: { x: baseX, y: baseY + 350 }, height: WALL_HEIGHT, thickness: WALL_THICKNESS, color: '#e0e0e0' },
      { id: generateId(), start: { x: baseX, y: baseY + 350 }, end: { x: baseX, y: baseY }, height: WALL_HEIGHT, thickness: WALL_THICKNESS, color: '#e0e0e0' },
      // Inner walls
      { id: generateId(), start: { x: baseX + 200, y: baseY }, end: { x: baseX + 200, y: baseY + 120 }, height: WALL_HEIGHT, thickness: WALL_THICKNESS, color: '#e0e0e0' },
      { id: generateId(), start: { x: baseX, y: baseY + 200 }, end: { x: baseX + 120, y: baseY + 200 }, height: WALL_HEIGHT, thickness: WALL_THICKNESS, color: '#e0e0e0' },
    ];

    onChange({
      ...floorPlan,
      walls: sampleWalls,
      doors: [],
      windows: [],
      rooms: [],
      furniture: [],
    });
  };

  return (
    <div className={`floor-plan-editor ${theme}`}>
      <div className="toolbar">
        <div className="tool-group">
          <button
            className={`tool-btn ${editorState.tool === 'select' ? 'active' : ''}`}
            onClick={() => setTool('select')}
            title="Select (S)"
          >
            <span className="tool-icon"><FiMousePointer /></span>
            Select
          </button>
          <button
            className={`tool-btn ${editorState.tool === 'wall' ? 'active' : ''}`}
            onClick={() => setTool('wall')}
            title="Draw Wall (W)"
          >
            <span className="tool-icon"><GiBrickWall /></span>
            Wall
          </button>
          <button
            className={`tool-btn ${editorState.tool === 'door' ? 'active' : ''}`}
            onClick={() => setTool('door')}
            title="Add Door (D)"
          >
            <span className="tool-icon"><GiDoor /></span>
            Door
          </button>
          <button
            className={`tool-btn ${editorState.tool === 'window' ? 'active' : ''}`}
            onClick={() => setTool('window')}
            title="Add Window (N)"
          >
            <span className="tool-icon"><GiWindow /></span>
            Window
          </button>
          <button
            className={`tool-btn ${editorState.tool === 'furniture' ? 'active' : ''}`}
            onClick={() => {
              setTool('furniture');
              setShowFurniturePanel(!showFurniturePanel);
            }}
            title="Add Furniture (F)"
          >
            <span className="tool-icon"><GiSofa /></span>
            Furniture
          </button>
          <button
            className={`tool-btn ${editorState.tool === 'delete' ? 'active' : ''}`}
            onClick={() => setTool('delete')}
            title="Delete (X)"
          >
            <span className="tool-icon"><FiTrash2 /></span>
            Delete
          </button>
        </div>
        <div className="tool-group">
          <button className="tool-btn" onClick={loadSamplePlan} title="Load Sample">
            <span className="tool-icon"><FiFile /></span>
            Sample
          </button>
          <button className="tool-btn danger" onClick={clearAll} title="Clear All">
            <span className="tool-icon"><FiDelete /></span>
            Clear
          </button>
        </div>
        <div className="tool-group">
          <label className="snap-toggle">
            <input
              type="checkbox"
              checked={editorState.snapToGrid}
              onChange={(e) =>
                setEditorState((prev) => ({ ...prev, snapToGrid: e.target.checked }))
              }
            />
            <FiGrid />
            Snap to Grid
          </label>
        </div>
      </div>

      {/* Furniture Selection Panel */}
      {showFurniturePanel && editorState.tool === 'furniture' && (
        <div className="furniture-panel">
          <div className="furniture-panel-header">
            <h3>Select Furniture</h3>
            <button className="close-panel" onClick={() => setShowFurniturePanel(false)}>×</button>
          </div>
          <div className="furniture-categories">
            <div className="furniture-category">
              <h4>Living Room</h4>
              <div className="furniture-items">
                {(['sofa', 'armchair', 'coffeetable', 'tv', 'bookshelf', 'rug', 'fireplace'] as FurnitureType[]).map((type) => {
                  const IconComponent = FURNITURE_ICON_COMPONENTS[type];
                  return (
                    <button
                      key={type}
                      className={`furniture-item ${editorState.selectedFurnitureType === type ? 'active' : ''}`}
                      onClick={() => setEditorState((prev) => ({ ...prev, selectedFurnitureType: type }))}
                    >
                      <span className="furniture-icon"><IconComponent /></span>
                      <label>{type.charAt(0).toUpperCase() + type.slice(1).replace(/([A-Z])/g, ' $1')}</label>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="furniture-category">
              <h4>Bedroom</h4>
              <div className="furniture-items">
                {(['bed', 'wardrobe', 'dresser', 'nightstand', 'mirror', 'lamp'] as FurnitureType[]).map((type) => {
                  const IconComponent = FURNITURE_ICON_COMPONENTS[type];
                  return (
                    <button
                      key={type}
                      className={`furniture-item ${editorState.selectedFurnitureType === type ? 'active' : ''}`}
                      onClick={() => setEditorState((prev) => ({ ...prev, selectedFurnitureType: type }))}
                    >
                      <span className="furniture-icon"><IconComponent /></span>
                      <label>{type.charAt(0).toUpperCase() + type.slice(1)}</label>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="furniture-category">
              <h4>Dining Room</h4>
              <div className="furniture-items">
                {(['diningtable', 'chair', 'cabinet'] as FurnitureType[]).map((type) => {
                  const IconComponent = FURNITURE_ICON_COMPONENTS[type];
                  return (
                    <button
                      key={type}
                      className={`furniture-item ${editorState.selectedFurnitureType === type ? 'active' : ''}`}
                      onClick={() => setEditorState((prev) => ({ ...prev, selectedFurnitureType: type }))}
                    >
                      <span className="furniture-icon"><IconComponent /></span>
                      <label>{type.charAt(0).toUpperCase() + type.slice(1).replace('diningtable', 'Dining Table')}</label>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="furniture-category">
              <h4>Kitchen</h4>
              <div className="furniture-items">
                {(['refrigerator', 'stove', 'sink', 'dishwasher', 'microwave', 'table', 'chair'] as FurnitureType[]).map((type) => {
                  const IconComponent = FURNITURE_ICON_COMPONENTS[type];
                  return (
                    <button
                      key={type}
                      className={`furniture-item ${editorState.selectedFurnitureType === type ? 'active' : ''}`}
                      onClick={() => setEditorState((prev) => ({ ...prev, selectedFurnitureType: type }))}
                    >
                      <span className="furniture-icon"><IconComponent /></span>
                      <label>{type.charAt(0).toUpperCase() + type.slice(1)}</label>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="furniture-category">
              <h4>Bathroom</h4>
              <div className="furniture-items">
                {(['toilet', 'bathtub', 'shower', 'sink'] as FurnitureType[]).map((type) => {
                  const IconComponent = FURNITURE_ICON_COMPONENTS[type];
                  return (
                    <button
                      key={type}
                      className={`furniture-item ${editorState.selectedFurnitureType === type ? 'active' : ''}`}
                      onClick={() => setEditorState((prev) => ({ ...prev, selectedFurnitureType: type }))}
                    >
                      <span className="furniture-icon"><IconComponent /></span>
                      <label>{type.charAt(0).toUpperCase() + type.slice(1)}</label>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="furniture-category">
              <h4>Office</h4>
              <div className="furniture-items">
                {(['desk', 'chair', 'bookshelf', 'lamp'] as FurnitureType[]).map((type) => {
                  const IconComponent = FURNITURE_ICON_COMPONENTS[type];
                  return (
                    <button
                      key={type}
                      className={`furniture-item ${editorState.selectedFurnitureType === type ? 'active' : ''}`}
                      onClick={() => setEditorState((prev) => ({ ...prev, selectedFurnitureType: type }))}
                    >
                      <span className="furniture-icon"><IconComponent /></span>
                      <label>{type.charAt(0).toUpperCase() + type.slice(1)}</label>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="furniture-category">
              <h4>Laundry</h4>
              <div className="furniture-items">
                {(['washer', 'dryer'] as FurnitureType[]).map((type) => {
                  const IconComponent = FURNITURE_ICON_COMPONENTS[type];
                  return (
                    <button
                      key={type}
                      className={`furniture-item ${editorState.selectedFurnitureType === type ? 'active' : ''}`}
                      onClick={() => setEditorState((prev) => ({ ...prev, selectedFurnitureType: type }))}
                    >
                      <span className="furniture-icon"><IconComponent /></span>
                      <label>{type.charAt(0).toUpperCase() + type.slice(1)}</label>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="furniture-category">
              <h4>Decor</h4>
              <div className="furniture-items">
                {(['plant', 'rug', 'lamp', 'mirror', 'piano', 'aquarium'] as FurnitureType[]).map((type) => {
                  const IconComponent = FURNITURE_ICON_COMPONENTS[type];
                  return (
                    <button
                      key={type}
                      className={`furniture-item ${editorState.selectedFurnitureType === type ? 'active' : ''}`}
                      onClick={() => setEditorState((prev) => ({ ...prev, selectedFurnitureType: type }))}
                    >
                      <span className="furniture-icon"><IconComponent /></span>
                      <label>{type.charAt(0).toUpperCase() + type.slice(1)}</label>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Background Image Controls */}
      {floorPlan.backgroundImage && (
        <div className="background-controls">
          <div className="background-controls-header">
            <h3><FiImage /> Background Image</h3>
            <button
              className="remove-bg-btn"
              onClick={() => onChange({ ...floorPlan, backgroundImage: undefined })}
              title="Remove background"
            >
              ×
            </button>
          </div>
          <div className="background-control-item">
            <label>Opacity: {Math.round(floorPlan.backgroundImage.opacity * 100)}%</label>
            <input
              type="range"
              min="0"
              max="100"
              value={floorPlan.backgroundImage.opacity * 100}
              onChange={(e) => {
                const newOpacity = Number(e.target.value) / 100;
                onChange({
                  ...floorPlan,
                  backgroundImage: { ...floorPlan.backgroundImage!, opacity: newOpacity },
                });
              }}
            />
          </div>
          <div className="background-control-item">
            <label>Scale: {Math.round(floorPlan.backgroundImage.scale * 100)}%</label>
            <input
              type="range"
              min="10"
              max="200"
              value={floorPlan.backgroundImage.scale * 100}
              onChange={(e) => {
                const newScale = Number(e.target.value) / 100;
                onChange({
                  ...floorPlan,
                  backgroundImage: { ...floorPlan.backgroundImage!, scale: newScale },
                });
              }}
            />
          </div>
          <div className="background-control-item position-controls">
            <label>Position:</label>
            <div className="position-buttons">
              <button
                onClick={() =>
                  onChange({
                    ...floorPlan,
                    backgroundImage: {
                      ...floorPlan.backgroundImage!,
                      position: { ...floorPlan.backgroundImage!.position, y: floorPlan.backgroundImage!.position.y - 20 },
                    },
                  })
                }
              >
                ↑
              </button>
              <div className="horizontal-btns">
                <button
                  onClick={() =>
                    onChange({
                      ...floorPlan,
                      backgroundImage: {
                        ...floorPlan.backgroundImage!,
                        position: { ...floorPlan.backgroundImage!.position, x: floorPlan.backgroundImage!.position.x - 20 },
                      },
                    })
                  }
                >
                  ←
                </button>
                <button
                  onClick={() =>
                    onChange({
                      ...floorPlan,
                      backgroundImage: {
                        ...floorPlan.backgroundImage!,
                        position: { x: 0, y: 0 },
                      },
                    })
                  }
                >
                  ⊙
                </button>
                <button
                  onClick={() =>
                    onChange({
                      ...floorPlan,
                      backgroundImage: {
                        ...floorPlan.backgroundImage!,
                        position: { ...floorPlan.backgroundImage!.position, x: floorPlan.backgroundImage!.position.x + 20 },
                      },
                    })
                  }
                >
                  →
                </button>
              </div>
              <button
                onClick={() =>
                  onChange({
                    ...floorPlan,
                    backgroundImage: {
                      ...floorPlan.backgroundImage!,
                      position: { ...floorPlan.backgroundImage!.position, y: floorPlan.backgroundImage!.position.y + 20 },
                    },
                  })
                }
              >
                ↓
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="canvas-container">
        <canvas
          ref={canvasRef}
          width={canvasSize.width}
          height={canvasSize.height}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>
      <div className="status-bar">
        <span>Tool: {editorState.tool}</span>
        <span>Position: ({Math.round(mousePos.x)}, {Math.round(mousePos.y)})</span>
        <span>Walls: {floorPlan.walls.length}</span>
        <span>Doors: {floorPlan.doors.length}</span>
        <span>Windows: {floorPlan.windows.length}</span>
        <span>Furniture: {floorPlan.furniture.length}</span>
      </div>
    </div>
  );
};

export default FloorPlanEditor;
