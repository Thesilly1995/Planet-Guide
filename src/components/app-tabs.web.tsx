import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { useColors } from '@/constants/colors';
import { useLanguage } from '@/hooks/use-language';

/** Web heeft geen native tabbalk: gewone JavaScript-tabs uit Expo Router. */
export default function AppTabs() {
  const colors = useColors();
  const { t } = useLanguage();
  const icon = (emoji: string) => () => <Text style={{ fontSize: 18 }}>{emoji}</Text>;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accentDark,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
      }}>
      <Tabs.Screen name="index" options={{ title: t.tabs.home, tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="collecties" options={{ title: t.tabs.collections, tabBarIcon: icon('🗂️') }} />
      <Tabs.Screen name="vignettes" options={{ title: t.tabs.vignettes, tabBarIcon: icon('🖼️') }} />
      <Tabs.Screen name="recepten" options={{ title: t.tabs.recipes, tabBarIcon: icon('🍳') }} />
      <Tabs.Screen name="profiel" options={{ title: t.tabs.profile, tabBarIcon: icon('🪐') }} />
    </Tabs>
  );
}
