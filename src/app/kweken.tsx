import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Card } from '@/components/card';
import { DisclaimerBox } from '@/components/disclaimer-box';
import { PremiumLock } from '@/components/premium-lock';
import { ScreenHeader } from '@/components/screen-header';
import { Segmented } from '@/components/segmented';
import { type ThemeColors, useColors } from '@/constants/colors';
import { cropsCollection } from '@/data/collections/crops';
import { type BreedNode, FLOWER_BREEDING, type Rarity } from '@/data/flower-breeding';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useLanguage } from '@/hooks/use-language';
import { usePremium } from '@/hooks/use-premium';
import { useProgress } from '@/hooks/use-progress';
import { tr } from '@/lib/localize';

/** Maatvoering van een kweekboom (px). */
const MAX_U = 72; // breedte per kolom (smaller als de boom anders niet past)
const MIN_U = 58;
const ROW = 112; // hoogte per rij
const CIRCLE = 46;
const NODE_H = 84; // cirkel + label
const LINE = 2;

const RARITY_COLOR: Record<Rarity, string> = { grey: '#B9B4A4', blue: '#6FA8DC', purple: '#B48BE0', gold: '#E8B53A' };

type Placed = { key: string; id: string; rarity: Rarity; x: number; y: number };
type Segment = { left: number; top: number; width: number; height: number };

/**
 * Zet een boom om in posities: interne bloemen staan op rij = hun hoogte, losse bloemen
 * direct boven hun kind. Bladeren krijgen van links naar rechts een eigen kolom; een kind
 * staat midden onder zijn twee ouders. De gekweekte kleur staat onderaan.
 */
function layoutTree(root: BreedNode, U: number) {
  const height = (n: BreedNode): number => (n.parents ? 1 + Math.max(height(n.parents[0]), height(n.parents[1])) : 0);
  const nodes: Placed[] = [];
  const lines: Segment[] = [];
  let slot = 0;
  const place = (n: BreedNode, row: number, path: string): number => {
    let x: number;
    if (n.parents) {
      const [a, b] = n.parents;
      const rowA = a.parents ? height(a) : row - 1;
      const rowB = b.parents ? height(b) : row - 1;
      const xa = place(a, rowA, `${path}0`);
      const xb = place(b, rowB, `${path}1`);
      x = (xa + xb) / 2;
      const top = row * ROW;
      const bar = top - 12;
      for (const [px, prow] of [
        [xa, rowA],
        [xb, rowB],
      ]) {
        const start = prow * ROW + NODE_H;
        lines.push({ left: px - LINE / 2, top: start, width: LINE, height: bar - start });
      }
      lines.push({ left: xa, top: bar - LINE / 2, width: xb - xa, height: LINE });
      lines.push({ left: x - LINE / 2, top: bar, width: LINE, height: top - bar });
    } else {
      x = slot * U + U / 2;
      slot += 1;
    }
    nodes.push({ key: path, id: n.id, rarity: n.rarity, x, y: row * ROW });
    return x;
  };
  const rows = height(root);
  place(root, rows, 'r');
  return { nodes, lines, width: slot * U, height: rows * ROW + NODE_H, U };
}

