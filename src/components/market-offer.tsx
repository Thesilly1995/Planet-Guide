import * as Clipboard from 'expo-clipboard';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { type ThemeColors, useColors } from '@/constants/colors';
import { useLanguage } from '@/hooks/use-language';
import { confirmAsync } from '@/lib/confirm';
import { ageMinutes, cropInfo, type MarketShare, reportShare } from '@/lib/market';

export type Offer = { crop: string; coin: number; share: MarketShare };

/** "12 min geleden" / "3 uur geleden". */
export function useAgeText() {
  const { t } = useLanguage();
  return (iso: string) => {
    const min = ageMinutes(iso);
    return min < 1 ? t.market.justNow : min < 60 ? `${min} ${t.market.minAgo}` : `${Math.floor(min / 60)} ${t.market.hoursAgo}`;
  };
}

/** Popup bij een aanbieding: waar je heen moet (Star Code + kopiëren), hoe oud de prijs is, en melden. */
export function MarketOfferModal({ offer, onClose, onReported }: { offer: Offer | null; onClose: () => void; onReported?: () => void }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const ageText = useAgeText();
  const [copied, setCopied] = useState(false);

  const close = () => {
    setCopied(false);
    onClose();
  };

  const copy = async () => {
    if (!offer) return;
    await Clipboard.setStringAsync(offer.share.star_code);
    setCopied(true);
  };

  const report = async () => {
    if (!offer) return;
    if (!(await confirmAsync(t.market.reportTitle, t.market.reportText, t.market.report, t.common.cancel))) return;
    await reportShare(offer.share.id).catch(() => {});
    close();
    onReported?.();
  };

  const crop = offer ? cropInfo(offer.crop, language) : null;

  return (
    <Modal visible={offer !== null} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close}>
        {offer && crop ? (
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.emoji}>{crop.emoji}</Text>
            <Text style={styles.title}>{crop.name}</Text>
            <Text style={styles.price}>{`🪙 ${offer.coin} ${t.market.coins}`}</Text>
            <Text style={styles.label}>{t.market.fly}</Text>
            <Pressable
              onPress={copy}
              style={styles.codeBox}
              accessibilityRole="button"
              accessibilityLabel={`${t.market.copy} ${offer.share.star_code}`}>
              <Text style={styles.code} selectable>
                {offer.share.star_code}
              </Text>
              <Text style={styles.copy}>{copied ? `✓ ${t.market.copied}` : `📋 ${t.market.copy}`}</Text>
            </Pressable>
            <Text style={styles.muted}>{ageText(offer.share.created_at)}</Text>
            <View style={styles.actions}>
              <Pressable onPress={report} hitSlop={8}>
                <Text style={styles.report}>{`⚑ ${t.market.report}`}</Text>
              </Pressable>
              <Pressable onPress={close} style={styles.closeButton}>
                <Text style={styles.closeText}>{t.market.close}</Text>
              </Pressable>
            </View>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(20,16,40,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
    sheet: { width: '100%', maxWidth: 420, backgroundColor: c.card, borderRadius: 24, padding: 22, alignItems: 'center', gap: 8 },
    emoji: { fontSize: 44 },
    title: { fontSize: 22, fontWeight: '800', color: c.ink },
    price: { fontSize: 18, fontWeight: '700', color: c.accentDark },
    label: { fontSize: 13, color: c.inkSoft, marginTop: 8 },
    codeBox: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      backgroundColor: c.iconBg,
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    code: { fontSize: 18, fontWeight: '800', color: c.ink, letterSpacing: 1 },
    copy: { fontSize: 14, fontWeight: '700', color: c.accentDark },
    muted: { fontSize: 13, color: c.inkSoft },
    actions: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    report: { fontSize: 14, color: c.danger, fontWeight: '600' },
    closeButton: { backgroundColor: c.accent, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 22 },
    closeText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  });
}
