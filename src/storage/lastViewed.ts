import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@last_viewed_project_id';

export async function setLastViewedProject(id: string): Promise<void> {
  await AsyncStorage.setItem(KEY, id);
}

export async function getLastViewedProject(): Promise<string | null> {
  return AsyncStorage.getItem(KEY);
}
