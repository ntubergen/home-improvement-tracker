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
  images: string[];      // local file URIs
  notes: ProjectNote[];
  createdAt: string;
  updatedAt: string;
}

export interface BlueprintPin {
  id: string;
  projectId: string | null;
  label: string;
  x: number;   // 0–1 normalized
  y: number;   // 0–1 normalized
}

export interface Blueprint {
  id: string;
  name: string;
  uri: string;
  pins: BlueprintPin[];
  createdAt: string;
}

export interface AppData {
  projects: Project[];
  blueprints: Blueprint[];
}
