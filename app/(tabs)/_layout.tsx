import { Tabs } from 'expo-router';
import {
  useColorScheme,
  Platform,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Colors } from '../../constants/theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useWorkoutStore } from '../../store/workoutStore';
import { useResponsive, MAX_CONTENT_WIDTH } from '../../hooks/useResponsive';

function TabBarIcon({ name, color, size }: { name: any; color: string; size: number }) {
  return <Ionicons name={name} size={size} color={color} />;
}

function ResponsiveTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { settings } = useSettingsStore();
  const systemScheme = useColorScheme();
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemScheme === 'dark');
  const C = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { width } = useResponsive();

  // En pantallas estrechas (< 640px), 8 pestañas no caben sin cortarse;
  // usamos scroll horizontal con ancho mínimo por pestaña.
  const isCompact = width < 640;
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 8);

  const renderTab = (route: (typeof state.routes)[number], index: number) => {
    const { options } = descriptors[route.key];
    const isFocused = state.index === index;
    const color = isFocused ? C.primary : C.textMuted;
    const label =
      typeof options.tabBarLabel === 'string'
        ? options.tabBarLabel
        : options.title ?? route.name;

    const onPress = () => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name, route.params);
      }
    };

    const onLongPress = () => {
      navigation.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    return (
      <TouchableOpacity
        key={route.key}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={options.tabBarAccessibilityLabel}
        onPress={onPress}
        onLongPress={onLongPress}
        activeOpacity={0.75}
        style={[
          styles.tabItem,
          isCompact ? styles.tabItemCompact : styles.tabItemWide,
        ]}
      >
        <View style={styles.iconWrapper}>
          {options.tabBarIcon?.({ focused: isFocused, color, size: 22 })}
          {options.tabBarBadge !== undefined && (
            <View
              style={[
                styles.badgeDot,
                { backgroundColor: C.primary },
                options.tabBarBadgeStyle as any,
              ]}
            />
          )}
        </View>
        <Text
          numberOfLines={1}
          style={[
            styles.tabLabel,
            { color, fontWeight: isFocused ? '700' : '600' },
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.tabBarOuter,
        {
          backgroundColor: C.tabBar,
          borderTopColor: C.border,
          paddingBottom: bottomPad,
        },
      ]}
    >
      {isCompact ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {state.routes.map(renderTab)}
        </ScrollView>
      ) : (
        <View style={[styles.wideContent, { maxWidth: MAX_CONTENT_WIDTH }]}>
          {state.routes.map(renderTab)}
        </View>
      )}
    </View>
  );
}

export default function TabLayout() {
  const { settings } = useSettingsStore();
  const { activeWorkout } = useWorkoutStore();
  const systemScheme = useColorScheme();
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemScheme === 'dark');
  const C = isDark ? Colors.dark : Colors.light;

  return (
    <Tabs
      tabBar={(props) => <ResponsiveTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.textMuted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color, size }) => <TabBarIcon name="home" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="train"
        options={{
          title: 'Entrenar',
          tabBarIcon: ({ color, size }) => <TabBarIcon name="barbell" color={color} size={size} />,
          tabBarBadge: activeWorkout ? '•' : undefined,
          tabBarBadgeStyle: { backgroundColor: C.primary, minWidth: 8, height: 8, borderRadius: 4 },
        }}
      />
      <Tabs.Screen
        name="routines"
        options={{
          title: 'Rutinas',
          tabBarIcon: ({ color, size }) => <TabBarIcon name="list" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="exercises"
        options={{
          title: 'Ejercicios',
          tabBarIcon: ({ color, size }) => <TabBarIcon name="fitness" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Estadísticas',
          tabBarIcon: ({ color, size }) => <TabBarIcon name="stats-chart" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="weight"
        options={{
          title: 'Peso',
          tabBarIcon: ({ color, size }) => <TabBarIcon name="scale" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="garmin"
        options={{
          title: 'Pulso',
          tabBarIcon: ({ color, size }) => <TabBarIcon name="heart" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color, size }) => <TabBarIcon name="settings" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    borderTopWidth: 1,
    paddingTop: 8,
    width: '100%',
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  wideContent: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  tabItemCompact: {
    minWidth: 72,
    paddingHorizontal: 8,
  },
  tabItemWide: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 4,
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -6,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tabLabel: {
    fontSize: 11,
    textAlign: 'center',
  },
});
