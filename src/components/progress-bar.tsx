import { View } from 'react-native';

import { useColors } from '@/constants/colors';

export function ProgressBar({ value, total, color }: { value: number; total: number; color?: string }) {
  const colors = useColors();
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.iconBg, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: 4, backgroundColor: color ?? colors.accent }} />
    </View>
  );
}
