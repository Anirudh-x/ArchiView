import type { FloorPlan, Wall, Door, Window, Furniture, FurnitureType } from '../types/floorplan';
import { generateId } from '../utils/geometry';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

interface AnalyzedElement {
  type: 'wall' | 'door' | 'window' | 'furniture';
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  furnitureType?: string;
  rotation?: number;
}

interface AnalysisResult {
  walls: AnalyzedElement[];
  doors: AnalyzedElement[];
  windows: AnalyzedElement[];
  furniture: AnalyzedElement[];
  rooms: { name: string; x: number; y: number }[];
}

const ANALYSIS_PROMPT = `You are an expert floor plan analyzer. Analyze this floor plan image and extract all architectural elements.

Return a JSON object with the following structure (use pixel coordinates based on the image dimensions):
{
  "walls": [
    { "startX": number, "startY": number, "endX": number, "endY": number }
  ],
  "doors": [
    { "x": number, "y": number, "width": number, "rotation": number }
  ],
  "windows": [
    { "x": number, "y": number, "width": number }
  ],
  "furniture": [
    { "type": "sofa|table|chair|bed|cabinet|tv|lamp|bookshelf|desk|refrigerator|stove|sink|toilet|bathtub|plant|rug", "x": number, "y": number, "rotation": number }
  ],
  "rooms": [
    { "name": "Living Room|Bedroom|Kitchen|Bathroom|etc", "x": number, "y": number }
  ]
}

IMPORTANT GUIDELINES:
1. Walls are drawn as lines - detect all wall segments and their start/end points
2. Doors appear as gaps in walls with arc indicators - place them at wall openings
3. Windows appear as parallel lines on walls or rectangular shapes
4. Identify any furniture symbols or icons in the plan
5. Detect room labels and their approximate center positions
6. All coordinates should be in pixels relative to the image
7. Rotation should be in radians (0 = facing right, PI/2 = facing down, etc.)
8. Return ONLY the JSON object, no additional text or markdown

If the image is unclear or not a floor plan, return: { "error": "Could not analyze image" }`;

export async function analyzeFloorPlanImage(
  imageDataUrl: string,
  apiKey: string,
  imageWidth: number,
  imageHeight: number
): Promise<FloorPlan> {
  if (!apiKey) {
    throw new Error('Gemini API key is required. Please add your API key in Settings.');
  }

  // Extract base64 data from data URL
  const base64Data = imageDataUrl.split(',')[1];
  const mimeType = imageDataUrl.split(';')[0].split(':')[1];

  const requestBody = {
    contents: [
      {
        parts: [
          { text: ANALYSIS_PROMPT },
          {
            inline_data: {
              mime_type: mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      topK: 1,
      topP: 0.8,
      maxOutputTokens: 8192,
    },
  };

  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to analyze floor plan');
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error('No response from AI');
  }

  // Parse JSON from response (handle markdown code blocks)
  let jsonStr = text;
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1];
  }

  let analysisResult: AnalysisResult;
  try {
    analysisResult = JSON.parse(jsonStr.trim());
  } catch {
    // Try to extract JSON object from the response
    const objectMatch = text.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      analysisResult = JSON.parse(objectMatch[0]);
    } else {
      throw new Error('Failed to parse AI response');
    }
  }

  if ('error' in analysisResult) {
    throw new Error((analysisResult as { error: string }).error);
  }

  // Convert analysis result to FloorPlan format
  return convertToFloorPlan(analysisResult, imageWidth, imageHeight);
}

