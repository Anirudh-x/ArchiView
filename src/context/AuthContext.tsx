import { createContext, useContext, useState, type ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { User, AuthState, FloorPlanRecord, HistoryEntry } from '../types/auth';

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
  floorPlans: FloorPlanRecord[];
  history: HistoryEntry[];
  saveFloorPlan: (name: string, data: string, thumbnail?: string) => void;
  deleteFloorPlan: (id: string) => void;
  loadFloorPlan: (id: string) => FloorPlanRecord | undefined;
  addHistoryEntry: (type: HistoryEntry['type'], floorPlanId: string, floorPlanName: string, details?: string) => void;
  geminiApiKey: string;
  setGeminiApiKey: (key: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface StoredUser extends User {
  password: string;
}

const USERS_KEY = 'archiview_users';
const CURRENT_USER_KEY = 'archiview_current_user';
const FLOOR_PLANS_KEY = 'archiview_floor_plans';
const HISTORY_KEY = 'archiview_history';
const GEMINI_API_KEY = 'archiview_gemini_api_key';

const loadUserDataFromStorage = (userId: string) => {
  const allFloorPlans: Record<string, FloorPlanRecord[]> = JSON.parse(
    localStorage.getItem(FLOOR_PLANS_KEY) || '{}'
  );
  const allHistory: Record<string, HistoryEntry[]> = JSON.parse(
    localStorage.getItem(HISTORY_KEY) || '{}'
  );
  return {
    floorPlans: allFloorPlans[userId] || [],
    history: allHistory[userId] || [],
  };
};

const getInitialAuthState = (): { authState: AuthState; floorPlans: FloorPlanRecord[]; history: HistoryEntry[] } => {
  const storedUserId = localStorage.getItem(CURRENT_USER_KEY);
  if (storedUserId) {
    const users: StoredUser[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const user = users.find(u => u.id === storedUserId);
    if (user) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password: _pwd, ...userWithoutPassword } = user;
      const userData = loadUserDataFromStorage(user.id);
      return {
        authState: {
          user: userWithoutPassword,
          isAuthenticated: true,
          isLoading: false,
        },
        floorPlans: userData.floorPlans,
        history: userData.history,
      };
    }
  }
  return {
    authState: {
      user: null,
      isAuthenticated: false,
      isLoading: false,
    },
    floorPlans: [],
    history: [],
  };
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialState] = useState(getInitialAuthState);
  const [authState, setAuthState] = useState<AuthState>(initialState.authState);
  const [floorPlans, setFloorPlans] = useState<FloorPlanRecord[]>(initialState.floorPlans);
  const [history, setHistory] = useState<HistoryEntry[]>(initialState.history);
  const [geminiApiKey, setGeminiApiKeyState] = useState<string>(
    () => localStorage.getItem(GEMINI_API_KEY) || ''
  );

  const setGeminiApiKey = (key: string) => {
    localStorage.setItem(GEMINI_API_KEY, key);
    setGeminiApiKeyState(key);
  };

  const loadUserData = (userId: string) => {
    const userData = loadUserDataFromStorage(userId);
    setFloorPlans(userData.floorPlans);
    setHistory(userData.history);
  };

  const saveUserData = (userId: string, plans: FloorPlanRecord[], hist: HistoryEntry[]) => {
    const allFloorPlans: Record<string, FloorPlanRecord[]> = JSON.parse(
      localStorage.getItem(FLOOR_PLANS_KEY) || '{}'
    );
    const allHistory: Record<string, HistoryEntry[]> = JSON.parse(
      localStorage.getItem(HISTORY_KEY) || '{}'
    );
    allFloorPlans[userId] = plans;
    allHistory[userId] = hist;
    localStorage.setItem(FLOOR_PLANS_KEY, JSON.stringify(allFloorPlans));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(allHistory));
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    const users: StoredUser[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password: _pwd, ...userWithoutPassword } = user;
      localStorage.setItem(CURRENT_USER_KEY, user.id);
      setAuthState({
        user: userWithoutPassword,
        isAuthenticated: true,
        isLoading: false,
      });
      loadUserData(user.id);
      return true;
    }
    return false;
  };

  const register = async (username: string, email: string, password: string): Promise<boolean> => {
    const users: StoredUser[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');

    if (users.some(u => u.email === email)) {
      return false; // Email already exists
    }

    const newUser: StoredUser = {
      id: uuidv4(),
      username,
      email,
      password,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    localStorage.setItem(CURRENT_USER_KEY, newUser.id);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _pwd, ...userWithoutPassword } = newUser;
    setAuthState({
      user: userWithoutPassword,
      isAuthenticated: true,
      isLoading: false,
    });
    setFloorPlans([]);
    setHistory([]);
    return true;
  };

  const logout = () => {
    localStorage.removeItem(CURRENT_USER_KEY);
    setAuthState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
    setFloorPlans([]);
    setHistory([]);
  };

  const updateUser = (updates: Partial<User>) => {
    if (!authState.user) return;

    const users: StoredUser[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const userIndex = users.findIndex(u => u.id === authState.user!.id);

    if (userIndex !== -1) {
      users[userIndex] = { ...users[userIndex], ...updates };
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      setAuthState(prev => ({
        ...prev,
        user: prev.user ? { ...prev.user, ...updates } : null,
      }));
    }
  };

  const changePassword = async (oldPassword: string, newPassword: string): Promise<boolean> => {
    if (!authState.user) return false;

    const users: StoredUser[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const userIndex = users.findIndex(u => u.id === authState.user!.id);

    if (userIndex !== -1 && users[userIndex].password === oldPassword) {
      users[userIndex].password = newPassword;
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      return true;
    }
    return false;
  };

  const saveFloorPlan = (name: string, data: string, thumbnail?: string) => {
    if (!authState.user) return;

    const existingIndex = floorPlans.findIndex(fp => fp.name === name);
    const now = new Date().toISOString();

    let updatedPlans: FloorPlanRecord[];
    let planId: string;

    if (existingIndex !== -1) {
      planId = floorPlans[existingIndex].id;
      updatedPlans = [...floorPlans];
      updatedPlans[existingIndex] = {
        ...updatedPlans[existingIndex],
        data,
        thumbnail,
        updatedAt: now,
      };
      addHistoryEntry('edit', planId, name);
    } else {
      planId = uuidv4();
      const newPlan: FloorPlanRecord = {
        id: planId,
        name,
        data,
        thumbnail,
        createdAt: now,
        updatedAt: now,
      };
      updatedPlans = [...floorPlans, newPlan];
      addHistoryEntry('create', planId, name);
    }

    setFloorPlans(updatedPlans);
    saveUserData(authState.user.id, updatedPlans, history);
  };

  const deleteFloorPlan = (id: string) => {
    if (!authState.user) return;

    const plan = floorPlans.find(fp => fp.id === id);
    if (plan) {
      addHistoryEntry('delete', id, plan.name);
    }

    const updatedPlans = floorPlans.filter(fp => fp.id !== id);
    setFloorPlans(updatedPlans);
    saveUserData(authState.user.id, updatedPlans, history);
  };

  const loadFloorPlan = (id: string): FloorPlanRecord | undefined => {
    return floorPlans.find(fp => fp.id === id);
  };

  const addHistoryEntry = (
    type: HistoryEntry['type'],
    floorPlanId: string,
    floorPlanName: string,
    details?: string
  ) => {
    if (!authState.user) return;

    const entry: HistoryEntry = {
      id: uuidv4(),
      type,
      floorPlanId,
      floorPlanName,
      timestamp: new Date().toISOString(),
      details,
    };

    const updatedHistory = [entry, ...history].slice(0, 100); // Keep last 100 entries
    setHistory(updatedHistory);
    saveUserData(authState.user.id, floorPlans, updatedHistory);
  };

  return (
    <AuthContext.Provider
      value={{
        ...authState,
        login,
        register,
        logout,
        updateUser,
        changePassword,
        floorPlans,
        history,
        saveFloorPlan,
        deleteFloorPlan,
        loadFloorPlan,
        addHistoryEntry,
        geminiApiKey,
        setGeminiApiKey,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
