import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { type ThemeColors, useColors } from '@/constants/colors';
import { PLAYER_PROFILE_KEY } from '@/constants/storage';
import { useLanguage } from '@/hooks/use-language';

interface PlayerProfile {
  /** Data-URI (verkleinde JPEG), zodat de foto overal werkt en niet verdwijnt. */
  photo: string | null;
  name: string;
  planet: string;
  uid: string;
  /** Levels van de 3 hobby's en de boom Luca Arbor (alleen cijfers, als tekst). */
  levels: Record<LevelKey, string>;
}
type LevelKey = 'gardening' | 'delivery' | 'cooking' | 'arbor';
const LEVELS: { key: LevelKey; emoji: string }[] = [
  { key: 'gardening', emoji: '🌱' },
  { key: 'delivery', emoji: '📦' },
  { key: 'cooking', emoji: '🍳' },
  { key: 'arbor', emoji: '🌳' },
];
const EMPTY_LEVELS: Record<LevelKey, string> = { gardening: '', delivery: '', cooking: '', arbor: '' };
const EMPTY: PlayerProfile = { photo: null, name: '', planet: '', uid: '', levels: EMPTY_LEVELS };
const PHOTO_SIZE = 320;

/**
 * Spelerkaart bovenaan Profiel: foto van je personage, naam, planeetnaam en UID (kopieerbaar).
 * Alles blijft lokaal op dit toestel (geen Cloud Save, niet gedeeld).
 */
export function PlayerCard() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useLanguage();
  const p = t.profile.player;
  const [profile, setProfile] = useState<PlayerProfile>(EMPTY);
  const [copied, setCopied] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(PLAYER_PROFILE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        setProfile({ ...EMPTY, ...saved, levels: { ...EMPTY_LEVELS, ...saved.levels } });
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
  }, []);

  const update = (patch: Partial<PlayerProfile>) =>
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      if (loaded.current) AsyncStorage.setItem(PLAYER_PROFILE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
      if (result.canceled || !result.assets[0]) return;
      // Verkleinen tot een klein vierkant, zodat het opslaan licht blijft.
      const image = await ImageManipulator.manipulate(result.assets[0].uri).resize({ width: PHOTO_SIZE }).renderAsync();
      const saved = await image.saveAsync({ compress: 0.75, format: SaveFormat.JPEG, base64: true });
      if (saved.base64) update({ photo: `data:image/jpeg;base64,${saved.base64}` });
    } catch {
      Alert.alert(p.title, p.photoError);
    }
  };

  const copyUid = async () => {
    if (!profile.uid) return;
    await Clipboard.setStringAsync(profile.uid);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Card title={`🧑‍🌾 ${p.title}`}>
      <View style={styles.row}>
        <View style={styles.photoCol}>
          <Pressable
            onPress={pickPhoto}
            style={styles.photo}
            accessibilityRole="button"
            accessibilityLabel={profile.photo ? p.change : p.pick}>
            {profile.photo ? (
              <Image source={{ uri: profile.photo }} style={styles.photoImg} contentFit="cover" />
            ) : (
              <Text style={styles.photoEmoji}>📷</Text>
            )}
          </Pressable>
          <Pressable onPress={pickPhoto} hitSlop={6}>
            <Text style={styles.link}>{profile.photo ? p.change : p.pick}</Text>
          </Pressable>
          {profile.photo ? (
            <Pressable onPress={() => update({ photo: null })} hitSlop={6}>
              <Text style={styles.small}>{p.remove}</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.fields}>
          <Text style={styles.label}>{p.name}</Text>
          <TextInput
            style={styles.input}
            value={profile.name}
            onChangeText={(name) => update({ name })}
            placeholder={p.namePh}
            placeholderTextColor={colors.inkSoft}
            maxLength={40}
          />
          <Text style={styles.label}>{p.planet}</Text>
          <TextInput
            style={styles.input}
            value={profile.planet}
            onChangeText={(planet) => update({ planet })}
            placeholder={p.planetPh}
            placeholderTextColor={colors.inkSoft}
            maxLength={40}
          />
          <Text style={styles.label}>{p.uid}</Text>
          <View style={styles.uidRow}>
            <TextInput
              style={[styles.input, styles.uidInput]}
              value={profile.uid}
              onChangeText={(uid) => update({ uid: uid.trim() })}
              placeholder={p.uidPh}
              placeholderTextColor={colors.inkSoft}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={40}
              selectTextOnFocus
            />
            <Pressable
              onPress={copyUid}
              disabled={!profile.uid}
              style={[styles.copyBtn, !profile.uid && styles.copyBtnDisabled]}
              accessibilityRole="button"
              accessibilityLabel={t.home.copy}>
              <Text style={styles.copyText}>{copied ? '✓' : '📋'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
      <Text style={styles.sectionLabel}>{p.levels}</Text>
      <View style={styles.levelGrid}>
        {LEVELS.map(({ key, emoji }) => (
          <View key={key} style={styles.levelItem}>
            <Text style={styles.levelEmoji}>{emoji}</Text>
            <Text style={styles.levelName} numberOfLines={1}>
              {p[key]}
            </Text>
            <TextInput
              style={[styles.input, styles.levelInput]}
              value={profile.levels[key]}
              onChangeText={(v) => update({ levels: { ...profile.levels, [key]: v.replace(/[^0-9]/g, '') } })}
              placeholder="–"
              placeholderTextColor={colors.inkSoft}
              keyboardType="number-pad"
              maxLength={3}
              accessibilityLabel={`${p[key]} ${p.levels}`}
            />
          </View>
        ))}
      </View>
      <Text style={styles.small}>{p.local}</Text>
    </Card>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', gap: 14 },
    photoCol: { alignItems: 'center', gap: 6, width: 96 },
    photo: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    photoImg: { width: 96, height: 96 },
    photoEmoji: { fontSize: 34 },
    fields: { flex: 1, minWidth: 0, gap: 4 },
    label: { fontSize: 12, fontWeight: '700', color: c.inkSoft },
    input: {
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 7,
      fontSize: 14,
      color: c.ink,
      backgroundColor: c.surfaceSoft,
      minWidth: 0,
    },
    uidRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    uidInput: { flex: 1, minWidth: 0, width: 0 },
    copyBtn: { backgroundColor: c.accent, borderRadius: 10, width: 40, height: 36, alignItems: 'center', justifyContent: 'center' },
    copyBtnDisabled: { opacity: 0.4 },
    copyText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
    link: { color: c.accentDark, fontWeight: '700', fontSize: 12, textAlign: 'center' },
    sectionLabel: { fontSize: 12, fontWeight: '700', color: c.inkSoft, marginTop: 12, marginBottom: 6 },
    levelGrid: { gap: 6, marginBottom: 8 },
    levelItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: c.surfaceSoft,
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 6,
    },
    levelEmoji: { fontSize: 18 },
    levelName: { flex: 1, minWidth: 0, fontSize: 13, fontWeight: '600', color: c.ink },
    levelInput: { width: 48, textAlign: 'center', paddingHorizontal: 4, backgroundColor: c.card },
    small: { fontSize: 11, color: c.inkSoft, textAlign: 'center' },
  });
}
