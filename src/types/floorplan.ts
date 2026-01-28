export interface Point {
  x: number;
  y: number;
}

export interface Wall {
  id: string;
  start: Point;
  end: Point;
  height: number;
  thickness: number;
  color: string;
}

export interface Door {
  id: string;
  position: Point;
  width: number;
  height: number;
  wallId: string;
  rotation: number;
}

export interface Window {
  id: string;
  position: Point;
  width: number;
  height: number;
  wallId: string;
  elevation: number;
}

export interface Room {
  id: string;
  name: string;
  walls: string[];
  floorColor: string;
  ceilingColor: string;
}

export type FurnitureType =
  | 'sofa'
  | 'table'
  | 'chair'
  | 'bed'
  | 'cabinet'
  | 'tv'
  | 'lamp'
  | 'bookshelf'
  | 'desk'
  | 'refrigerator'
  | 'stove'
  | 'sink'
  | 'toilet'
  | 'bathtub'
  | 'plant'
  | 'rug'
  | 'wardrobe'
  | 'diningtable'
  | 'coffeetable'
  | 'armchair'
  | 'ottoman'
  | 'dresser'
  | 'nightstand'
  | 'mirror'
  | 'washer'
  | 'dryer'
  | 'dishwasher'
  | 'microwave'
  | 'shower'
  | 'fireplace'
  | 'piano'
  | 'aquarium';

export interface Furniture {
  id: string;
  type: FurnitureType;
  position: Point;
  rotation: number;
  scale: { x: number; y: number; z: number };
}

export interface BackgroundImage {
  dataUrl: string;
  width: number;
  height: number;
  opacity: number;
  position: Point;
  scale: number;
}

export interface FloorPlan {
  walls: Wall[];
  doors: Door[];
  windows: Window[];
  rooms: Room[];
  furniture: Furniture[];
  gridSize: number;
  scale: number;
  backgroundImage?: BackgroundImage;
}

export type DrawingTool = 'select' | 'wall' | 'door' | 'window' | 'delete' | 'room' | 'furniture';

export interface EditorState {
  tool: DrawingTool;
  isDrawing: boolean;
  startPoint: Point | null;
  selectedId: string | null;
  snapToGrid: boolean;
  selectedFurnitureType: FurnitureType;
}

export type Theme = 'light' | 'dark';
