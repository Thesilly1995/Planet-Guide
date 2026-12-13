import { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { type ThemeColors, useColors } from '@/constants/colors';

export function DisclaimerBox({ text }: { text: string }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return <Text style={styles.box}>{text}</Text>;
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    box: {
      padding: 12,
      borderRadius: 14,
      backgroundColor: c.noteBg,
      borderWidth: 1,
      borderColor: c.noteBorder,
      color: c.noteText,
      fontSize: 11,
      lineHeight: 16,
    },
  });
}
