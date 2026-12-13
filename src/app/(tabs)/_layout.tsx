import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Icon, PressableScale, type IconName } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'วันนี้', icon: 'home' },
  { name: 'weeks', label: 'สัปดาห์', icon: 'weeks' },
  { name: 'goals', label: 'เป้าหมาย', icon: 'goals' },
  { name: 'money', label: 'เงิน', icon: 'money' },
  { name: 'plan', label: 'แผน', icon: 'plan' },
];

/** แถบเมนูลอยทรงเม็ดยา: แท็บที่เลือกเป็นปุ่มดำมีชื่อ แท็บอื่นเป็นวงกลม */
function FloatingTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]}>
      <View style={[styles.bar, { backgroundColor: c.surface, borderColor: c.border, shadowColor: '#000' }]}>
        {state.routes.map((route, i) => {
          const tab = TABS.find((t) => t.name === route.name);
          if (!tab) return null;
          const focused = state.index === i;
          return (
            <Animated.View key={route.key} layout={LinearTransition.springify().damping(18).stiffness(180)}>
              <PressableScale
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={tab.label}
                haptic
                scaleTo={0.9}
                onPress={() => {
                  const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !e.defaultPrevented) navigateToTab(route.key);
                }}
                style={[
                  styles.item,
                  { backgroundColor: focused ? c.primary : c.background },
                  focused && styles.itemFocused,
                ]}>
                <Icon name={tab.icon} size={20} color={focused ? c.onPrimary : c.textSecondary} />
                {focused ? (
                  <Animated.View entering={FadeIn.duration(200)}>
                    <AppText variant="label" color={c.onPrimary}>
                      {tab.label}
                    </AppText>
                  </Animated.View>
                ) : null}
              </PressableScale>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  item: {
    height: 52,
    minWidth: 52,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  itemFocused: { paddingHorizontal: 18 },
});