function convertToFloorPlan(
  analysis: AnalysisResult,
  _imageWidth: number,
  _imageHeight: number
): FloorPlan {
  const SCALE = 50; // pixels per meter
  const WALL_HEIGHT = 3;
  const WALL_THICKNESS = 0.2;

  // Convert walls
  const walls: Wall[] = (analysis.walls || []).map((w) => ({
    id: generateId(),
    start: { x: w.startX || 0, y: w.startY || 0 },
    end: { x: w.endX || 0, y: w.endY || 0 },
    height: WALL_HEIGHT,
    thickness: WALL_THICKNESS,
    color: '#4a5568',
  }));

  // Convert doors
  const doors: Door[] = (analysis.doors || []).map((d) => ({
    id: generateId(),
    position: { x: d.x || 0, y: d.y || 0 },
    width: (d.width || 40) / SCALE,
    height: 2.1,
    wallId: findClosestWallId(d.x || 0, d.y || 0, walls),
    rotation: d.rotation || 0,
  }));

  // Convert windows
  const windows: Window[] = (analysis.windows || []).map((w) => ({
    id: generateId(),
    position: { x: w.x || 0, y: w.y || 0 },
    width: (w.width || 60) / SCALE,
    height: 1.2,
    wallId: findClosestWallId(w.x || 0, w.y || 0, walls),
    elevation: 0.9,
  }));

  // Convert furniture
  const validFurnitureTypes: FurnitureType[] = [
    'sofa', 'table', 'chair', 'bed', 'cabinet', 'tv', 'lamp',
    'bookshelf', 'desk', 'refrigerator', 'stove', 'sink', 'toilet', 'bathtub', 'plant', 'rug'
  ];

  const furniture: Furniture[] = (analysis.furniture || [])
    .filter((f) => validFurnitureTypes.includes(f.type as FurnitureType))
    .map((f) => ({
      id: generateId(),
      type: f.type as FurnitureType,
      position: { x: f.x || 0, y: f.y || 0 },
      rotation: f.rotation || 0,
      scale: { x: 1, y: 1, z: 1 },
    }));

  return {
    walls,
    doors,
    windows,
    rooms: (analysis.rooms || []).map((r) => ({
      id: generateId(),
      name: r.name || 'Room',
      walls: [], // Will be computed from walls later
      floorColor: '#f5f5f5',
      ceilingColor: '#ffffff',
    })),
    furniture,
    gridSize: 20,
    scale: SCALE,
    backgroundImage: undefined, // Remove background after analysis
  };
}

function findClosestWallId(x: number, y: number, walls: Wall[]): string {
  if (walls.length === 0) return '';

  let closest = walls[0];
  let minDist = Infinity;

  for (const wall of walls) {
    // Calculate distance from point to line segment
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const len2 = dx * dx + dy * dy;

    if (len2 === 0) {
      const d = Math.sqrt((x - wall.start.x) ** 2 + (y - wall.start.y) ** 2);
      if (d < minDist) {
        minDist = d;
        closest = wall;
      }
      continue;
    }

    let t = ((x - wall.start.x) * dx + (y - wall.start.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));

    const nearX = wall.start.x + t * dx;
    const nearY = wall.start.y + t * dy;
    const d = Math.sqrt((x - nearX) ** 2 + (y - nearY) ** 2);

    if (d < minDist) {
      minDist = d;
      closest = wall;
    }
  }

  return closest.id;
}

// Fallback: Create a simple floor plan from image dimensions
export function createSimpleFloorPlan(imageWidth: number, imageHeight: number): FloorPlan {
  const SCALE = 50;
  const padding = 50;

  // Create a rectangular room based on image dimensions
  const walls: Wall[] = [
    {
      id: generateId(),
      start: { x: padding, y: padding },
      end: { x: imageWidth - padding, y: padding },
      height: 3,
      thickness: 0.2,
      color: '#4a5568',
    },
    {
      id: generateId(),
      start: { x: imageWidth - padding, y: padding },
      end: { x: imageWidth - padding, y: imageHeight - padding },
      height: 3,
      thickness: 0.2,
      color: '#4a5568',
    },
    {
      id: generateId(),
      start: { x: imageWidth - padding, y: imageHeight - padding },
      end: { x: padding, y: imageHeight - padding },
      height: 3,
      thickness: 0.2,
      color: '#4a5568',
    },
    {
      id: generateId(),
      start: { x: padding, y: imageHeight - padding },
      end: { x: padding, y: padding },
      height: 3,
      thickness: 0.2,
      color: '#4a5568',
    },
  ];

  return {
    walls,
    doors: [],
    windows: [],
    rooms: [],
    furniture: [],
    gridSize: 20,
    scale: SCALE,
  };
}
