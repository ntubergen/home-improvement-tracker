import {getDb} from './db';
import {
  AppData,
  Blueprint,
  BlueprintPin,
  Home,
  MaintenanceTask,
  Project,
} from '../types';
import {computeNextDueDate} from '../utils/recurrence';

function newId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ── Projects ─────────────────────────────────────────────────────

export async function getProjects(): Promise<Project[]> {
  const db = await getDb();
  const [res] = await db.executeSql(
    'SELECT * FROM projects ORDER BY created_at DESC',
  );
  const rows: Project[] = [];
  for (let i = 0; i < res.rows.length; i++) {
    const r = res.rows.item(i);
    rows.push({
      ...r,
      images: JSON.parse(r.images),
      notes: JSON.parse(r.notes),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    });
  }
  return rows;
}

export async function upsertProject(project: Project): Promise<void> {
  const db = await getDb();
  await db.executeSql(
    `INSERT OR REPLACE INTO projects
       (id, title, description, status, category, images, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      project.id,
      project.title,
      project.description,
      project.status,
      project.category,
      JSON.stringify(project.images),
      JSON.stringify(project.notes),
      project.createdAt,
      project.updatedAt,
    ],
  );
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDb();
  await db.executeSql('DELETE FROM projects WHERE id = ?', [id]);
}

// ── Blueprints ────────────────────────────────────────────────────

export async function getBlueprints(): Promise<Blueprint[]> {
  const db = await getDb();
  const [res] = await db.executeSql(
    'SELECT * FROM blueprints ORDER BY created_at DESC',
  );
  const rows: Blueprint[] = [];
  for (let i = 0; i < res.rows.length; i++) {
    const r = res.rows.item(i);
    rows.push({
      ...r,
      pins: JSON.parse(r.pins),
      createdAt: r.created_at,
    });
  }
  return rows;
}

export async function upsertBlueprint(blueprint: Blueprint): Promise<void> {
  const db = await getDb();
  await db.executeSql(
    `INSERT OR REPLACE INTO blueprints (id, name, uri, pins, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      blueprint.id,
      blueprint.name,
      blueprint.uri,
      JSON.stringify(blueprint.pins),
      blueprint.createdAt,
    ],
  );
}

export async function deleteBlueprint(id: string): Promise<void> {
  const db = await getDb();
  await db.executeSql('DELETE FROM blueprints WHERE id = ?', [id]);
}

export async function upsertBlueprintPin(
  blueprintId: string,
  pin: BlueprintPin,
): Promise<void> {
  const db = await getDb();
  const [res] = await db.executeSql('SELECT pins FROM blueprints WHERE id = ?', [blueprintId]);
  if (res.rows.length === 0) return;
  const pins: BlueprintPin[] = JSON.parse(res.rows.item(0).pins);
  const idx = pins.findIndex(p => p.id === pin.id);
  if (idx >= 0) {
    pins[idx] = pin;
  } else {
    pins.push(pin);
  }
  await db.executeSql('UPDATE blueprints SET pins = ? WHERE id = ?', [
    JSON.stringify(pins),
    blueprintId,
  ]);
}

export async function deleteBlueprintPin(
  blueprintId: string,
  pinId: string,
): Promise<void> {
  const db = await getDb();
  const [res] = await db.executeSql('SELECT pins FROM blueprints WHERE id = ?', [blueprintId]);
  if (res.rows.length === 0) return;
  const pins: BlueprintPin[] = JSON.parse(res.rows.item(0).pins);
  await db.executeSql('UPDATE blueprints SET pins = ? WHERE id = ?', [
    JSON.stringify(pins.filter(p => p.id !== pinId)),
    blueprintId,
  ]);
}

// ── Tasks ─────────────────────────────────────────────────────────

export async function getTasks(): Promise<MaintenanceTask[]> {
  const db = await getDb();
  const [res] = await db.executeSql(
    'SELECT * FROM tasks ORDER BY next_due_date ASC',
  );
  const rows: MaintenanceTask[] = [];
  for (let i = 0; i < res.rows.length; i++) {
    const r = res.rows.item(i);
    rows.push({
      id: r.id,
      title: r.title,
      description: r.description,
      recurrence: r.recurrence,
      specificDate: r.specific_date ?? undefined,
      nextDueDate: r.next_due_date,
      lastCompletedDate: r.last_completed_date,
      linkedProjectId: r.linked_project_id,
      category: r.category,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    });
  }
  return rows;
}

export async function upsertTask(task: MaintenanceTask): Promise<void> {
  const db = await getDb();
  await db.executeSql(
    `INSERT OR REPLACE INTO tasks
       (id, title, description, recurrence, specific_date, next_due_date,
        last_completed_date, linked_project_id, category, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      task.id,
      task.title,
      task.description,
      task.recurrence,
      task.specificDate ?? null,
      task.nextDueDate,
      task.lastCompletedDate ?? null,
      task.linkedProjectId ?? null,
      task.category,
      task.createdAt,
      task.updatedAt,
    ],
  );
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDb();
  await db.executeSql('DELETE FROM tasks WHERE id = ?', [id]);
}

export async function completeTask(
  task: MaintenanceTask,
): Promise<MaintenanceTask> {
  const now = new Date();
  const updated: MaintenanceTask = {
    ...task,
    lastCompletedDate: now.toISOString(),
    nextDueDate: computeNextDueDate(now, task.recurrence).toISOString(),
    updatedAt: now.toISOString(),
  };
  await upsertTask(updated);
  return updated;
}

// ── Home ──────────────────────────────────────────────────────────

export async function getLocalHome(): Promise<Home | null> {
  const db = await getDb();
  const [res] = await db.executeSql('SELECT * FROM home LIMIT 1');
  if (res.rows.length === 0) return null;
  const r = res.rows.item(0);
  return {
    id: r.id,
    name: r.name,
    ownerId: 'local',
    members: ['local'],
    memberEmails: {},
    createdAt: r.created_at,
  };
}

export async function createLocalHome(name: string): Promise<Home> {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = newId();
  await db.executeSql(
    'INSERT OR REPLACE INTO home (id, name, created_at) VALUES (?, ?, ?)',
    [id, name, now],
  );
  return {id, name, ownerId: 'local', members: ['local'], memberEmails: {}, createdAt: now};
}

export async function updateHomeName(name: string): Promise<void> {
  const db = await getDb();
  await db.executeSql('UPDATE home SET name = ?', [name]);
}

// ── Export / Import ───────────────────────────────────────────────

export async function exportAllData(): Promise<AppData> {
  const [projects, blueprints, tasks] = await Promise.all([
    getProjects(),
    getBlueprints(),
    getTasks(),
  ]);
  return {projects, blueprints, tasks};
}

export async function importAllData(data: AppData): Promise<void> {
  if (!data.projects || !data.blueprints) {
    throw new Error('Invalid import file format.');
  }
  for (const p of data.projects) await upsertProject(p);
  for (const b of data.blueprints) await upsertBlueprint(b);
  for (const t of data.tasks ?? []) await upsertTask(t);
}
