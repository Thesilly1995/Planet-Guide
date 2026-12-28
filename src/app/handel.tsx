import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { useAgeText } from '@/components/market-offer';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useLanguage } from '@/hooks/use-language';
import { useTrading } from '@/hooks/use-trading';
import { confirmAsync } from '@/lib/confirm';
import { tr } from '@/lib/localize';
import { isValidStarCodeSuffix, loadStarCodeSuffix, MarketError, STAR_CODE_LENGTH, STAR_CODE_PREFIX, starCodeSuffix } from '@/lib/market';
import {
  deleteMyRack,
  MAX_RACK_ITEMS,
  myRackId,
  type Rack,
  rackMatches,
  reportRack,
  searchTradeItems,
  shareRack,
  tradeItem,
} from '@/lib/trading';

const PAGE = 30;

/**
 * Handel: rekjes van spelers op dezelfde server (max. 3 dingen met prijs per stuk en aantal) + zelf je rekje
 * delen. Alles behalve kleding en meubels. Data in Supabase, zie supabase/trading.sql en src/lib/trading.ts.
 */
export default function TradingScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const bottomSpace = useBottomSpace();
  const ageText = useAgeText();
  const { server, racks, loading, error, refresh, configured } = useTrading();

  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const [starCode, setStarCode] = useState('');
  const [pick, setPick] = useState('');
  const [items, setItems] = useState<{ item: string; price: string; qty: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [mineId, setMineId] = useState<number | null>(null);

  useEffect(() => {
    if (server) loadStarCodeSuffix(server).then(setStarCode);
  }, [server]);
  useEffect(() => {
    if (server) myRackId(server).then(setMineId);
  }, [server, racks]);

  const mine = racks.find((r) => r.id === mineId) ?? null;
  const visible = racks.filter((r) => rackMatches(r, query, language));
  const suggestions =
    items.length >= MAX_RACK_ITEMS ? [] : searchTradeItems(pick, language).filter((s) => !items.some((i) => i.item === s.key));

  const copy = async (rack: Rack) => {
    await Clipboard.setStringAsync(rack.star_code);
    setCopiedId(rack.id);
  };

  const report = async (rack: Rack) => {
    if (!(await confirmAsync(t.trading.reportTitle, t.trading.reportText, t.market.report, t.common.cancel))) return;
    await reportRack(rack.id).catch(() => {});
    refresh();
  };

  const addItem = (key: string) => {
    setMessage(null);
    setPick('');
    setItems((list) =>
      list.length >= MAX_RACK_ITEMS || list.some((i) => i.item === key) ? list : [...list, { item: key, price: '', qty: '1' }]
    );
  };
  const update = (key: string, field: 'price' | 'qty', value: string, max: number) =>
    setItems((list) => list.map((i) => (i.item === key ? { ...i, [field]: value.replace(/[^0-9]/g, '').slice(0, max) } : i)));

  const submit = async () => {
    if (!server) return;
    const filled = items
      .filter((i) => Number(i.price) > 0 && Number(i.qty) > 0)
      .map((i) => ({ item: i.item, price: Number(i.price), qty: Number(i.qty) }));
    if (!isValidStarCodeSuffix(starCode)) return setMessage({ text: t.market.invalidCode, ok: false });
    if (filled.length === 0) return setMessage({ text: t.trading.pickItem, ok: false });
    setBusy(true);
    try {
      await shareRack(server, starCode, filled);
      setItems([]);
      setMessage({ text: t.trading.shared, ok: true });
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
    if (!server || !(await confirmAsync(t.trading.deleteTitle, t.trading.deleteText, t.market.delete, t.common.cancel))) return;
    try {
      await deleteMyRack(server);
      setMineId(null);
      await refresh();
    } catch {
      setMessage({ text: t.market.error, ok: false });
    }
  };

  const itemRows = (rack: Rack) =>
    rack.items.map((r) => {
      const info = tradeItem(r.item, language);
      return (
        <View key={r.item} style={styles.itemRow}>
          <Text style={styles.itemEmoji}>{info.emoji}</Text>
          <View style={styles.itemMain}>
            <Text style={styles.itemName} numberOfLines={2}>
              {info.name}
            </Text>
            <Text style={styles.itemPrice}>{`🪙 ${r.price} ${t.trading.each}`}</Text>
          </View>
          <Text style={styles.itemQty}>{t.trading.left(r.qty)}</Text>
        </View>
      );
    });

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#FFB38A', '#A699FF']} icon="🤝" title={t.trading.title} subtitle={t.trading.subtitle} showBack />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>{t.trading.intro}</Text>
        {server ? (
          <Pressable onPress={() => router.push('/profiel')} style={styles.serverRow} accessibilityRole="button">
            <Text style={styles.serverText}>{`${t.market.server}: ${t.server.names[server]}`}</Text>
            <Text style={styles.serverLink}>{`${t.market.changeServer} ›`}</Text>
          </Pressable>
        ) : null}

        {!configured ? (
          <Card>
            <Text style={styles.muted}>{t.trading.notConfigured}</Text>
          </Card>
        ) : (
          <>
            <TextInput
              value={query}
              onChangeText={(v) => {
                setQuery(v);
                setShown(PAGE);
              }}
              placeholder={t.trading.search}
              placeholderTextColor={colors.inkSoft}
              style={styles.input}
              accessibilityLabel={t.trading.search}
            />

            <Card title={`🛒 ${t.trading.racks(visible.length)}`}>
              {loading && racks.length === 0 ? (
                <ActivityIndicator color={colors.accent} />
              ) : error ? (
                <Text style={styles.muted}>{t.market.error}</Text>
              ) : racks.length === 0 ? (
                <Text style={styles.muted}>{t.trading.empty}</Text>
              ) : visible.length === 0 ? (
                <Text style={styles.muted}>{t.trading.noResults}</Text>
              ) : (
                visible.slice(0, shown).map((rack) => (
                  <View key={rack.id} style={styles.rack}>
                    <View style={styles.rackHead}>
                      <View style={styles.itemMain}>
                        <Text style={styles.rackCode}>{rack.star_code}</Text>
                        <Text style={styles.muted}>{ageText(rack.created_at)}</Text>
                      </View>
                      <Pressable onPress={() => copy(rack)} style={styles.copyButton} accessibilityRole="button">
                        <Text style={styles.copyText}>{copiedId === rack.id ? `✓ ${t.market.copied}` : `📋 ${t.market.copy}`}</Text>
                      </Pressable>
                    </View>
                    {itemRows(rack)}
                    {rack.id !== mineId ? (
                      <Pressable onPress={() => report(rack)} hitSlop={6} style={styles.reportLink}>
                        <Text style={styles.reportText}>{t.market.report}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ))
              )}
              {visible.length > shown ? (
                <Pressable onPress={() => setShown((n) => n + PAGE)} hitSlop={6}>
                  <Text style={styles.link}>{`${t.trading.more} ›`}</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={refresh} hitSlop={6}>
                <Text style={styles.link}>{`↻ ${t.market.refresh}`}</Text>
              </Pressable>
            </Card>

            {mine ? (
              <Card title={`📍 ${t.trading.yours}`}>
                <Text style={styles.rackCode}>{mine.star_code}</Text>
                {itemRows(mine)}
                <Text style={styles.muted}>{ageText(mine.created_at)}</Text>
                <Pressable onPress={removeMine} hitSlop={6}>
                  <Text style={styles.danger}>{t.trading.delete}</Text>
                </Pressable>
              </Card>
            ) : null}

            <Card title={`📤 ${t.trading.shareTitle}`}>
              <Text style={styles.muted}>{t.trading.shareIntro}</Text>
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

              {items.map((i) => {
                const info = tradeItem(i.item, language);
                return (
                  <View key={i.item} style={styles.formItem}>
                    <View style={styles.formItemHead}>
                      <Text style={styles.itemName} numberOfLines={2}>{`${info.emoji} ${info.name}`}</Text>
                      <Pressable
                        onPress={() => setItems((list) => list.filter((x) => x.item !== i.item))}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={`${t.trading.remove}: ${info.name}`}>
                        <Text style={styles.removeText}>✕</Text>
                      </Pressable>
                    </View>
                    <View style={styles.formFields}>
                      <Text style={styles.muted}>{t.trading.price}</Text>
                      <TextInput
                        value={i.price}
                        onChangeText={(v) => update(i.item, 'price', v, 5)}
                        keyboardType="number-pad"
                        placeholder="0"
                        placeholderTextColor={colors.inkSoft}
                        style={[styles.input, styles.numberInput]}
                        accessibilityLabel={`${info.name} ${t.trading.price}`}
                      />
                      <Text style={styles.muted}>{t.trading.qty}</Text>
                      <TextInput
                        value={i.qty}
                        onChangeText={(v) => update(i.item, 'qty', v, 3)}
                        keyboardType="number-pad"
                        placeholder="1"
                        placeholderTextColor={colors.inkSoft}
                        style={[styles.input, styles.numberInput]}
                        accessibilityLabel={`${info.name} ${t.trading.qty}`}
                      />
                    </View>
                  </View>
                );
              })}

              {items.length < MAX_RACK_ITEMS ? (
                <>
                  <Text style={styles.label}>{t.trading.addItem(items.length + 1, MAX_RACK_ITEMS)}</Text>
                  <TextInput
                    value={pick}
                    onChangeText={setPick}
                    placeholder={t.trading.addPlaceholder}
                    placeholderTextColor={colors.inkSoft}
                    style={styles.input}
                    accessibilityLabel={t.trading.addPlaceholder}
                  />
                  {suggestions.map((s) => (
                    <Pressable
                      key={s.key}
                      onPress={() => addItem(s.key)}
                      style={({ pressed }) => [styles.suggestion, pressed && { opacity: 0.7 }]}
                      accessibilityRole="button">
                      <Text style={styles.itemEmoji}>{s.emoji}</Text>
                      <View style={styles.itemMain}>
                        <Text style={styles.itemName}>{tr(s.name, language)}</Text>
                        <Text style={styles.muted}>{tr(s.collectionTitle, language)}</Text>
                      </View>
                      <Text style={styles.addText}>＋</Text>
                    </Pressable>
                  ))}
                </>
              ) : (
                <Text style={styles.muted}>{t.trading.full}</Text>
              )}

              {message ? <Text style={message.ok ? styles.ok : styles.danger}>{message.text}</Text> : null}
              <Pressable onPress={submit} disabled={busy} style={[styles.button, busy && { opacity: 0.5 }]} accessibilityRole="button">
                <Text style={styles.buttonText}>{busy ? t.market.sharing : t.trading.share}</Text>
              </Pressable>
              <Text style={styles.note}>{t.trading.publicNote}</Text>
            </Card>
          </>
        )}
      </ScrollView>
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
    rack: { backgroundColor: c.surfaceSoft, borderRadius: 16, padding: 12, gap: 8, marginBottom: 4 },
    rackHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    rackCode: { fontSize: 16, fontWeight: '800', color: c.ink, letterSpacing: 0.5 },
    copyButton: { backgroundColor: c.accent, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
    copyText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
    itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.card, borderRadius: 12, padding: 10 },
    itemEmoji: { fontSize: 26, width: 34, textAlign: 'center' },
    itemMain: { flex: 1, gap: 2 },
    itemName: { flex: 1, fontSize: 15, fontWeight: '700', color: c.ink },
    itemPrice: { fontSize: 14, fontWeight: '700', color: c.ink },
    itemQty: { fontSize: 13, fontWeight: '700', color: c.inkSoft },
    reportLink: { alignSelf: 'flex-end' },
    reportText: { fontSize: 12, color: c.inkSoft, textDecorationLine: 'underline' },
    link: { fontSize: 13, fontWeight: '700', color: c.accentDark },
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
    formItem: { backgroundColor: c.surfaceSoft, borderRadius: 12, padding: 10, gap: 8 },
    formItemHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    formFields: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    numberInput: { width: 76, textAlign: 'center', backgroundColor: c.card },
    removeText: { fontSize: 16, color: c.inkSoft, fontWeight: '700' },
    suggestion: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surfaceSoft, borderRadius: 12, padding: 8 },
    addText: { fontSize: 20, color: c.accentDark, fontWeight: '700' },
    ok: { fontSize: 14, fontWeight: '700', color: c.mint },
    danger: { fontSize: 14, fontWeight: '700', color: c.danger },
    button: { backgroundColor: c.accent, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
    buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
    note: { fontSize: 12, color: c.inkSoft, textAlign: 'center' },
  });
}
