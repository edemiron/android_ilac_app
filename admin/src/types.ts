export interface Windows { d1: number; d7: number; d30: number }
export interface DayCount { day: string; count: number }

export interface Snapshot {
  day: string;
  generatedAt: number;
  users: { total: number; created: Windows; active: Windows; signupsByDay: DayCount[] };
  activeRelationships: number;
  sosTotal: number;
  ai: { calls: number; users: number };
  premium: { connected: false } | { connected: true; count: number };
}

export interface HistoryRow { day: string; total: number; active: number; activeRelationships: number; sosTotal: number; aiCalls: number }
export interface Dashboard { latest: Snapshot | null; history: HistoryRow[] }
export interface PanelUser { email: string | null }

/** Panelin dış dünyayla tek bağlantısı; testler sahtesini verir. */
export interface AdminApi {
  onUser(listener: (user: PanelUser | null) => void): () => void;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  getStats(): Promise<Dashboard>;
  refreshStats(): Promise<Dashboard>;
}
