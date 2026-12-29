import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { getPremiumPackagePrices, isPurchasesConfigured, type PremiumPackagePrices, type PremiumPlan } from '@/constants/purchases';
import { ANDROID_STORE_URL, IOS_STORE_URL } from '@/constants/store';
import { useLanguage } from '@/hooks/use-language';
import { usePremium } from '@/hooks/use-premium';

export default function PremiumScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useLanguage();
  const { premium, purchasing, purchaseError, purchasePremium, restorePurchases, setPremium } = usePremium();
  const [prices, setPrices] = useState<PremiumPackagePrices>({ monthly: null, annual: null });

  useEffect(() => {
    getPremiumPackagePrices().then(setPrices);
  }, []);

  const planButton = (plan: PremiumPlan, label: string, period: string, price: string | null) => (
    <Pressable
      key={plan}
      style={[styles.plan, plan === 'annual' && styles.planHighlight, purchasing && styles.disabled]}
      onPress={() => purchasePremium(plan)}
      disabled={purchasing}>
      {plan === 'annual' ? <Text style={styles.planBadge}>{t.premium.annualBadge}</Text> : null}
      <Text style={styles.planLabel}>{label}</Text>
      <Text style={styles.planPrice}>{price ?? '—'}</Text>
      <Text style={styles.planPeriod}>{period}</Text>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#FFD36E', '#FF8FA3']} icon="✨" title={t.premium.title} subtitle={t.premium.subtitle} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          {t.premium.perks.map((perk) => (
            <Text key={perk} style={styles.perk}>
              {perk}
            </Text>
          ))}
        </Card>

        {premium ? (
          <Card>
            <Text style={styles.active}>{t.premium.active}</Text>
          </Card>
        ) : Platform.OS === 'web' ? (
          // Webversie (Vercel): geen aankopen mogelijk, dus doorsturen naar de app (besluit 2026-12-29).
          <Card>
            <Text style={styles.webText}>{t.premium.webGetApp}</Text>
            {IOS_STORE_URL ? (
              <Pressable onPress={() => Linking.openURL(IOS_STORE_URL!)} style={styles.storeButton} accessibilityRole="link">
                <Text style={styles.storeText}>{` ${t.premium.webIos}`}</Text>
              </Pressable>
            ) : (
              <Text style={styles.muted}>{t.premium.webIosSoon}</Text>
            )}
            <Pressable onPress={() => Linking.openURL(ANDROID_STORE_URL)} style={styles.storeButton} accessibilityRole="link">
              <Text style={styles.storeText}>{`▶ ${t.premium.webAndroid}`}</Text>
            </Pressable>
          </Card>
        ) : !isPurchasesConfigured ? (
          <Text style={styles.muted}>{t.premium.notAvailable}</Text>
        ) : (
          <>
            <View style={styles.plans}>
              {planButton('monthly', t.premium.monthly, t.premium.perMonth, prices.monthly)}
              {planButton('annual', t.premium.annual, t.premium.perYear, prices.annual)}
            </View>
            {purchasing && <ActivityIndicator color={colors.accent} />}
            {purchaseError ? <Text style={styles.error}>{t.premium.error}</Text> : null}
            <Text style={styles.muted}>{t.premium.terms}</Text>
          </>
        )}

        {isPurchasesConfigured && (
          <Pressable onPress={restorePurchases} disabled={purchasing} style={styles.restore}>
            <Text style={styles.restoreText}>{t.premium.restore}</Text>
          </Pressable>
        )}

        {__DEV__ && (
          <View style={styles.devRow}>
            <Text style={styles.muted}>{t.premium.devToggle}</Text>
            <Switch value={premium} onValueChange={setPremium} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    perk: { fontSize: 15, color: c.ink, lineHeight: 22 },
    active: { fontSize: 15, fontWeight: '700', color: c.ink },
    plans: { flexDirection: 'row', gap: 10 },
    plan: {
      flex: 1,
      backgroundColor: c.card,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: c.line,
      padding: 16,
      alignItems: 'center',
      gap: 4,
    },
    planHighlight: { borderColor: c.accent },
    planBadge: {
      alignSelf: 'center',
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
      backgroundColor: c.mint,
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 2,
      overflow: 'hidden',
    },
    planLabel: { fontSize: 13, fontWeight: '800', color: c.inkSoft, textTransform: 'uppercase' },
    planPrice: { fontSize: 22, fontWeight: '800', color: c.ink },
    planPeriod: { fontSize: 12, color: c.inkSoft },
    disabled: { opacity: 0.5 },
    muted: { fontSize: 12, color: c.inkSoft, lineHeight: 18, textAlign: 'center' },
    error: { color: c.danger, textAlign: 'center' },
    restore: { alignSelf: 'center', padding: 8 },
    restoreText: { color: c.accentDark, fontWeight: '700' },
    webText: { fontSize: 15, color: c.ink, lineHeight: 22 },
    storeButton: { backgroundColor: c.ink, borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 10 },
    storeText: { color: c.bg, fontSize: 16, fontWeight: '700' },
    devRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  });
}
