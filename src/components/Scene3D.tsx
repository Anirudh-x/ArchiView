import React, { useRef, useMemo, useEffect, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import * as THREE from 'three';
import type { FloorPlan, Wall, Door, Window, Furniture, FurnitureType, Theme } from '../types/floorplan';
import { generateId } from '../utils/geometry';
import { FiMousePointer, FiTrash2, FiMove } from 'react-icons/fi';
import { GiBrickWall, GiDoor, GiWindow } from 'react-icons/gi';
import {
  GiSofa, GiBed, GiLockers, GiRetroController, GiCeilingLight, GiBookshelf,
  GiDesk, GiGasStove, GiWashingMachine, GiBathtub,
  GiPlantsAndAnimals, GiMirrorMirror, GiFireplace, GiGrandPiano, GiDrippingTube,
  GiTable, GiOfficeChair
} from 'react-icons/gi';
import { MdTableRestaurant, MdChair, MdMicrowave, MdOutlineTableBar, MdOutlineWeekend, MdRectangle } from 'react-icons/md';
import { TbArmchair, TbWashDryclean, TbRotateClockwise, TbRotate, TbFridge } from 'react-icons/tb';
import { BiCloset } from 'react-icons/bi';
import { LuBath } from 'react-icons/lu';
import { FaToilet } from 'react-icons/fa6';
import './Scene3D.css';

interface Scene3DProps {
  floorPlan: FloorPlan;
  viewMode: 'orbit' | 'firstPerson';
  onChange: (floorPlan: FloorPlan) => void;
  theme: Theme;
}

type EditTool3D = 'select' | 'move' | 'delete' | 'furniture' | 'wall' | 'door' | 'window';

// First Person Controls Component - Custom implementation without PointerLockControls
const FirstPersonControls: React.FC = () => {
  const { camera, gl } = useThree();
  const moveSpeed = 0.1;
  const lookSpeed = 0.002;
  const keys = useRef<{ [key: string]: boolean }>({});
  const isPointerLocked = useRef(false);
  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  useEffect(() => {
    // Set initial camera position and FOV for first person view
    camera.position.set(5, 1.7, 5);
    euler.current.setFromQuaternion(camera.quaternion);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 75;
      camera.updateProjectionMatrix();
    }
  }, [camera]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isPointerLocked.current) return;

      euler.current.y -= e.movementX * lookSpeed;
      euler.current.x -= e.movementY * lookSpeed;
      euler.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, euler.current.x));

      camera.quaternion.setFromEuler(euler.current);
    };

    const handlePointerLockChange = () => {
      isPointerLocked.current = document.pointerLockElement === gl.domElement;
    };

    const handleCanvasClick = () => {
      if (!isPointerLocked.current) {
        gl.domElement.requestPointerLock();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    gl.domElement.addEventListener('click', handleCanvasClick);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      gl.domElement.removeEventListener('click', handleCanvasClick);
      // Exit pointer lock on unmount
      if (document.pointerLockElement === gl.domElement) {
        document.exitPointerLock();
      }
    };
  }, [camera, gl.domElement]);

  useFrame(() => {
    if (!isPointerLocked.current) return;

    const direction = new THREE.Vector3();
    const right = new THREE.Vector3();

    camera.getWorldDirection(direction);
    direction.y = 0;
    direction.normalize();

    right.crossVectors(direction, new THREE.Vector3(0, 1, 0)).normalize();

    if (keys.current['KeyW']) {
      camera.position.addScaledVector(direction, moveSpeed);
    }
    if (keys.current['KeyS']) {
      camera.position.addScaledVector(direction, -moveSpeed);
    }
    if (keys.current['KeyA']) {
      camera.position.addScaledVector(right, -moveSpeed);
    }
    if (keys.current['KeyD']) {
      camera.position.addScaledVector(right, moveSpeed);
    }

    // Clamp Y position to prevent flying
    camera.position.y = 1.7;
  });

  return null;
};

