import RNFS from 'react-native-fs';
import {MaintenanceTask} from '../types';

export interface HmTaskFile {
  version: 1;
  exported: string;
  tasks: MaintenanceTask[];
}

export function parseHmTaskFile(content: string): MaintenanceTask[] {
  const parsed = JSON.parse(content) as HmTaskFile;
  if (!Array.isArray(parsed.tasks)) throw new Error('Invalid .hmtask file');
  return parsed.tasks;
}

function safeFilename(title: string): string {
  return title.replace(/[^a-z0-9]/gi, '_').toLowerCase().slice(0, 40);
}

export async function exportTasksToFile(
  tasks: MaintenanceTask[],
  baseName: string,
): Promise<string> {
  const payload: HmTaskFile = {
    version: 1,
    exported: new Date().toISOString(),
    tasks,
  };
  const dir = `${RNFS.DownloadDirectoryPath}/HomeTracker`;
  await RNFS.mkdir(dir);
  const filename = safeFilename(baseName) || 'tasks';
  const path = `${dir}/${filename}.hmtask`;
  await RNFS.writeFile(path, JSON.stringify(payload, null, 2), 'utf8');
  return path;
}

export async function exportSingleTask(task: MaintenanceTask): Promise<string> {
  return exportTasksToFile([task], task.title);
}

export async function exportAllTasks(tasks: MaintenanceTask[]): Promise<string> {
  return exportTasksToFile(tasks, `all-tasks-${Date.now()}`);
}
