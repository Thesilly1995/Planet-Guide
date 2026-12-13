import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { useColors } from '@/constants/colors';
import { useLanguage } from '@/hooks/use-language';

/**
 * Native tabbalk (iOS/Android). Android toont maximaal 5 tabs — daarom staan
 * de meeste collecties samen op het "Collecties"-tabblad.
 */
export default function AppTabs() {
  const colors = useColors();
  const { t } = useLanguage();
  return (
    <NativeTabs
      backgroundColor={colors.card}
      indicatorColor={colors.iconBg}
      tintColor={colors.accent}
      labelStyle={{ selected: { color: colors.accentDark } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t.tabs.home}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="collecties">
        <NativeTabs.Trigger.Label>{t.tabs.collections}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="grid_view" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="vignettes">
        <NativeTabs.Trigger.Label>{t.tabs.vignettes}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="photo.on.rectangle.angled" md="photo_library" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="recepten">
        <NativeTabs.Trigger.Label>{t.tabs.recipes}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profiel">
        <NativeTabs.Trigger.Label>{t.tabs.profile}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.crop.circle.fill" md="account_circle" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