// Orbit Controls with better navigation
const OrbitControls: React.FC = () => {
  const { camera } = useThree();
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });
  const target = useRef(new THREE.Vector3(0, 0, 0));
  const spherical = useRef(new THREE.Spherical(15, Math.PI / 3, 0));

  useEffect(() => {
    // Reset FOV for orbit mode
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 50;
      camera.updateProjectionMatrix();
    }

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
  wardrobe: { color: '#5D4037', height: 2.2, width: 1.6, depth: 0.6 },
  diningtable: { color: '#6D4C41', height: 0.75, width: 1.8, depth: 1.0 },
  coffeetable: { color: '#3E2723', height: 0.45, width: 1.2, depth: 0.6 },
  armchair: { color: '#4E342E', height: 0.9, width: 0.9, depth: 0.85 },
  ottoman: { color: '#5D4037', height: 0.4, width: 0.6, depth: 0.6 },
  dresser: { color: '#6D4C41', height: 0.85, width: 1.2, depth: 0.5 },
  nightstand: { color: '#5D4037', height: 0.55, width: 0.45, depth: 0.4 },
  mirror: { color: '#E8E8E8', height: 1.5, width: 0.8, depth: 0.05 },
  washer: { color: '#ECEFF1', height: 0.9, width: 0.6, depth: 0.6 },
  dryer: { color: '#ECEFF1', height: 0.9, width: 0.6, depth: 0.6 },
  dishwasher: { color: '#90A4AE', height: 0.85, width: 0.6, depth: 0.6 },
  microwave: { color: '#37474F', height: 0.35, width: 0.5, depth: 0.4 },
  shower: { color: '#B3E5FC', height: 2.2, width: 0.9, depth: 0.9 },
  fireplace: { color: '#4E342E', height: 1.2, width: 1.4, depth: 0.4 },
  piano: { color: '#1A1A1A', height: 1.0, width: 1.5, depth: 0.6 },
  aquarium: { color: '#00BCD4', height: 0.5, width: 1.0, depth: 0.4 },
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



// Main Scene Content
const SceneContent: React.FC<{
  floorPlan: FloorPlan;
  viewMode: 'orbit' | 'firstPerson';
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  theme: Theme;
  editTool: EditTool3D;
  onPlaceItem: (position: THREE.Vector3) => void;
  onPlaceWall: (wall: Wall) => void;
  onMoveItem: (id: string, position: THREE.Vector3) => void;
  wallStart: THREE.Vector3 | null;
  setWallStart: (pos: THREE.Vector3 | null) => void;
  previewPosition: THREE.Vector3 | null;
  setPreviewPosition: (pos: THREE.Vector3 | null) => void;
  selectedFurnitureType: FurnitureType;
  draggedId: string | null;
  setDraggedId: (id: string | null) => void;
}> = ({
  floorPlan,
  viewMode,
  selectedId,
  onSelect,
  theme,
  editTool,
  onPlaceItem,
  onPlaceWall,
  onMoveItem,
  wallStart,
  setWallStart,
  previewPosition,
  setPreviewPosition,
  selectedFurnitureType,
  draggedId,
  setDraggedId,
}) => {
    const floorSize = 30; // meters
    const { camera, raycaster, pointer } = useThree();
    const floorRef = useRef<THREE.Mesh>(null);

    // Snap position to grid
    const snapToGrid = (pos: THREE.Vector3, gridSize: number = 0.5): THREE.Vector3 => {
      return new THREE.Vector3(
        Math.round(pos.x / gridSize) * gridSize,
        pos.y,
        Math.round(pos.z / gridSize) * gridSize
      );
    };

    // Get intersection with floor
    const getFloorIntersection = useCallback((): THREE.Vector3 | null => {
      if (!floorRef.current) return null;
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObject(floorRef.current);
      if (intersects.length > 0) {
        return snapToGrid(intersects[0].point);
      }
      return null;
    }, [camera, raycaster, pointer]);

    // Handle pointer move for preview
    useFrame(() => {
      if (viewMode === 'firstPerson') return;
      if (editTool === 'furniture' || editTool === 'wall' || editTool === 'door' || editTool === 'window' || draggedId) {
        const intersection = getFloorIntersection();
        if (intersection) {
          setPreviewPosition(intersection);
        }
      }
    });

    // Handle floor click for placing items
    const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
      if (viewMode === 'firstPerson') return;
      e.stopPropagation();

      const point = snapToGrid(e.point);

      if (editTool === 'wall') {
        if (!wallStart) {
          // Set the start point
          setWallStart(point.clone());
        } else {
          // Create the wall with the captured wallStart
          const newWall: Wall = {
            id: generateId(),
            start: { x: wallStart.x * floorPlan.scale, y: wallStart.z * floorPlan.scale },
            end: { x: point.x * floorPlan.scale, y: point.z * floorPlan.scale },
            thickness: 0.2,
            height: 3,
            color: '#f5f5f5',
          };
          onPlaceWall(newWall);
          setWallStart(null);
        }
      } else if (editTool === 'furniture' || editTool === 'door' || editTool === 'window') {
        onPlaceItem(point);
      } else if (draggedId) {
        onMoveItem(draggedId, point);
        setDraggedId(null);
      } else {
        onSelect(null);
      }
    };

    // Handle furniture/item pointer down for moving
    const handleItemPointerDown = (id: string, e: ThreeEvent<PointerEvent>) => {
      if (viewMode === 'firstPerson') return;
      e.stopPropagation();

      if (editTool === 'move') {
        setDraggedId(id);
      } else if (editTool === 'delete') {
        onSelect(id);
      } else {
        onSelect(id);
      }
    };

    // Preview ghost for wall building
    const renderWallPreview = () => {
      if (editTool !== 'wall' || !previewPosition) return null;

      if (wallStart) {
        // Show wall from start to current position
        const dx = previewPosition.x - wallStart.x;
        const dz = previewPosition.z - wallStart.z;
        const length = Math.sqrt(dx * dx + dz * dz);
        const angle = Math.atan2(dz, dx);
        const centerX = (wallStart.x + previewPosition.x) / 2;
        const centerZ = (wallStart.z + previewPosition.z) / 2;

        return (
          <mesh
            position={[centerX, 1.5, centerZ]}
            rotation={[0, -angle, 0]}
          >
            <boxGeometry args={[length, 3, 0.2]} />
            <meshStandardMaterial color="#00ff88" transparent opacity={0.5} />
          </mesh>
        );
      } else {
        // Show start point indicator
        return (
          <mesh position={[previewPosition.x, 0.1, previewPosition.z]}>
            <cylinderGeometry args={[0.3, 0.3, 0.2, 16]} />
            <meshStandardMaterial color="#00ff88" transparent opacity={0.7} />
          </mesh>
        );
      }
    };

    // Preview ghost for furniture
    const renderFurniturePreview = () => {
      if (editTool !== 'furniture' || !previewPosition) return null;
      const config = FURNITURE_3D_CONFIG[selectedFurnitureType];

      return (
        <mesh position={[previewPosition.x, config.height / 2, previewPosition.z]}>
          <boxGeometry args={[config.width, config.height, config.depth]} />
          <meshStandardMaterial color="#00ff88" transparent opacity={0.5} />
        </mesh>
      );
    };

    // Preview ghost for door
    const renderDoorPreview = () => {
      if (editTool !== 'door' || !previewPosition) return null;

      return (
        <mesh position={[previewPosition.x, 1.05, previewPosition.z]}>
          <boxGeometry args={[1, 2.1, 0.1]} />
          <meshStandardMaterial color="#8B4513" transparent opacity={0.5} />
        </mesh>
      );
    };

    // Preview ghost for window
    const renderWindowPreview = () => {
      if (editTool !== 'window' || !previewPosition) return null;

      return (
        <mesh position={[previewPosition.x, 1.5, previewPosition.z]}>
          <boxGeometry args={[1.2, 1.2, 0.05]} />
          <meshStandardMaterial color="#87CEEB" transparent opacity={0.5} />
        </mesh>
      );
    };

    // Dragged item preview
    const renderDragPreview = () => {
      if (!draggedId || !previewPosition) return null;

      const furniture = floorPlan.furniture.find(f => f.id === draggedId);
      if (furniture) {
        const config = FURNITURE_3D_CONFIG[furniture.type];
        return (
          <mesh position={[previewPosition.x, config.height / 2, previewPosition.z]} rotation={[0, furniture.rotation, 0]}>
            <boxGeometry args={[config.width, config.height, config.depth]} />
            <meshStandardMaterial color="#ffff00" transparent opacity={0.5} />
          </mesh>
        );
      }
      return null;
    };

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

        {/* Interactive Floor */}
        <mesh
          ref={floorRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[floorSize / 2, 0, floorSize / 2]}
          receiveShadow
          onClick={handleFloorClick}
        >
          <planeGeometry args={[floorSize, floorSize]} />
          <meshStandardMaterial color={theme === 'dark' ? '#3a3a5e' : '#e8d4b8'} roughness={0.9} />
        </mesh>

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

        {/* Furniture with drag support */}
        {floorPlan.furniture.map((f) => (
          <group key={f.id} onPointerDown={(e) => handleItemPointerDown(f.id, e)}>
            <Furniture3D
              furniture={f}
              scale={floorPlan.scale}
              isSelected={selectedId === f.id || draggedId === f.id}
              onClick={() => { }}
            />
          </group>
        ))}

        {/* Preview elements */}
        {renderWallPreview()}
        {renderFurniturePreview()}
        {renderDoorPreview()}
        {renderWindowPreview()}
        {renderDragPreview()}

        {/* Grid helper */}
        <gridHelper
          args={[floorSize, floorSize, theme === 'dark' ? '#444444' : '#999999', theme === 'dark' ? '#333333' : '#cccccc']}
          position={[floorSize / 2, 0.01, floorSize / 2]}
        />

        {/* Controls */}
        {viewMode === 'firstPerson' ? <FirstPersonControls /> : <OrbitControls />}
      </>
    );
  };

