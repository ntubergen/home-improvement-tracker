import 'react-native-gesture-handler';
import React, {useEffect} from 'react';
import {Alert, Linking, StatusBar} from 'react-native';
import {AuthProvider} from './src/context/AuthContext';
import {HomeProvider} from './src/context/HomeContext';
import AppNavigator from './src/navigation/AppNavigator';
import {upsertTask} from './src/storage/dataService';
import {parseHmTaskFile} from './src/utils/taskExport';
import RNFS from 'react-native-fs';

async function handleIncomingFile(url: string) {
  if (!url) return;
  if (!url.includes('.hmtask')) return;
  try {
    const content = await RNFS.readFile(url, 'utf8');
    const tasks = parseHmTaskFile(content);
    Alert.alert(
      'Import Tasks',
      `Import ${tasks.length} task(s)?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Import',
          onPress: async () => {
            for (const t of tasks) await upsertTask(t);
            Alert.alert('Done', `Imported ${tasks.length} task(s).`);
          },
        },
      ],
    );
  } catch {
    Alert.alert('Error', 'Could not read the .hmtask file.');
  }
}

export default function App() {
  useEffect(() => {
    Linking.getInitialURL().then(url => { if (url) handleIncomingFile(url); });
    const sub = Linking.addEventListener('url', ({url}) => handleIncomingFile(url));
    return () => sub.remove();
  }, []);

  return (
    <AuthProvider>
      <HomeProvider>
        <StatusBar barStyle="light-content" backgroundColor="#2563eb" />
        <AppNavigator />
      </HomeProvider>
    </AuthProvider>
  );
}
