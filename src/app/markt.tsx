import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { MarketOfferModal, type Offer, useAgeText } from '@/components/market-offer';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useLanguage } from '@/hooks/use-language';
import { useMarket } from '@/hooks/use-market';
import { confirmAsync } from '@/lib/confirm';
import { tr } from '@/lib/localize';
import {
  cropInfo,
  deleteMyShare,
  isValidStarCodeSuffix,
  loadStarCodeSuffix,
  MARKET_CROPS,
  MarketError,
  myShareId,
  shareMarket,
  STAR_CODE_LENGTH,
  STAR_CODE_PREFIX,
  starCodeSuffix,
  todaysCrops,
} from '@/lib/market';

const MAX_CROPS = 3;
const OFFERS_PER_CROP = 5;

/**
 * Greenmarket: beste crop-prijzen die spelers op dezelfde server zelf gedeeld hebben, plus zelf delen
 * (Star Code + max. 3 crops met prijs). Data in Supabase, zie supabase/market.sql en src/lib/market.ts.
 */
export default function MarketScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const bottomSpace = useBottomSpace();
  const ageText = useAgeText();
  const { server, shares, rankings, loading, error, refresh, configured } = useMarket();
  const [offer, setOffer] = useState<Offer | null>(null);

  const [starCode, setStarCode] = useState('');
  const [prices, setPrices] = useState<{ crop: string; coin: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [mineId, setMineId] = useState<number | null>(null);

  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (server) loadStarCodeSuffix(server).then(setStarCode);
  }, [server]);

  // De crops van vandaag (wat anderen al deelden) staan vast klaar, zolang je zelf nog niets gekozen hebt.
  const suggested = todaysCrops(shares);
  useEffect(() => {
    if (!touched && suggested.length > 0) setPrices((list) => (list.length === 0 ? suggested.map((crop) => ({ crop, coin: '' })) : list));
  }, [touched, suggested.join(',')]);
  useEffect(() => {
    if (server) myShareId(server).then(setMineId);
  }, [server, shares]);

  const mine = shares.find((s) => s.id === mineId) ?? null;

  const toggleCrop = (crop: string) => {
    setMessage(null);
    setTouched(true);
    setPrices((list) =>
      list.some((p) => p.crop === crop)
        ? list.filter((p) => p.crop !== crop)
        : list.length >= MAX_CROPS
          ? list
          : [...list, { crop, coin: '' }]
    );
  };

  const submit = async () => {
    if (!server) return;
    const filled = prices.filter((p) => Number(p.coin) > 0).map((p) => ({ crop: p.crop, coin: Number(p.coin) }));
    if (!isValidStarCodeSuffix(starCode)) return setMessage({ text: t.market.invalidCode, ok: false });
    if (filled.length === 0) return setMessage({ text: t.market.pickCrop, ok: false });
    setBusy(true);
    try {
      await shareMarket(server, starCode, filled);
      setTouched(true);
      setPrices([]);
      setMessage({ text: t.market.shared, ok: true });
      await refresh();
    } catch (e) {
      setMessage({
        text:
          e instanceof MarketError && e.kind === 'rate_limited'
            ? t.market.rateLimited
            : e instanceof MarketError && e.kind === 'invalid'
              ? t.market.invalidCode
              : t.market.error,
        ok: false,
      });
    } finally {
      setBusy(false);
    }
  };

  const removeMine = async () => {
    if (!server || !(await confirmAsync(t.market.deleteTitle, t.market.deleteText, t.market.delete, t.common.cancel))) return;
    try {
      await deleteMyShare(server);
      setMineId(null);
      await refresh();
    } catch {
      setMessage({ text: t.market.error, ok: false });
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#7ED9A6', '#FFD36E']} icon="💰" title={t.market.title} subtitle={t.market.subtitle} showBack />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>{t.market.intro}</Text>
        {server ? (
          <Pressable onPress={() => router.push('/profiel')} style={styles.serverRow} accessibilityRole="button">
            <Text style={styles.serverText}>{`${t.market.server}: ${t.server.names[server]}`}</Text>
            <Text style={styles.serverLink}>{`${t.market.changeServer} ›`}</Text>
          </Pressable>
        ) : null}

        {!configured ? (
          <Card>
            <Text style={styles.muted}>{t.market.notConfigured}</Text>
          </Card>
        ) : (
          <>
            <Card title={`🏆 ${t.market.best}`}>
              {loading && shares.length === 0 ? (
                <ActivityIndicator color={colors.accent} />
              ) : error ? (
                <Text style={styles.muted}>{t.market.error}</Text>
              ) : rankings.length === 0 ? (
                <Text style={styles.muted}>{t.market.empty}</Text>
              ) : (
                rankings.map((r) => {
                  const crop = cropInfo(r.crop, language);
                  return (
                    <View key={r.crop} style={styles.cropBlock}>
                      <Text style={styles.cropTitle}>
                        {`${crop.emoji} ${crop.name}`}
                        <Text
                          style={
                            styles.muted
                          }>{`  · ${r.offers.length} ${r.offers.length === 1 ? t.market.planet : t.market.planets}`}</Text>
                      </Text>
                      {r.offers.slice(0, OFFERS_PER_CROP).map((o, i) => (
                        <Pressable
                          key={o.share.id}
                          onPress={() => setOffer({ crop: r.crop, coin: o.coin, share: o.share })}
                          style={({ pressed }) => [styles.offerRow, i === 0 && styles.offerBest, pressed && { opacity: 0.7 }]}
                          accessibilityRole="button">
                          <Text style={styles.offerCoin}>{`🪙 ${o.coin}`}</Text>
                          <Text style={styles.offerCode} numberOfLines={1}>
                            {o.share.star_code}
                          </Text>
                          <Text style={styles.offerAge}>{ageText(o.share.created_at)}</Text>
                          <Text style={styles.chevron}>›</Text>
                        </Pressable>
                      ))}
                    </View>
                  );
                })
              )}
              <Pressable onPress={refresh} hitSlop={6}>
                <Text style={styles.link}>{`↻ ${t.market.refresh}`}</Text>
              </Pressable>
            </Card>

            {mine ? (
              <Card title={`📍 ${t.market.yours}`}>
                <Text style={styles.mineCode}>{mine.star_code}</Text>
                <Text style={styles.muted}>
                  {mine.prices
                    .map((p) => `${cropInfo(p.crop, language).emoji} ${cropInfo(p.crop, language).name} 🪙 ${p.coin}`)
                    .join('   ')}
                </Text>
                <Text style={styles.muted}>{ageText(mine.created_at)}</Text>
                <Pressable onPress={removeMine} hitSlop={6}>
                  <Text style={styles.danger}>{t.market.delete}</Text>
                </Pressable>
              </Card>
            ) : null}

            <Card title={`📤 ${t.market.shareTitle}`}>
              <Text style={styles.muted}>{t.market.shareIntro}</Text>
              <Text style={styles.label}>{t.market.starCode}</Text>
              <View style={styles.codeRow}>
                <Text style={styles.codePrefix}>{server ? STAR_CODE_PREFIX[server] : ''}</Text>
                <TextInput
                  value={starCode}
                  onChangeText={(v) => server && setStarCode(starCodeSuffix(v, server))}
                  placeholder={t.market.starCodePlaceholder}
                  placeholderTextColor={colors.inkSoft}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={STAR_CODE_LENGTH + 6}
                  style={styles.codeInput}
                  accessibilityLabel={t.market.starCode}
                />
              </View>
              <Text style={styles.note}>{t.market.starCodeHint}</Text>
              {!touched && suggested.length > 0 ? <Text style={styles.ok}>{t.market.todaysCrops}</Text> : null}
              <View style={styles.pills}>
                {MARKET_CROPS.map((c) => {
                  const active = prices.some((p) => p.crop === c.key);
                  const disabled = !active && prices.length >= MAX_CROPS;
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => toggleCrop(c.key)}
                      disabled={disabled}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: active, disabled }}
                      style={[styles.pill, active && styles.pillActive, disabled && styles.pillDisabled]}>
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>{`${c.emoji} ${tr(c.label, language)}`}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {prices.map((p) => {
                const crop = cropInfo(p.crop, language);
                return (
                  <View key={p.crop} style={styles.priceRow}>
                    <Text style={styles.priceName}>{`${crop.emoji} ${crop.name}`}</Text>
                    <TextInput
                      value={p.coin}
                      onChangeText={(v) =>
                        setPrices((list) => list.map((x) => (x.crop === p.crop ? { ...x, coin: v.replace(/[^0-9]/g, '').slice(0, 3) } : x)))
                      }
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor={colors.inkSoft}
                      style={[styles.input, styles.coinInput]}
                      accessibilityLabel={`${crop.name} ${t.market.coins}`}
                    />
                    <Text style={styles.muted}>{t.market.coins}</Text>
                  </View>
                );
              })}
              {message ? <Text style={message.ok ? styles.ok : styles.danger}>{message.text}</Text> : null}
              <Pressable onPress={submit} disabled={busy} style={[styles.button, busy && { opacity: 0.5 }]} accessibilityRole="button">
                <Text style={styles.buttonText}>{busy ? t.market.sharing : t.market.share}</Text>
              </Pressable>
              <Text style={styles.note}>{t.market.publicNote}</Text>
            </Card>
          </>
        )}
      </ScrollView>
      <MarketOfferModal offer={offer} onClose={() => setOffer(null)} onReported={refresh} />
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 14 },
    intro: { fontSize: 14, color: c.inkSoft, lineHeight: 20 },
    serverRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    serverText: { fontSize: 14, fontWeight: '700', color: c.ink },
    serverLink: { fontSize: 13, fontWeight: '700', color: c.accentDark },
    muted: { fontSize: 13, color: c.inkSoft, lineHeight: 18, fontWeight: '400' },
    cropBlock: { gap: 6, marginBottom: 6 },
    cropTitle: { fontSize: 15, fontWeight: '800', color: c.ink },
    offerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: c.surfaceSoft,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
    },
    offerBest: { backgroundColor: c.doneBg, borderWidth: 1, borderColor: c.doneBorder },
    offerCoin: { fontSize: 15, fontWeight: '800', color: c.ink, minWidth: 54 },
    offerCode: { flex: 1, fontSize: 14, fontWeight: '600', color: c.ink, letterSpacing: 0.5 },
    offerAge: { fontSize: 12, color: c.inkSoft },
    chevron: { fontSize: 18, color: c.inkSoft },
    link: { fontSize: 13, fontWeight: '700', color: c.accentDark },
    mineCode: { fontSize: 17, fontWeight: '800', color: c.ink, letterSpacing: 1 },
    label: { fontSize: 13, fontWeight: '700', color: c.inkSoft },
    input: {
      backgroundColor: c.surfaceSoft,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.line,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      color: c.ink,
    },
    codeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surfaceSoft,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.line,
      paddingHorizontal: 12,
    },
    codePrefix: { fontSize: 16, fontWeight: '800', color: c.ink },
    codeInput: { flex: 1, paddingVertical: 10, paddingHorizontal: 4, fontSize: 16, fontWeight: '600', color: c.ink, letterSpacing: 1 },
    pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    pill: { borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, paddingVertical: 7, paddingHorizontal: 12 },
    pillActive: { backgroundColor: c.accent, borderColor: c.accent },
    pillDisabled: { opacity: 0.4 },
    pillText: { fontSize: 13, fontWeight: '600', color: c.ink },
    pillTextActive: { color: '#FFFFFF' },
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    priceName: { flex: 1, fontSize: 15, fontWeight: '700', color: c.ink },
    coinInput: { width: 80, textAlign: 'center' },
    ok: { fontSize: 14, fontWeight: '700', color: c.mint },
    danger: { fontSize: 14, fontWeight: '700', color: c.danger },
    button: { backgroundColor: c.accent, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
    buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
    note: { fontSize: 12, color: c.inkSoft, textAlign: 'center' },
  });
}