// Icon components for furniture options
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

const FURNITURE_OPTIONS: { type: FurnitureType; label: string }[] = [
  { type: 'sofa', label: 'Sofa' },
  { type: 'armchair', label: 'Armchair' },
  { type: 'coffeetable', label: 'Coffee Table' },
  { type: 'table', label: 'Table' },
  { type: 'chair', label: 'Chair' },
  { type: 'bed', label: 'Bed' },
  { type: 'wardrobe', label: 'Wardrobe' },
  { type: 'dresser', label: 'Dresser' },
  { type: 'nightstand', label: 'Nightstand' },
  { type: 'cabinet', label: 'Cabinet' },
  { type: 'tv', label: 'TV' },
  { type: 'lamp', label: 'Lamp' },
  { type: 'bookshelf', label: 'Bookshelf' },
  { type: 'desk', label: 'Desk' },
  { type: 'diningtable', label: 'Dining Table' },
  { type: 'refrigerator', label: 'Fridge' },
  { type: 'stove', label: 'Stove' },
  { type: 'sink', label: 'Sink' },
  { type: 'microwave', label: 'Microwave' },
  { type: 'dishwasher', label: 'Dishwasher' },
  { type: 'toilet', label: 'Toilet' },
  { type: 'bathtub', label: 'Bathtub' },
  { type: 'shower', label: 'Shower' },
  { type: 'washer', label: 'Washer' },
  { type: 'dryer', label: 'Dryer' },
  { type: 'plant', label: 'Plant' },
  { type: 'rug', label: 'Rug' },
  { type: 'mirror', label: 'Mirror' },
  { type: 'fireplace', label: 'Fireplace' },
  { type: 'piano', label: 'Piano' },
  { type: 'aquarium', label: 'Aquarium' },
  { type: 'ottoman', label: 'Ottoman' },
];

