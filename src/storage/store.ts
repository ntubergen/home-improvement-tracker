import AsyncStorage from '@react-native-async-storage/async-storage';
import {AppData, Blueprint, BlueprintPin, Project} from '../types';

const PROJECTS_KEY = '@hit_projects';
const BLUEPRINTS_KEY = '@hit_blueprints';

// ── Projects ──────────────────────────────────────────────────

export async function getProjects(): Promise<Project[]> {
  const raw = await AsyncStorage.getItem(PROJECTS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveProjects(projects: Project[]): Promise<void> {
  await AsyncStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
}

export async function upsertProject(project: Project): Promise<void> {
  const projects = await getProjects();
  const idx = projects.findIndex(p => p.id === project.id);
  if (idx >= 0) {
    projects[idx] = project;
  } else {
    projects.unshift(project);
  }
  await saveProjects(projects);
}

export async function deleteProject(id: string): Promise<void> {
  const projects = await getProjects();
  await saveProjects(projects.filter(p => p.id !== id));
}

// ── Blueprints ────────────────────────────────────────────────

export async function getBlueprints(): Promise<Blueprint[]> {
  const raw = await AsyncStorage.getItem(BLUEPRINTS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveBlueprints(blueprints: Blueprint[]): Promise<void> {
  await AsyncStorage.setItem(BLUEPRINTS_KEY, JSON.stringify(blueprints));
}

export async function upsertBlueprint(blueprint: Blueprint): Promise<void> {
  const blueprints = await getBlueprints();
  const idx = blueprints.findIndex(b => b.id === blueprint.id);
  if (idx >= 0) {
    blueprints[idx] = blueprint;
  } else {
    blueprints.unshift(blueprint);
  }
  await saveBlueprints(blueprints);
}

export async function deleteBlueprint(id: string): Promise<void> {
  const blueprints = await getBlueprints();
  await saveBlueprints(blueprints.filter(b => b.id !== id));
}

export async function upsertBlueprintPin(
  blueprintId: string,
  pin: BlueprintPin,
): Promise<void> {
  const blueprints = await getBlueprints();
  const bp = blueprints.find(b => b.id === blueprintId);
  if (!bp) return;
  const idx = bp.pins.findIndex(p => p.id === pin.id);
  if (idx >= 0) {
    bp.pins[idx] = pin;
  } else {
    bp.pins.push(pin);
  }
  await saveBlueprints(blueprints);
}

export async function deleteBlueprintPin(
  blueprintId: string,
  pinId: string,
): Promise<void> {
  const blueprints = await getBlueprints();
  const bp = blueprints.find(b => b.id === blueprintId);
  if (!bp) return;
  bp.pins = bp.pins.filter(p => p.id !== pinId);
  await saveBlueprints(blueprints);
}

// ── Export / Import ───────────────────────────────────────────

export async function exportAllData(): Promise<AppData> {
  const [projects, blueprints] = await Promise.all([
    getProjects(),
    getBlueprints(),
  ]);
  return {projects, blueprints};
}

export async function importAllData(data: AppData): Promise<void> {
  if (!data.projects || !data.blueprints) {
    throw new Error('Invalid import file format.');
  }
  await saveProjects(data.projects);
  await saveBlueprints(data.blueprints);
}
