export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: string;
  avatar?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface FloorPlanRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  thumbnail?: string;
  data: string; // JSON stringified floor plan
}

export interface HistoryEntry {
  id: string;
  type: 'create' | 'import' | 'export' | 'edit' | 'delete';
  floorPlanId: string;
  floorPlanName: string;
  timestamp: string;
  details?: string;
}
