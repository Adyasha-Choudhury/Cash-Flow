import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getDB } from './src/db/database';
import { setupDatabase } from './src/db/database';
import TodayScreen    from './src/screens/TodayScreen';
import MonthlyScreen  from './src/screens/MonthlyScreen';
import HistoryScreen  from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { C } from './src/theme';

const Tab = createBottomTabNavigator();

const ICONS = {
  Today:    ['home',      'home-outline'],
  Monthly:  ['calendar',  'calendar-outline'],
  History:  ['pie-chart', 'pie-chart-outline'],
  Settings: ['settings',  'settings-outline'],
};

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setupDatabase().then(async () => {
  const db = await getDB();
  const row = await db.getFirstAsync('SELECT * FROM settings WHERE id = 1');
  console.log('SETTINGS ROW:', row);
  setReady(true);
});
  }, []);

  // Show a blank dark screen while DB initialises (usually < 1 second)
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.green} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <Tab.Navigator
          initialRouteName="Today"
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarStyle: {
              backgroundColor: '#161614',
              borderTopColor:  'rgba(255,255,255,0.06)',
              borderTopWidth:  0.5,
            },
            tabBarActiveTintColor:   C.text,
            tabBarInactiveTintColor: C.textMute,
            tabBarLabelStyle: { fontSize: 10, fontWeight: '500' },
            tabBarIcon: ({ focused, color }) => {
              const [on, off] = ICONS[route.name];
              return <Ionicons name={focused ? on : off} size={20} color={color} />;
            },
          })}
        >
          <Tab.Screen name="Today"    component={TodayScreen} />
          <Tab.Screen name="Monthly"  component={MonthlyScreen} />
          <Tab.Screen name="History"  component={HistoryScreen} />
          <Tab.Screen name="Settings" component={SettingsScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}