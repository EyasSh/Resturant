import React from 'react';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HapticTab } from '@/components/HapticTab';
import { fonts, useAppTheme } from '@/components/ds';
import MainPage from './Home';
import Profile from './Profile';

const Tab = createBottomTabNavigator();

/**
 * TabLayout is the customer's bottom tab navigator with two tabs:
 * Home (tables and the menu) and Profile (account and logout).
 * Icons switch from outline to filled when their tab is active.
 */
export default function TabLayout() {
  const { colors } = useAppTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          height: Platform.select({ ios: 88, default: 68 }),
          paddingTop: 8,
          elevation: 12,
          shadowColor: colors.text,
          shadowOpacity: 0.06,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={MainPage}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => <Ionicons size={24} name={focused ? 'home' : 'home-outline'} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={Profile}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => <Ionicons size={24} name={focused ? 'person' : 'person-outline'} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
