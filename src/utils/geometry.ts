import type { Point, Wall } from '../types/floorplan';

// Generate unique IDs
export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 11);
};

// Calculate distance between two points
export const distance = (p1: Point, p2: Point): number => {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

// Snap point to grid
export const snapToGrid = (point: Point, gridSize: number): Point => {
  return {
    x: Math.round(point.x / gridSize) * gridSize,
    y: Math.round(point.y / gridSize) * gridSize,
  };
};

// Calculate wall angle
export const getWallAngle = (wall: Wall): number => {
  return Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);
};

// Get wall length
export const getWallLength = (wall: Wall): number => {
  return distance(wall.start, wall.end);
};

// Check if point is near a line segment
export const pointNearLine = (
  point: Point,
  lineStart: Point,
  lineEnd: Point,
  threshold: number
): boolean => {
  const lineLength = distance(lineStart, lineEnd);
  if (lineLength === 0) return distance(point, lineStart) < threshold;

  const t = Math.max(
    0,
    Math.min(
      1,
      ((point.x - lineStart.x) * (lineEnd.x - lineStart.x) +
        (point.y - lineStart.y) * (lineEnd.y - lineStart.y)) /
      (lineLength * lineLength)
    )
  );

  const projection: Point = {
    x: lineStart.x + t * (lineEnd.x - lineStart.x),
    y: lineStart.y + t * (lineEnd.y - lineStart.y),
  };

  return distance(point, projection) < threshold;
};

// Find the closest wall to a point
export const findClosestWall = (
  point: Point,
  walls: Wall[],
  threshold: number
): Wall | null => {
  for (const wall of walls) {
    if (pointNearLine(point, wall.start, wall.end, threshold)) {
      return wall;
    }
  }
  return null;
};

// Get point on wall closest to given point
export const getPointOnWall = (point: Point, wall: Wall): Point => {
  const lineLength = distance(wall.start, wall.end);
  if (lineLength === 0) return wall.start;

  const t = Math.max(
    0,
    Math.min(
      1,
      ((point.x - wall.start.x) * (wall.end.x - wall.start.x) +
        (point.y - wall.start.y) * (wall.end.y - wall.start.y)) /
      (lineLength * lineLength)
    )
  );

  return {
    x: wall.start.x + t * (wall.end.x - wall.start.x),
    y: wall.start.y + t * (wall.end.y - wall.start.y),
  };
};

// Convert 2D coordinates to 3D (Y is up in Three.js)
export const to3DCoords = (
  point: Point,
  scale: number,
  offsetX: number = 0,
  offsetZ: number = 0
): [number, number, number] => {
  return [(point.x - offsetX) / scale, 0, (point.y - offsetZ) / scale];
};

// Calculate wall vertices for 3D rendering
export const getWallVertices = (
  wall: Wall,
  scale: number
): { start: [number, number, number]; end: [number, number, number] } => {
  return {
    start: [wall.start.x / scale, 0, wall.start.y / scale],
    end: [wall.end.x / scale, 0, wall.end.y / scale],
  };
};

// Check if walls are connected (share an endpoint)
export const wallsConnected = (wall1: Wall, wall2: Wall, threshold: number = 5): boolean => {
  return (
    distance(wall1.start, wall2.start) < threshold ||
    distance(wall1.start, wall2.end) < threshold ||
    distance(wall1.end, wall2.start) < threshold ||
    distance(wall1.end, wall2.end) < threshold
  );
};

// Find connected walls forming a room
export const findConnectedWalls = (walls: Wall[], startWall: Wall): Wall[] => {
  const connected: Wall[] = [startWall];
  const remaining = walls.filter((w) => w.id !== startWall.id);

  let foundNew = true;
  while (foundNew) {
    foundNew = false;
    for (let i = remaining.length - 1; i >= 0; i--) {
      const wall = remaining[i];
      if (connected.some((cw) => wallsConnected(cw, wall))) {
        connected.push(wall);
        remaining.splice(i, 1);
        foundNew = true;
      }
    }
  }

  return connected;
};