const Scene3D: React.FC<Scene3DProps> = ({ floorPlan, viewMode, onChange, theme }) => {
  const [showInstructions, setShowInstructions] = useState(true);
  const [editTool, setEditTool] = useState<EditTool3D>('select');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedFurnitureType, setSelectedFurnitureType] = useState<FurnitureType>('sofa');
  const [showFurniturePanel, setShowFurniturePanel] = useState(false);
  const [wallStart, setWallStart] = useState<THREE.Vector3 | null>(null);
  const [previewPosition, setPreviewPosition] = useState<THREE.Vector3 | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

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

  // Place item at position
  const handlePlaceItem = useCallback((position: THREE.Vector3) => {
    if (editTool === 'furniture') {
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
    } else if (editTool === 'wall' && wallStart) {
      const newWall: Wall = {
        id: generateId(),
        start: { x: wallStart.x * floorPlan.scale, y: wallStart.z * floorPlan.scale },
        end: { x: position.x * floorPlan.scale, y: position.z * floorPlan.scale },
        thickness: 0.2,
        height: 3,
        color: '#f5f5f5',
      };
      onChange({
        ...floorPlan,
        walls: [...floorPlan.walls, newWall],
      });
    } else if (editTool === 'door') {
      const newDoor: Door = {
        id: generateId(),
        wallId: '',
        position: { x: position.x * floorPlan.scale, y: position.z * floorPlan.scale },
        width: 1,
        height: 2.1,
        rotation: 0,
      };
      onChange({
        ...floorPlan,
        doors: [...floorPlan.doors, newDoor],
      });
    } else if (editTool === 'window') {
      const newWindow: Window = {
        id: generateId(),
        wallId: '',
        position: { x: position.x * floorPlan.scale, y: position.z * floorPlan.scale },
        width: 1.2,
        height: 1.2,
        elevation: 0.9,
      };
      onChange({
        ...floorPlan,
        windows: [...floorPlan.windows, newWindow],
      });
    }
  }, [editTool, selectedFurnitureType, floorPlan, onChange, wallStart]);

  // Place wall directly
  const handlePlaceWall = useCallback((wall: Wall) => {
    onChange({
      ...floorPlan,
      walls: [...floorPlan.walls, wall],
    });
  }, [floorPlan, onChange]);

  // Move item to new position
  const handleMoveItem = useCallback((id: string, position: THREE.Vector3) => {
    const furniture = floorPlan.furniture.find(f => f.id === id);
    if (furniture) {
      onChange({
        ...floorPlan,
        furniture: floorPlan.furniture.map(f =>
          f.id === id
            ? { ...f, position: { x: position.x * floorPlan.scale, y: position.z * floorPlan.scale } }
            : f
        ),
      });
    }

    const door = floorPlan.doors.find(d => d.id === id);
    if (door) {
      onChange({
        ...floorPlan,
        doors: floorPlan.doors.map(d =>
          d.id === id
            ? { ...d, position: { x: position.x * floorPlan.scale, y: position.z * floorPlan.scale } }
            : d
        ),
      });
    }
  }, [floorPlan, onChange]);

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
          onClick={() => { setEditTool('select'); setWallStart(null); }}
          title="Select"
        >
          <FiMousePointer /> Select
        </button>
        <button
          className={`edit-btn ${editTool === 'move' ? 'active' : ''}`}
          onClick={() => { setEditTool('move'); setWallStart(null); }}
          title="Move"
        >
          <FiMove /> Move
        </button>
        <div className="toolbar-separator" />
        <button
          className={`edit-btn ${editTool === 'wall' ? 'active' : ''}`}
          onClick={() => { setEditTool('wall'); setShowFurniturePanel(false); }}
          title="Add Wall (Click two points)"
        >
          <GiBrickWall /> Wall
        </button>
        <button
          className={`edit-btn ${editTool === 'door' ? 'active' : ''}`}
          onClick={() => { setEditTool('door'); setWallStart(null); setShowFurniturePanel(false); }}
          title="Add Door"
        >
          <GiDoor /> Door
        </button>
        <button
          className={`edit-btn ${editTool === 'window' ? 'active' : ''}`}
          onClick={() => { setEditTool('window'); setWallStart(null); setShowFurniturePanel(false); }}
          title="Add Window"
        >
          <GiWindow /> Window
        </button>
        <button
          className={`edit-btn ${editTool === 'furniture' ? 'active' : ''}`}
          onClick={() => {
            setEditTool('furniture');
            setWallStart(null);
            setShowFurniturePanel(!showFurniturePanel);
          }}
          title="Add Furniture"
        >
          <GiSofa /> Furniture
        </button>
        <div className="toolbar-separator" />
        <button
          className={`edit-btn ${editTool === 'delete' ? 'active' : ''}`}
          onClick={() => { setEditTool('delete'); setWallStart(null); }}
          title="Delete"
        >
          <FiTrash2 /> Delete
        </button>
        {selectedId && floorPlan.furniture.some(f => f.id === selectedId) && (
          <>
            <div className="toolbar-separator" />
            <button className="edit-btn" onClick={() => rotateFurniture(-1)} title="Rotate Left">
              <TbRotate /> Rotate
            </button>
            <button className="edit-btn" onClick={() => rotateFurniture(1)} title="Rotate Right">
              <TbRotateClockwise /> Rotate
            </button>
          </>
        )}
      </div>

      {/* Tool hint */}
      {editTool === 'wall' && (
        <div className="tool-hint">
          {wallStart ? 'Click to set wall end point' : 'Click to set wall start point'}
        </div>
      )}
      {editTool === 'move' && (
        <div className="tool-hint">
          Click on furniture to pick it up, then click to place
        </div>
      )}

      {/* Furniture Panel for 3D */}
      {showFurniturePanel && editTool === 'furniture' && (
        <div className="furniture-panel-3d">
          <div className="panel-header">
            <h3>Add Furniture</h3>
            <button className="close-btn" onClick={() => setShowFurniturePanel(false)}>×</button>
          </div>
          <div className="furniture-grid">
            {FURNITURE_OPTIONS.map(({ type, label }) => {
              const IconComponent = FURNITURE_ICON_COMPONENTS[type];
              return (
                <button
                  key={type}
                  className={`furniture-btn ${selectedFurnitureType === type ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedFurnitureType(type);
                    addFurnitureAt({ x: 5, z: 5 });
                  }}
                >
                  <span className="furniture-icon"><IconComponent /></span>
                  <label>{label}</label>
                </button>
              );
            })}
          </div>
          <p className="hint">Click a furniture to add it to the scene</p>
        </div>
      )}

      {/* Crosshair for first-person mode */}
      {viewMode === 'firstPerson' && (
        <div className="crosshair">
          <div className="crosshair-dot"></div>
          <div className="crosshair-line crosshair-top"></div>
          <div className="crosshair-line crosshair-bottom"></div>
          <div className="crosshair-line crosshair-left"></div>
          <div className="crosshair-line crosshair-right"></div>
        </div>
      )}

      {showInstructions && (
        <div className="instructions">
          <button className="close-btn" onClick={() => setShowInstructions(false)}>×</button>
          <h3>Controls</h3>
          {viewMode === 'firstPerson' ? (
            <ul>
              <li><strong>Click canvas</strong> to start walking</li>
              <li><strong>WASD</strong> - Move</li>
              <li><strong>Mouse</strong> - Look around</li>
              <li><strong>ESC</strong> - Exit pointer lock</li>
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
          position: [15, 10, 15],
          fov: 50,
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
          editTool={editTool}
          onPlaceItem={handlePlaceItem}
          onPlaceWall={handlePlaceWall}
          onMoveItem={handleMoveItem}
          wallStart={wallStart}
          setWallStart={setWallStart}
          previewPosition={previewPosition}
          setPreviewPosition={setPreviewPosition}
          selectedFurnitureType={selectedFurnitureType}
          draggedId={draggedId}
          setDraggedId={setDraggedId}
        />
      </Canvas>
    </div>
  );
};

export default Scene3D;
