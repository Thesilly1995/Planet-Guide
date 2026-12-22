import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MarketOfferModal, type Offer } from '@/components/market-offer';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useLanguage } from '@/hooks/use-language';
import { useMarket } from '@/hooks/use-market';
import { cropInfo } from '@/lib/market';

/**
 * Balkje op Home onder de verjaardag (idee Silvana 2026-12-22): de beste Greenmarket-prijs per crop
 * op de server van de speler. Tik op een crop → Star Code van die planeet.
 */
export function MarketBar() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const { rankings, configured, refresh } = useMarket();
  const [offer, setOffer] = useState<Offer | null>(null);
  const top = rankings.slice(0, 3);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t.market.homeTitle}</Text>
      {!configured ? (
        <Text style={styles.muted}>{t.market.notConfigured}</Text>
      ) : top.length === 0 ? (
        <Text style={styles.muted}>{t.market.homeEmpty}</Text>
      ) : (
        <View style={styles.row}>
          {top.map((r) => {
            const best = r.offers[0];
            const crop = cropInfo(r.crop, language);
            return (
              <Pressable
                key={r.crop}
                onPress={() => setOffer({ crop: r.crop, coin: best.coin, share: best.share })}
                style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityLabel={`${crop.name}: ${best.coin} ${t.market.coins}`}>
                <Text style={styles.chipEmoji}>{crop.emoji}</Text>
                <Text style={styles.chipName} numberOfLines={1}>
                  {crop.name}
                </Text>
                <Text style={styles.chipPrice}>{`🪙 ${best.coin}`}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <Pressable onPress={() => router.push('/markt')} hitSlop={6}>
        <Text style={styles.link}>{t.market.homeMore}</Text>
      </Pressable>
      <MarketOfferModal offer={offer} onClose={() => setOffer(null)} onReported={refresh} />
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: { backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, padding: 14, gap: 10 },
    title: { fontSize: 15, fontWeight: '800', color: c.ink },
    muted: { fontSize: 13, color: c.inkSoft, lineHeight: 18 },
    row: { flexDirection: 'row', gap: 8 },
    chip: {
      flex: 1,
      backgroundColor: c.surfaceSoft,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.line,
      paddingVertical: 10,
      alignItems: 'center',
      gap: 2,
    },
    chipEmoji: { fontSize: 24 },
    chipName: { fontSize: 12, fontWeight: '700', color: c.ink, paddingHorizontal: 4 },
    chipPrice: { fontSize: 14, fontWeight: '800', color: c.accentDark },
    link: { fontSize: 13, fontWeight: '700', color: c.accentDark },
  });
}
