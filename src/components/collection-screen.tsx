import { Image } from 'expo-image';
import { type Href, useRouter } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { DisclaimerBox } from '@/components/disclaimer-box';
import { ProgressBar } from '@/components/progress-bar';
import { ScreenHeader } from '@/components/screen-header';
import { Segmented } from '@/components/segmented';
import { type ThemeColors, useColors } from '@/constants/colors';
import type { CollectionDef, CollectionGroup, CollectionItem, Season, TimeOfDay } from '@/data/types';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useLanguage } from '@/hooks/use-language';
import { countDone, useProgress } from '@/hooks/use-progress';
import { tr } from '@/lib/localize';

/** `museum` = nog niet aan het museum gegeven (alleen bij collecties met `museum`). */
type StatusFilter = 'all' | 'open' | 'done' | 'museum';

const SEASON_ORDER: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const SEASON_EMOJI: Record<Season, string> = { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' };
const TIME_EMOJI: Record<TimeOfDay, string> = { any: '🕒', day: '🌤️', night: '🌙' };
const TIME_ORDER: TimeOfDay[] = ['any', 'day', 'night'];
const STAR_COUNT = 5;

/**
 * Sterren = een waardering van 0 t/m 5 onder een eigen sleutel in de voortgang. Opgeslagen als
 * gevuld bitmasker (3 sterren = 0b00111), zodat oudere losse-sterren-data (bv. 1★+3★ = 0b101)
 * gewoon als hoogste ster (3) wordt gelezen.
 */
export function starsKey(collectionId: string) {
  return `${collectionId}:stars`;
}
/** Museumvinkje: eigen sleutel in de voortgang, 1 = al aan het museum gegeven. */
export function museumKey(collectionId: string) {
  return `${collectionId}:museum`;
}
const ALL_SUBS = '__all__';

type GroupRow =
  | {
      kind: 'header';
      key: string;
      group: CollectionGroup;
      done: number;
      total: number;
      open: boolean;
    }
  | { kind: 'cards'; key: string; items: CollectionItem[] };

/**
 * Generiek collectiescherm: zoeken, filteren op sub-categorie en status, en
 * per item de status bijhouden. Tik = volgende status, lang drukken = details.
 */
export function CollectionScreen({
  collection,
  showBack,
  initialItemId,
  title,
  switcher,
}: {
  collection: CollectionDef;
  showBack?: boolean;
  /** Andere koptitel (bv. "Wezens" in de Omnidex). */
  title?: string;
  /** Extra knoppen bovenin de kop, boven de sub-tabs (Omnidex: vissen/insecten/kustwezens). */
  switcher?: ReactNode;
  /** Opent meteen het detailvenster van dit item (bv. vanuit Zoeken). */
  initialItemId?: string;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const { data, getStatus, setStatus } = useProgress();
  const bottomSpace = useBottomSpace();
  const router = useRouter();

  const [sub, setSub] = useState<string>(ALL_SUBS);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [season, setSeason] = useState<Season | 'all'>('all');
  const [time, setTime] = useState<TimeOfDay | 'all'>('all');
  const [sortAZ, setSortAZ] = useState(false);
  const [detail, setDetail] = useState<CollectionItem | null>(() => collection.items.find((i) => i.id === initialItemId) ?? null);
  /** Handmatig open/dicht geklapte groepen; anders geldt `group.collapsed`. */
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const subLabels = useMemo(() => new Map((collection.subTabs ?? []).map((x) => [x.key, x.label])), [collection.subTabs]);
  const groupMap = useMemo(() => new Map((collection.groups ?? []).map((g) => [g.key, g])), [collection.groups]);

  const doneStatus = collection.statuses.length;
  const statusCount = collection.statuses.length + 1;

  const subItems = useMemo(
    () => (sub === ALL_SUBS ? collection.items : collection.items.filter((i) => i.sub === sub)),
    [collection.items, sub]
  );

  const hasSeasons = useMemo(() => collection.items.some((i) => i.seasons), [collection.items]);
  const hasTimes = useMemo(() => collection.items.some((i) => i.time), [collection.items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = subItems.filter((item) => {
      // Zoeken in de gekozen taal én in het Engels (de naam die veel spelers kennen).
      // Bij groepen (bv. bloemsoort) telt ook de groepsnaam mee: "lelie" vindt alle lelies.
      // `search` bevat extra zoektermen, bv. ingrediënten: "melk" vindt alle recepten met melk.
      const group = item.group ? groupMap.get(item.group) : undefined;
      if (
        q &&
        !tr(item.name, language).toLowerCase().includes(q) &&
        !item.name.en.toLowerCase().includes(q) &&
        !item.search?.includes(q) &&
        !(group && (tr(group.label, language).toLowerCase().includes(q) || group.label.en.toLowerCase().includes(q)))
      )
        return false;
      if (season !== 'all' && item.seasons && !item.seasons.includes(season)) return false;
      // Overdag / 's nachts: ook items die de hele dag te vinden zijn. Hele dag: alleen die.
      if (time !== 'all' && item.time && item.time !== time && !(time !== 'any' && item.time === 'any')) return false;
      const s = getStatus(collection.id, item.id);
      if (filter === 'open' && s >= doneStatus) return false;
      if (filter === 'done' && s < doneStatus) return false;
      if (filter === 'museum' && getStatus(museumKey(collection.id), item.id) > 0) return false;
      return true;
    });
    if (sortAZ) result.sort((a, b) => tr(a.name, language).localeCompare(tr(b.name, language), language));
    return result;
  }, [subItems, query, language, season, time, sortAZ, filter, getStatus, collection.id, doneStatus, groupMap]);

  const searching = query.trim().length > 0;

  /** Met groepen: kop per groep (volgorde sub-tab, dan groep) en daaronder rijen van 3 kaarten. */
  const rows = useMemo<GroupRow[] | null>(() => {
    const defs = collection.groups;
    if (!defs) return null;
    const subIndex = (k?: string) => {
      const i = collection.subTabs?.findIndex((x) => x.key === k) ?? -1;
      return i < 0 ? Number.MAX_SAFE_INTEGER : i;
    };
    const groupIndex = new Map(defs.map((g, i) => [g.key, i]));
    const buckets = new Map<string, CollectionItem[]>();
    for (const item of visible) {
      const k = item.group ?? '';
      const list = buckets.get(k);
      if (list) list.push(item);
      else buckets.set(k, [item]);
    }
    const keys = [...buckets.keys()].sort((a, b) => {
      const ga = groupMap.get(a);
      const gb = groupMap.get(b);
      return subIndex(ga?.sub) - subIndex(gb?.sub) || (groupIndex.get(a) ?? -1) - (groupIndex.get(b) ?? -1);
    });
    const out: GroupRow[] = [];
    for (const k of keys) {
      const list = buckets.get(k)!;
      const group = groupMap.get(k);
      let open = true;
      if (group) {
        const all = subItems.filter((i) => i.group === k).map((i) => i.id);
        open = searching || (openGroups[k] ?? !group.collapsed);
        out.push({
          kind: 'header',
          key: `h:${k}`,
          group,
          done: countDone(data, collection.id, all, doneStatus),
          total: all.length,
          open,
        });
      }
      if (!open) continue;
      for (let i = 0; i < list.length; i += 3)
        out.push({
          kind: 'cards',
          key: `r:${k}:${i}`,
          items: list.slice(i, i + 3),
        });
    }
    return out;
  }, [collection.groups, collection.subTabs, collection.id, visible, groupMap, subItems, searching, openGroups, data, doneStatus]);

  const toggleGroup = (g: CollectionGroup) =>
    setOpenGroups((prev) => ({
      ...prev,
      [g.key]: !(prev[g.key] ?? !g.collapsed),
    }));

  const done = countDone(
    data,
    collection.id,
    subItems.map((i) => i.id),
    doneStatus
  );

  const starRating = (itemId: string) => {
    const mask = getStatus(starsKey(collection.id), itemId);
    return mask > 0 ? Math.min(STAR_COUNT, Math.floor(Math.log2(mask)) + 1) : 0;
  };
  /** Tik op ster n = n sterren gevuld; nog eens op dezelfde ster = weer leeg. */
  const toggleStar = (itemId: string, star: number) => {
    const next = starRating(itemId) === star ? 0 : (1 << star) - 1;
    setStatus(starsKey(collection.id), itemId, next);
    // Een ster aanvinken betekent dat je het item hebt: dan meteen als verzameld markeren.
    if (next !== 0 && getStatus(collection.id, itemId) === 0) setStatus(collection.id, itemId, doneStatus);
  };

  const inMuseum = (itemId: string) => getStatus(museumKey(collection.id), itemId) > 0;
  const toggleMuseum = (itemId: string) => {
    const next = inMuseum(itemId) ? 0 : 1;
    setStatus(museumKey(collection.id), itemId, next);
    // Wie iets aan het museum geeft, heeft het gevangen: dan meteen als verzameld markeren.
    if (next && getStatus(collection.id, itemId) === 0) setStatus(collection.id, itemId, doneStatus);
  };

  const seasonText = (item: CollectionItem, short: boolean) => {
    if (!item.seasons) return null;
    if (item.seasons.length === 4) return t.seasons.all;
    const ordered = SEASON_ORDER.filter((x) => item.seasons!.includes(x));
    return short ? ordered.map((x) => SEASON_EMOJI[x]).join('') : ordered.map((x) => `${SEASON_EMOJI[x]} ${t.seasons[x]}`).join(', ');
  };

  const statusLabel = (s: number) => (s === 0 ? t.collections.notStarted : t.statuses[collection.statuses[s - 1]]);

  const renderCard = (item: CollectionItem) => {
    const s = getStatus(collection.id, item.id);
    const isDone = s >= doneStatus;
    return (
      <Pressable
        key={item.id}
        style={[styles.card, s > 0 && styles.cardStarted, isDone && styles.cardDone]}
        onPress={() => setStatus(collection.id, item.id, (s + 1) % statusCount)}
        onLongPress={() => setDetail(item)}
        accessibilityRole="button"
        accessibilityLabel={`${tr(item.name, language)}: ${statusLabel(s)}`}>
        <ItemVisual item={item} fallback={collection.icon} styles={styles} />
        <Text style={styles.name} numberOfLines={item.emoji === '' && !item.image ? 3 : 2}>
          {tr(item.name, language)}
        </Text>
        {collection.subTabsAreLocations && item.sub ? (
          <Text style={styles.meta} numberOfLines={2}>
            {`📍 ${tr(subLabels.get(item.sub), language)}`}
          </Text>
        ) : null}
        {(item.seasons || item.time) && (
          <Text style={styles.meta} numberOfLines={1}>
            {[seasonText(item, true), item.time ? TIME_EMOJI[item.time] : null].filter(Boolean).join(' · ')}
          </Text>
        )}
        {item.colors && (
          <View style={styles.dots}>
            {item.colors.map((c, i) => (
              <View key={i} style={[styles.dot, { backgroundColor: c }]} />
            ))}
          </View>
        )}
        {item.price !== undefined && <Text style={styles.meta}>{`🪙 ${item.price}`}</Text>}
        {item.market && <Text style={styles.meta}>{`📈 ${item.market[0]}–${item.market[1]}`}</Text>}
        {collection.stars && <StarRow rating={starRating(item.id)} onToggle={(star) => toggleStar(item.id, star)} styles={styles} />}
        {collection.museum && (
          <MuseumToggle
            on={inMuseum(item.id)}
            onToggle={() => toggleMuseum(item.id)}
            label={t.collections.museum}
            a11y={t.collections.inMuseum}
            styles={styles}
          />
        )}
        {s > 0 && (
          <View style={[styles.badge, isDone ? styles.badgeDone : styles.badgeStarted]}>
            <Text style={styles.badgeText}>{isDone ? '✓' : statusLabel(s)}</Text>
          </View>
        )}
      </Pressable>
    );
  };

  const listHeader =
    collection.items.length > 0 ? (
      <View style={styles.listHeader}>
        <ProgressBar value={done} total={subItems.length} color={collection.gradient[1]} />
        <Text style={styles.hint}>{t.collections.hint}</Text>
        {collection.tips
          ?.filter((tip) => !tip.subs || sub === ALL_SUBS || tip.subs.includes(sub))
          .map((tip, i) => (
            <View key={i} style={styles.tipCard}>
              <Text style={styles.tipText}>{tr(tip.text, language)}</Text>
            </View>
          ))}
        {collection.links
          ?.filter((l) => !l.subs || sub === ALL_SUBS || l.subs.includes(sub))
          .map((l) => (
            <Pressable key={l.href} style={styles.linkCard} onPress={() => router.push(l.href as Href)} accessibilityRole="link">
              <Text style={styles.linkIcon}>{l.icon}</Text>
              <Text style={styles.linkText}>{tr(l.label, language)}</Text>
              <Text style={styles.linkArrow}>›</Text>
            </Pressable>
          ))}
      </View>
    ) : null;
  const listEmpty =
    collection.items.length === 0 ? (
      <View style={styles.empty}>
        <Text style={styles.emptyIcon}>{collection.icon}</Text>
        <Text style={styles.emptyTitle}>{t.collections.emptyTitle}</Text>
        <Text style={styles.emptyText}>{t.collections.emptyText}</Text>
      </View>
    ) : (
      <Text style={styles.noResults}>{t.collections.noResults}</Text>
    );
  const listFooter = (
    <View style={styles.footer}>
      <DisclaimerBox text={t.disclaimer} />
    </View>
  );

  const subOptions = collection.subTabs
    ? [
        { key: ALL_SUBS, label: t.collections.filterAll },
        ...collection.subTabs.map((s) => ({
          key: s.key,
          label: tr(s.label, language),
        })),
      ]
    : null;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        gradient={collection.gradient}
        icon={collection.icon}
        title={title ?? tr(collection.title, language)}
        subtitle={t.collections.progress(done, subItems.length)}
        showBack={showBack}>
        {switcher}
        {subOptions && <Segmented options={subOptions} value={sub} onChange={setSub} onDark wrap />}
      </ScreenHeader>

      <View style={styles.controls}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.collections.search}
          placeholderTextColor={colors.inkSoft}
          style={styles.search}
          clearButtonMode="while-editing"
        />
        <View style={styles.filterRow}>
          <View style={styles.filterGrow}>
            <Segmented<StatusFilter>
              options={[
                { key: 'all', label: t.collections.filterAll },
                { key: 'open', label: t.collections.filterOpen },
                { key: 'done', label: t.collections.filterDone },
                ...(collection.museum ? [{ key: 'museum' as const, label: `🏛️ ${t.collections.filterMuseum}` }] : []),
              ]}
              value={filter}
              onChange={setFilter}
              wrap={collection.museum}
            />
          </View>
          <Pressable
            onPress={() => setSortAZ(!sortAZ)}
            style={[styles.sortPill, sortAZ && styles.sortPillActive]}
            accessibilityRole="switch"
            accessibilityState={{ checked: sortAZ }}>
            <Text style={[styles.sortText, sortAZ && styles.sortTextActive]}>{`↕ ${t.collections.sortAZ}`}</Text>
          </Pressable>
        </View>
        {hasSeasons && (
          <Segmented<Season | 'all'>
            options={[
              { key: 'all', label: t.seasons.all },
              ...SEASON_ORDER.map((x) => ({
                key: x,
                label: `${SEASON_EMOJI[x]} ${t.seasons[x]}`,
              })),
            ]}
            value={season}
            onChange={setSeason}
            wrap
          />
        )}
        {hasTimes && (
          <Segmented<TimeOfDay | 'all'>
            options={[{ key: 'all', label: t.times.all }, ...TIME_ORDER.map((x) => ({ key: x, label: `${TIME_EMOJI[x]} ${t.times[x]}` }))]}
            value={time}
            onChange={setTime}
            wrap
          />
        )}
      </View>

      {rows ? (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.key}
          contentContainerStyle={[styles.list, { paddingBottom: bottomSpace }]}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          ListFooterComponent={listFooter}
          renderItem={({ item: r }) =>
            r.kind === 'header' ? (
              <Pressable
                style={styles.groupHeader}
                onPress={() => toggleGroup(r.group)}
                accessibilityRole="button"
                accessibilityState={{ expanded: r.open }}>
                <Text style={styles.groupChevron}>{r.open ? '▾' : '▸'}</Text>
                <Text style={styles.groupTitle} numberOfLines={1}>
                  {tr(r.group.label, language)}
                </Text>
                <Text style={[styles.groupCount, r.done === r.total && styles.groupCountDone]}>
                  {r.done === r.total ? `✓ ${r.done}/${r.total}` : `${r.done}/${r.total}`}
                </Text>
              </Pressable>
            ) : (
              <View style={styles.groupRow}>{r.items.map(renderCard)}</View>
            )
          }
        />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          numColumns={3}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[styles.list, { paddingBottom: bottomSpace }]}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          ListFooterComponent={listFooter}
          renderItem={({ item }) => renderCard(item)}
        />
      )}

      <Modal visible={detail !== null} transparent animationType="fade" onRequestClose={() => setDetail(null)}>
        <Pressable style={styles.backdrop} onPress={() => setDetail(null)}>
          {detail && (
            <Pressable style={styles.sheet} onPress={() => {}}>
              <ScrollView contentContainerStyle={styles.sheetContent}>
                <View style={styles.sheetVisual}>
                  <ItemVisual item={detail} fallback={collection.icon} styles={styles} large />
                </View>
                {detail.group && groupMap.get(detail.group) ? (
                  <Text style={styles.sheetGroup}>{tr(groupMap.get(detail.group)!.label, language)}</Text>
                ) : null}
                <Text style={styles.sheetTitle}>{tr(detail.name, language)}</Text>
                {detail.details?.map((d, i) => (
                  <View key={i} style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{tr(d.label, language)}</Text>
                    <Text style={styles.detailValue}>{tr(d.value, language)}</Text>
                  </View>
                ))}
                {collection.subTabsAreLocations && detail.sub ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.collections.location}</Text>
                    <Text style={styles.detailValue}>{tr(collection.subTabs?.find((x) => x.key === detail.sub)?.label, language)}</Text>
                  </View>
                ) : null}
                {detail.seasons ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.collections.seasons}</Text>
                    <Text style={styles.detailValue}>{seasonText(detail, false)}</Text>
                  </View>
                ) : null}
                {detail.time ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.collections.time}</Text>
                    <Text style={styles.detailValue}>{`${TIME_EMOJI[detail.time]} ${t.times[detail.time]}`}</Text>
                  </View>
                ) : null}
                {detail.price !== undefined ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.collections.price}</Text>
                    <Text style={styles.detailValue}>{`🪙 ${t.collections.coins(detail.price)}`}</Text>
                  </View>
                ) : null}
                {detail.market ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t.collections.marketPrice}</Text>
                    <Text style={styles.detailValue}>{`📈 ${detail.market[0]} – ${t.collections.coins(detail.market[1])}`}</Text>
                  </View>
                ) : null}
                {detail.note ? <Text style={styles.note}>{tr(detail.note, language)}</Text> : null}
                {collection.stars && (
                  <>
                    <Text style={styles.sectionLabel}>{t.collections.stars}</Text>
                    <StarRow rating={starRating(detail.id)} onToggle={(star) => toggleStar(detail.id, star)} styles={styles} large />
                  </>
                )}
                {collection.museum && (
                  <>
                    <Text style={styles.sectionLabel}>{t.collections.museum}</Text>
                    <MuseumToggle
                      on={inMuseum(detail.id)}
                      onToggle={() => toggleMuseum(detail.id)}
                      label={t.collections.inMuseum}
                      a11y={t.collections.inMuseum}
                      styles={styles}
                      large
                    />
                  </>
                )}
                <Text style={styles.sectionLabel}>{t.collections.status}</Text>
                <View style={styles.statusRow}>
                  {Array.from({ length: statusCount }, (_, s) => {
                    const active = getStatus(collection.id, detail.id) === s;
                    return (
                      <Pressable
                        key={s}
                        onPress={() => setStatus(collection.id, detail.id, s)}
                        style={[styles.statusButton, active && styles.statusButtonActive]}>
                        <Text style={[styles.statusButtonText, active && styles.statusButtonTextActive]}>{statusLabel(s)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Pressable style={styles.closeButton} onPress={() => setDetail(null)}>
                  <Text style={styles.closeText}>{t.common.close}</Text>
                </Pressable>
              </ScrollView>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </View>
  );
}

/** Vinkje "Museum" onder de sterren (vis, insect, kustwezen). */
function MuseumToggle({
  on,
  onToggle,
  label,
  a11y,
  styles,
  large,
}: {
  on: boolean;
  onToggle: () => void;
  label: string;
  a11y: string;
  styles: ReturnType<typeof makeStyles>;
  large?: boolean;
}) {
  return (
    <Pressable
      onPress={onToggle}
      hitSlop={large ? 4 : 2}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={a11y}
      style={[styles.museum, large && styles.museumLarge, on && styles.museumOn]}>
      <View style={[styles.museumBox, on && styles.museumBoxOn]}>{on ? <Text style={styles.museumCheck}>✓</Text> : null}</View>
      <Text style={[styles.museumText, large && styles.museumTextLarge, on && styles.museumTextOn]} numberOfLines={1}>
        {large ? `🏛️ ${label}` : label}
      </Text>
    </Pressable>
  );
}

function StarRow({
  rating,
  onToggle,
  styles,
  large,
}: {
  rating: number;
  onToggle: (star: number) => void;
  styles: ReturnType<typeof makeStyles>;
  large?: boolean;
}) {
  return (
    <View style={large ? styles.starRowLarge : styles.starRow}>
      {Array.from({ length: STAR_COUNT }, (_, i) => {
        const star = i + 1;
        const on = star <= rating;
        return (
          <Pressable
            key={star}
            onPress={() => onToggle(star)}
            hitSlop={large ? 4 : 2}
            accessibilityRole="radio"
            accessibilityState={{ checked: star === rating }}
            accessibilityLabel={`${star}★`}
            style={large ? styles.starLarge : styles.star}>
            <Text style={[large ? styles.starTextLarge : styles.starText, on ? styles.starOn : styles.starOff]}>
              {large ? `${star}★` : '★'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ItemVisual({
  item,
  fallback,
  styles,
  large,
}: {
  item: CollectionItem;
  fallback: string;
  styles: ReturnType<typeof makeStyles>;
  large?: boolean;
}) {
  const size = large ? styles.visualLarge : styles.visual;
  if (item.image) {
    const source = typeof item.image === 'string' ? { uri: item.image } : item.image;
    return <Image source={source} style={size} contentFit="contain" transition={150} />;
  }
  // emoji: '' = bewust geen icoon, alleen de naam (bv. outfit-sets bij kleding)
  if (item.emoji === '') return null;
  return (
    <View style={[size, styles.emojiWrap]}>
      <Text style={large ? styles.emojiLarge : styles.emoji}>{item.emoji ?? fallback}</Text>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    controls: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
    filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    filterGrow: { flex: 1 },
    sortPill: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
    },
    sortPillActive: { backgroundColor: c.accent, borderColor: c.accent },
    sortText: { fontSize: 12, fontWeight: '700', color: c.inkSoft },
    sortTextActive: { color: '#FFFFFF' },
    search: {
      backgroundColor: c.card,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 14,
      color: c.ink,
      borderWidth: 1,
      borderColor: c.line,
    },
    list: { padding: 16, gap: 10 },
    listHeader: { gap: 6, marginBottom: 4 },
    hint: { fontSize: 11, color: c.inkSoft, textAlign: 'center' },
    tipCard: {
      backgroundColor: c.noteBg,
      borderRadius: 12,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: c.noteBorder,
    },
    tipText: { fontSize: 12, color: c.noteText, lineHeight: 17 },
    row: { gap: 10 },
    groupRow: { flexDirection: 'row', gap: 10 },
    card: {
      flex: 1,
      maxWidth: '32%',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.line,
      padding: 10,
      gap: 6,
    },
    cardStarted: { borderColor: c.sun },
    cardDone: { backgroundColor: c.doneBg, borderColor: c.doneBorder },
    visual: { width: 56, height: 56, borderRadius: 14 },
    visualLarge: { width: 120, height: 120, borderRadius: 24 },
    emojiWrap: {
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emoji: { fontSize: 28 },
    emojiLarge: { fontSize: 60 },
    name: {
      fontSize: 11,
      color: c.ink,
      textAlign: 'center',
      fontWeight: '600',
    },
    meta: { fontSize: 10, color: c.inkSoft, textAlign: 'center' },
    linkCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: c.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.accent,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginTop: 4,
    },
    linkIcon: { fontSize: 20 },
    linkText: { flex: 1, fontSize: 14, fontWeight: '800', color: c.accentDark },
    linkArrow: { fontSize: 20, color: c.accentDark, fontWeight: '700' },
    dots: { flexDirection: 'row', gap: 3 },
    dot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: c.line,
    },
    groupHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: c.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.line,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    groupChevron: { fontSize: 14, color: c.accentDark, width: 14 },
    groupTitle: { flex: 1, fontSize: 14, fontWeight: '800', color: c.ink },
    groupCount: { fontSize: 12, fontWeight: '700', color: c.inkSoft },
    groupCountDone: { color: c.mint },
    starRow: { flexDirection: 'row', gap: 1 },
    museum: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.line,
      alignSelf: 'center',
    },
    museumLarge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8 },
    museumOn: { backgroundColor: c.doneBg, borderColor: c.doneBorder },
    museumBox: {
      width: 14,
      height: 14,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: c.inkSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    museumBoxOn: { backgroundColor: c.mint, borderColor: c.mint },
    museumCheck: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', lineHeight: 12 },
    museumText: { fontSize: 11, fontWeight: '700', color: c.inkSoft },
    museumTextLarge: { fontSize: 14 },
    museumTextOn: { color: c.ink },
    star: { paddingHorizontal: 1 },
    starText: { fontSize: 15 },
    starRowLarge: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    starLarge: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.line,
      backgroundColor: c.surfaceSoft,
    },
    starTextLarge: { fontSize: 14, fontWeight: '800' },
    starOn: { color: '#F5B82E' },
    starOff: { color: c.inkSoft, opacity: 0.3 },
    badge: {
      position: 'absolute',
      top: 6,
      right: 6,
      borderRadius: 999,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    badgeDone: { backgroundColor: c.mint },
    badgeStarted: { backgroundColor: c.sun },
    badgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
    empty: { alignItems: 'center', padding: 32, gap: 8 },
    emptyIcon: { fontSize: 48 },
    emptyTitle: { fontSize: 17, fontWeight: '800', color: c.ink },
    emptyText: {
      fontSize: 13,
      color: c.inkSoft,
      textAlign: 'center',
      lineHeight: 19,
    },
    noResults: { textAlign: 'center', color: c.inkSoft, padding: 24 },
    footer: { marginTop: 16 },
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(10,8,30,0.55)',
      justifyContent: 'center',
      padding: 24,
    },
    sheet: {
      backgroundColor: c.card,
      borderRadius: 24,
      maxHeight: '85%',
      width: '100%',
      maxWidth: 440,
      alignSelf: 'center',
    },
    sheetContent: { padding: 20, gap: 10 },
    sheetVisual: { alignItems: 'center' },
    sheetGroup: {
      fontSize: 12,
      fontWeight: '800',
      color: c.inkSoft,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    sheetTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: c.ink,
      textAlign: 'center',
    },
    detailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.line,
      paddingVertical: 6,
    },
    detailLabel: { fontSize: 13, color: c.inkSoft },
    detailValue: {
      fontSize: 13,
      color: c.ink,
      fontWeight: '600',
      flexShrink: 1,
      textAlign: 'right',
    },
    note: { fontSize: 13, color: c.inkSoft, lineHeight: 19 },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '800',
      color: c.inkSoft,
      marginTop: 6,
      textTransform: 'uppercase',
    },
    statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    statusButton: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.line,
      backgroundColor: c.surfaceSoft,
    },
    statusButtonActive: { backgroundColor: c.accent, borderColor: c.accent },
    statusButtonText: { fontSize: 13, fontWeight: '700', color: c.inkSoft },
    statusButtonTextActive: { color: '#FFFFFF' },
    closeButton: { alignSelf: 'center', marginTop: 8, padding: 10 },
    closeText: { color: c.accentDark, fontWeight: '700' },
  });
}
