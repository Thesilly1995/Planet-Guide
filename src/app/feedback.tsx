import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { isSupabaseConfigured } from '@/constants/supabase';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useLanguage } from '@/hooks/use-language';
import { confirmAsync } from '@/lib/confirm';
import {
  adminDeleteFeedback,
  adminLogin,
  adminLogout,
  deleteOwnFeedback,
  type Feedback,
  FeedbackError,
  fetchFeedback,
  loadLocalFeedbackState,
  postFeedback,
  reportFeedback,
} from '@/lib/feedback';

/**
 * Openbare feedback: iedereen kan lezen en plaatsen (zonder account). Je eigen feedback kan je
 * verwijderen op het toestel waarmee je hem plaatste; de beheerder kan alles verwijderen na
 * inloggen met het beheerderswachtwoord (gecontroleerd door de server).
 */
export default function FeedbackScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const bottomSpace = useBottomSpace();

  const [items, setItems] = useState<Feedback[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [mine, setMine] = useState<number[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [adminPassword, setAdminPassword] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  const [showAdmin, setShowAdmin] = useState(false);
  const [pwInput, setPwInput] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);

  const errorText = useCallback(
    (e: unknown) => (e instanceof FeedbackError && e.kind === 'rate_limited' ? t.feedback.rateLimited : t.feedback.error),
    [t]
  );

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setLoadError(false);
    try {
      const [list, local] = await Promise.all([fetchFeedback(), loadLocalFeedbackState()]);
      setItems(list);
      setMine(local.mine);
      setHidden(local.hidden);
      setAdminPassword(local.adminPassword);
    } catch {
      setLoadError(true);
      setItems((cur) => cur ?? []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const send = async () => {
    if (message.trim().length < 3) {
      setNotice({ text: t.feedback.tooShort, error: true });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const id = await postFeedback(name, message);
      setMine((m) => [...m, id]);
      setMessage('');
      setNotice({ text: t.feedback.sent, error: false });
      await load();
    } catch (e) {
      setNotice({ text: errorText(e), error: true });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: Feedback) => {
    const ok = await confirmAsync(t.feedback.deleteTitle, t.feedback.deleteText, t.feedback.delete, t.common.cancel);
    if (!ok) return;
    try {
      if (mine.includes(item.id)) await deleteOwnFeedback(item.id);
      else if (adminPassword) await adminDeleteFeedback(item.id, adminPassword);
      setItems((list) => list?.filter((f) => f.id !== item.id) ?? null);
    } catch (e) {
      if (e instanceof FeedbackError && e.kind === 'forbidden') {
        await adminLogout();
        setAdminPassword(null);
      }
      setNotice({ text: errorText(e), error: true });
    }
  };

  const report = async (item: Feedback) => {
    const ok = await confirmAsync(t.feedback.reportTitle, t.feedback.reportText, t.feedback.report, t.common.cancel);
    if (!ok) return;
    setHidden((h) => [...h, item.id]);
    try {
      await reportFeedback(item.id);
    } catch {
      // Lokaal blijft hij verborgen; de melding zelf is niet kritisch.
    }
  };

  const login = async () => {
    setAdminError(null);
    try {
      if (await adminLogin(pwInput)) {
        setAdminPassword(pwInput);
        setPwInput('');
        setShowAdmin(false);
      } else {
        setAdminError(t.feedback.adminWrong);
      }
    } catch {
      setAdminError(t.feedback.error);
    }
  };

  const logout = async () => {
    await adminLogout();
    setAdminPassword(null);
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' });
  const visible = (items ?? []).filter((f) => !hidden.includes(f.id) || mine.includes(f.id));

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#7ED9A6', '#8C7BFF']} icon="💬" title={t.feedback.title} subtitle={t.feedback.subtitle} showBack />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]} keyboardShouldPersistTaps="handled">
          {!isSupabaseConfigured ? (
            <Card>
              <Text style={styles.body}>{t.feedback.notConfigured}</Text>
            </Card>
          ) : (
            <>
              <Card>
                <Text style={styles.muted}>{t.feedback.intro}</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder={t.feedback.name}
                  placeholderTextColor={colors.inkSoft}
                  maxLength={40}
                />
                <TextInput
                  style={[styles.input, styles.message]}
                  value={message}
                  onChangeText={setMessage}
                  placeholder={t.feedback.message}
                  placeholderTextColor={colors.inkSoft}
                  maxLength={1000}
                  multiline
                  textAlignVertical="top"
                />
                <Text style={styles.counter}>{message.length} / 1000</Text>
                {notice ? <Text style={notice.error ? styles.error : styles.success}>{notice.text}</Text> : null}
                <Pressable style={[styles.primary, busy && styles.disabled]} onPress={send} disabled={busy}>
                  <Text style={styles.primaryText}>{busy ? t.feedback.sending : t.feedback.send}</Text>
                </Pressable>
              </Card>

              {adminPassword ? (
                <View style={styles.adminBar}>
                  <Text style={styles.adminText}>🔓 {t.feedback.adminActive}</Text>
                  <Pressable onPress={logout} hitSlop={8}>
                    <Text style={styles.link}>{t.feedback.adminLogout}</Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.listHeader}>
                <Text style={styles.section}>{t.feedback.all}</Text>
                <Pressable onPress={load} hitSlop={8}>
                  <Text style={styles.link}>↻ {t.feedback.refresh}</Text>
                </Pressable>
              </View>

              {items === null ? (
                <ActivityIndicator color={colors.accent} />
              ) : loadError ? (
                <Text style={styles.error}>{t.feedback.error}</Text>
              ) : visible.length === 0 ? (
                <Text style={styles.empty}>{t.feedback.empty}</Text>
              ) : (
                visible.map((f) => {
                  const own = mine.includes(f.id);
                  return (
                    <Card key={f.id} style={own ? styles.ownCard : undefined}>
                      <View style={styles.itemHead}>
                        <Text style={styles.author} numberOfLines={1}>
                          {f.name || t.feedback.anonymous}
                          {own ? <Text style={styles.yours}>{`  · ${t.feedback.yours}`}</Text> : null}
                        </Text>
                        <Text style={styles.date}>{formatDate(f.created_at)}</Text>
                      </View>
                      <Text style={styles.body} selectable>
                        {f.message}
                      </Text>
                      <View style={styles.itemFoot}>
                        <Text style={styles.meta}>{[f.app_version && `v${f.app_version}`, f.platform].filter(Boolean).join(' · ')}</Text>
                        <View style={styles.actions}>
                          {!own ? (
                            <Pressable onPress={() => report(f)} hitSlop={8}>
                              <Text style={styles.reportText}>{t.feedback.report}</Text>
                            </Pressable>
                          ) : null}
                          {own || adminPassword ? (
                            <Pressable onPress={() => remove(f)} hitSlop={8}>
                              <Text style={styles.deleteText}>{t.feedback.delete}</Text>
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    </Card>
                  );
                })
              )}

              {!adminPassword ? (
                showAdmin ? (
                  <Card title={`🔒 ${t.feedback.admin}`}>
                    <TextInput
                      style={styles.input}
                      value={pwInput}
                      onChangeText={setPwInput}
                      placeholder={t.feedback.adminPassword}
                      placeholderTextColor={colors.inkSoft}
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      onSubmitEditing={login}
                    />
                    {adminError ? <Text style={styles.error}>{adminError}</Text> : null}
                    <Pressable style={[styles.primary, !pwInput && styles.disabled]} onPress={login} disabled={!pwInput}>
                      <Text style={styles.primaryText}>{t.feedback.adminLogin}</Text>
                    </Pressable>
                  </Card>
                ) : (
                  <Pressable onPress={() => setShowAdmin(true)} style={styles.adminLink} hitSlop={8}>
                    <Text style={styles.adminLinkText}>🔒 {t.feedback.admin}</Text>
                  </Pressable>
                )
              ) : null}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    body: { fontSize: 14, color: c.ink, lineHeight: 20 },
    muted: { fontSize: 13, color: c.inkSoft, lineHeight: 19 },
    input: {
      backgroundColor: c.surfaceSoft,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.line,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      color: c.ink,
    },
    message: { minHeight: 110 },
    counter: { fontSize: 11, color: c.inkSoft, textAlign: 'right', marginTop: -6 },
    primary: { backgroundColor: c.accent, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
    primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
    disabled: { opacity: 0.5 },
    error: { color: c.danger, fontSize: 13 },
    success: { color: c.mint, fontSize: 13, fontWeight: '600' },
    listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 },
    section: { fontSize: 16, fontWeight: '800', color: c.ink },
    link: { color: c.accentDark, fontWeight: '700', fontSize: 13 },
    empty: { fontSize: 14, color: c.inkSoft, textAlign: 'center', paddingVertical: 12 },
    ownCard: { borderColor: c.accent },
    itemHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
    author: { flex: 1, fontSize: 14, fontWeight: '800', color: c.ink },
    yours: { fontSize: 12, fontWeight: '600', color: c.accentDark },
    date: { fontSize: 12, color: c.inkSoft },
    itemFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    meta: { fontSize: 11, color: c.inkSoft },
    actions: { flexDirection: 'row', gap: 16 },
    reportText: { color: c.inkSoft, fontSize: 12, fontWeight: '600' },
    deleteText: { color: c.danger, fontSize: 12, fontWeight: '700' },
    adminBar: { backgroundColor: c.surfaceSoft, borderRadius: 14, padding: 12, gap: 6 },
    adminText: { fontSize: 13, color: c.ink, fontWeight: '600' },
    adminLink: { alignSelf: 'center', padding: 8, marginTop: 8 },
    adminLinkText: { color: c.inkSoft, fontSize: 12 },
  });
}
