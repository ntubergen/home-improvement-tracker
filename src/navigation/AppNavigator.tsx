import React from 'react';
import {ActivityIndicator, Text, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import ProjectsScreen from '../screens/ProjectsScreen';
import ProjectDetailScreen from '../screens/ProjectDetailScreen';
import AddEditProjectScreen from '../screens/AddEditProjectScreen';
import BlueprintScreen from '../screens/BlueprintScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ScheduleScreen from '../screens/ScheduleScreen';
import AddEditTaskScreen from '../screens/AddEditTaskScreen';
import HomeSetupScreen from '../screens/HomeSetupScreen';

import {useAuth} from '../context/AuthContext';
import {useHome} from '../context/HomeContext';


export type RootStackParamList = {
  Tabs: undefined;
  ProjectDetail: {projectId: string};
  AddEditProject: {projectId?: string};
  AddEditTask: {taskId?: string};
};

export type TabParamList = {
  Projects: undefined;
  Schedule: undefined;
  Blueprint: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function TabIcon({icon, focused}: {icon: string; focused: boolean}) {
  return (
    <Text style={{fontSize: 20, opacity: focused ? 1 : 0.5}}>{icon}</Text>
  );
}

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {backgroundColor: '#fff', borderTopColor: '#e2e8f0'},
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#94a3b8',
      }}>
      <Tab.Screen
        name="Projects"
        component={ProjectsScreen}
        options={{tabBarIcon: ({focused}) => <TabIcon icon="🏠" focused={focused} />}}
      />
      <Tab.Screen
        name="Schedule"
        component={ScheduleScreen}
        options={{tabBarIcon: ({focused}) => <TabIcon icon="📅" focused={focused} />}}
      />
      <Tab.Screen
        name="Blueprint"
        component={BlueprintScreen}
        options={{tabBarIcon: ({focused}) => <TabIcon icon="📐" focused={focused} />}}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{tabBarIcon: ({focused}) => <TabIcon icon="⚙️" focused={focused} />}}
      />
    </Tab.Navigator>
  );
}

function LoadingScreen() {
  return (
    <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc'}}>
      <ActivityIndicator size="large" color="#2563eb" />
    </View>
  );
}

function RootNavigator() {
  const {loading: authLoading} = useAuth();
  const {home, loading: homeLoading} = useHome();

  if (authLoading || homeLoading) return <LoadingScreen />;

  if (!home) return <HomeSetupScreen />;

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {backgroundColor: '#2563eb'},
        headerTintColor: '#fff',
        headerTitleStyle: {fontWeight: '700'},
      }}>
      <Stack.Screen name="Tabs" component={Tabs} options={{headerShown: false}} />
      <Stack.Screen
        name="ProjectDetail"
        component={ProjectDetailScreen}
        options={{title: 'Project'}}
      />
      <Stack.Screen
        name="AddEditProject"
        component={AddEditProjectScreen}
        options={({route}) => ({
          title: route.params?.projectId ? 'Edit Project' : 'New Project',
        })}
      />
      <Stack.Screen
        name="AddEditTask"
        component={AddEditTaskScreen}
        options={({route}) => ({
          title: route.params?.taskId ? 'Edit Task' : 'New Task',
        })}
      />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <RootNavigator />
    </NavigationContainer>
  );
}
