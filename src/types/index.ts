export type ProjectStatus =
  | 'complete'
  | 'waiting_labor'
  | 'waiting_budget'
  | 'waiting_design'
  | 'waiting_parts';

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  complete: 'Complete',
  waiting_labor: 'Waiting on Labor',
  waiting_budget: 'Waiting on Budget',
  waiting_design: 'Waiting on Design',
  waiting_parts: 'Waiting on Parts',
};

export const STATUS_COLORS: Record<ProjectStatus, string> = {
  complete: '#22c55e',
  waiting_labor: '#f59e0b',
  waiting_budget: '#ef4444',
  waiting_design: '#8b5cf6',
  waiting_parts: '#3b82f6',
};

export const CATEGORIES = [
  'Kitchen',
  'Bathroom',
  'Bedroom',
  'Living Room',
  'Basement',
  'Garage',
  'Exterior',
  'Electrical',
  'Plumbing',
  'HVAC',
  'Flooring',
  'Roofing',
  'Other',
];

export interface ProjectNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  category: string;
  images: string[];
  notes: ProjectNote[];
  createdAt: string;
  updatedAt: string;
}

export interface BlueprintPin {
  id: string;
  projectId: string | null;
  label: string;
  x: number;
  y: number;
}

export interface Blueprint {
  id: string;
  name: string;
  uri: string;
  pins: BlueprintPin[];
  createdAt: string;
}

// ── Schedule ───────────────────────────────────────────────────

export type RecurrenceType =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'annually'
  | 'one_time';

export const RECURRENCE_LABELS: Record<RecurrenceType, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annually: 'Annually',
  one_time: 'One Time',
};

export type DueStatus = 'overdue' | 'due_today' | 'due_soon' | 'upcoming' | 'completed';

export interface MaintenanceTask {
  id: string;
  title: string;
  description: string;
  recurrence: RecurrenceType;
  specificDate?: string;       // ISO date, only used when recurrence === 'one_time'
  nextDueDate: string;         // ISO date
  lastCompletedDate: string | null;
  linkedProjectId: string | null;
  category: string;
  createdAt: string;
  updatedAt: string;
}

// ── Home / Sharing ─────────────────────────────────────────────

export interface Home {
  id: string;
  name: string;
  ownerId: string;
  members: string[];
  memberEmails: Record<string, string>;
  createdAt: string;
}

export interface Invite {
  id: string;
  homeId: string;
  homeName: string;
  invitedEmail: string;
  invitedByEmail: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

// ── Export / Import ────────────────────────────────────────────

export interface AppData {
  projects: Project[];
  blueprints: Blueprint[];
  tasks?: MaintenanceTask[];
}