export default function BreedingScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const { getStatus, setStatus } = useProgress();
  const bottomSpace = useBottomSpace();
  const [species, setSpecies] = useState(FLOWER_BREEDING[0].group);

  const items = useMemo(() => new Map(cropsCollection.items.map((i) => [i.id, i])), []);
  const groups = useMemo(() => new Map((cropsCollection.groups ?? []).map((g) => [g.key, g])), []);
  const current = FLOWER_BREEDING.find((b) => b.group === species) ?? FLOWER_BREEDING[0];
  const { width: windowWidth } = useWindowDimensions();
  // Beschikbare breedte in een kaart (scherm max. 520 breed op web, min. paddings).
  const available = Math.min(windowWidth, 520) - 32 - 18;
  const trees = useMemo(
    () =>
      current.trees.map((root) => {
        const leaves = (n: BreedNode): number => (n.parents ? leaves(n.parents[0]) + leaves(n.parents[1]) : 1);
        return layoutTree(root, Math.max(MIN_U, Math.min(MAX_U, Math.floor(available / leaves(root)))));
      }),
    [current, available]
  );

  const { premium } = usePremium();

  // Bloemen kweken is een Premium-functie.
  if (!premium) {
    return (
      <View style={styles.screen}>
        <ScreenHeader gradient={cropsCollection.gradient} icon="🌸" title={t.breeding.title} subtitle={t.breeding.subtitle} showBack />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
          <PremiumLock title={`🌸 ${t.breeding.title}`} text={t.premium.lockedBreeding} />
        </ScrollView>
      </View>
    );
  }

  const collected = (id: string) => getStatus(cropsCollection.id, id) > 0;
  const toggle = (id: string) => setStatus(cropsCollection.id, id, collected(id) ? 0 : cropsCollection.statuses.length);

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={cropsCollection.gradient} icon="🌸" title={t.breeding.title} subtitle={t.breeding.subtitle} showBack>
        <Segmented
          options={FLOWER_BREEDING.map((b) => ({ key: b.group, label: tr(groups.get(b.group)?.label, language) }))}
          value={species}
          onChange={setSpecies}
          onDark
          wrap
        />
      </ScreenHeader>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        {trees.length === 0 ? (
          <Card>
            <Text style={styles.muted}>{t.breeding.none}</Text>
          </Card>
        ) : (
          <>
            <Text style={styles.hint}>{t.breeding.hint}</Text>
            {trees.map((tree, i) => (
              <Card key={`${species}-${i}`} style={styles.treeCard}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.treeScroll}>
                  <View style={{ width: tree.width, height: tree.height }}>
                    {tree.lines.map((l, j) => (
                      <View key={j} style={[styles.line, l]} />
                    ))}
                    {tree.nodes.map((n) => {
                      const item = items.get(n.id);
                      const done = collected(n.id);
                      const fills = item?.colors?.length ? item.colors : ['#DDD'];
                      return (
                        <Pressable
                          key={n.key}
                          onPress={() => toggle(n.id)}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: done }}
                          accessibilityLabel={tr(item?.name, language)}
                          style={[styles.node, { left: n.x - (tree.U + 16) / 2, top: n.y, width: tree.U + 16 }]}>
                          <View style={[styles.circle, { borderColor: RARITY_COLOR[n.rarity] }]}>
                            <View style={styles.fill}>
                              {fills.map((c, k) => (
                                <View key={k} style={{ flex: 1, backgroundColor: c }} />
                              ))}
                            </View>
                            {done ? (
                              <View style={styles.badge}>
                                <Text style={styles.badgeText}>✓</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.label} numberOfLines={2}>
                            {tr(item?.name, language)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              </Card>
            ))}
          </>
        )}

        <Card title={t.breeding.how}>
          {t.breeding.steps.map((step, i) => (
            <View key={i} style={styles.step}>
              <Text style={styles.stepNo}>{i + 1}</Text>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
          <View style={styles.legend}>
            {(Object.keys(RARITY_COLOR) as Rarity[]).map((r) => (
              <View key={r} style={[styles.legendDot, { borderColor: RARITY_COLOR[r] }]} />
            ))}
            <Text style={[styles.muted, styles.legendText]}>{t.breeding.rarity}</Text>
          </View>
          <Text style={styles.muted}>{`⚠️ ${t.breeding.fade}`}</Text>
          <Text style={styles.source}>{t.breeding.source}</Text>
        </Card>
        <DisclaimerBox text={t.disclaimer} />
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    hint: { fontSize: 11, color: c.inkSoft, textAlign: 'center' },
    treeCard: { paddingHorizontal: 8 },
    treeScroll: { flexGrow: 1, justifyContent: 'center' },
    line: { position: 'absolute', backgroundColor: c.inkSoft, opacity: 0.45, borderRadius: 1 },
    node: { position: 'absolute', alignItems: 'center', gap: 4 },
    circle: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, borderWidth: 4, backgroundColor: c.card },
    fill: { flex: 1, flexDirection: 'row', borderRadius: CIRCLE / 2, overflow: 'hidden' },
    badge: {
      position: 'absolute',
      right: -6,
      top: -6,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: c.mint,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: c.card,
    },
    badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
    label: { fontSize: 11, fontWeight: '700', color: c.ink, textAlign: 'center' },
    step: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    stepNo: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: c.accent,
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 12,
      textAlign: 'center',
      lineHeight: 22,
      overflow: 'hidden',
    },
    stepText: { flex: 1, fontSize: 13, color: c.ink, lineHeight: 19 },
    legend: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
    legendDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 4 },
    legendText: { flex: 1, minWidth: 180, marginLeft: 4 },
    muted: { fontSize: 13, color: c.inkSoft, lineHeight: 19 },
    source: { fontSize: 11, color: c.inkSoft, textAlign: 'right' },
  });
}
