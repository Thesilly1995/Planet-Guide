import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { PremiumLock } from '@/components/premium-lock';
import { useAuth } from '@/hooks/use-auth';
import { useLanguage } from '@/hooks/use-language';
import { usePremium } from '@/hooks/use-premium';
import { useProgress } from '@/hooks/use-progress';
import { confirmAsync } from '@/lib/confirm';

export default function AccountScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const { session, loading, configured, signIn, signUp, signOut, deleteAccount } = useAuth();
  const { syncStatus, lastSyncedAt, syncNow } = useProgress();
  const { premium } = usePremium();

  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    if (mode === 'signIn') {
      const error = await signIn(email, password);
      if (error) setMessage({ text: error, error: true });
    } else {
      const { error, needsConfirmation } = await signUp(email, password);
      if (error) setMessage({ text: error, error: true });
      else if (needsConfirmation) {
        setMessage({ text: t.account.checkEmail, error: false });
        setMode('signIn');
      }
    }
    setBusy(false);
  };

  const remove = async () => {
    const ok = await confirmAsync(t.account.deleteConfirmTitle, t.account.deleteConfirmText, t.account.deleteConfirm, t.common.cancel);
    if (!ok) return;
    setBusy(true);
    const error = await deleteAccount();
    setBusy(false);
    if (error) setMessage({ text: t.account.deleteError, error: true });
  };

  const syncText = (() => {
    switch (syncStatus) {
      case 'syncing':
        return t.account.syncing;
      case 'synced':
        return lastSyncedAt
          ? t.account.synced(lastSyncedAt.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' }))
          : t.account.syncIdle;
      case 'error':
        return t.account.syncError;
      default:
        return t.account.syncIdle;
    }
  })();

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader gradient={['#8EC9FF', '#8C7BFF']} icon="☁️" title={t.account.title} subtitle={t.account.subtitle} showBack />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!configured ? (
          <Card title={t.account.notConfiguredTitle}>
            <Text style={styles.body}>{t.account.notConfiguredText}</Text>
          </Card>
        ) : loading ? (
          <ActivityIndicator color={colors.accent} />
        ) : session ? (
          <>
            <Card>
              <Text style={styles.muted}>{t.account.signedInAs}</Text>
              <Text style={styles.email}>{session.user.email}</Text>
              {premium ? (
                <>
                  <Text style={[styles.body, syncStatus === 'error' && styles.error]}>{syncText}</Text>
                  <Pressable style={styles.primary} onPress={syncNow} disabled={syncStatus === 'syncing'}>
                    <Text style={styles.primaryText}>{syncStatus === 'syncing' ? t.account.syncing : t.account.syncNow}</Text>
                  </Pressable>
                </>
              ) : (
                <Text style={styles.body}>{t.account.paused}</Text>
              )}
              <Pressable style={styles.secondary} onPress={signOut}>
                <Text style={styles.secondaryText}>{t.account.signOut}</Text>
              </Pressable>
            </Card>
            {premium ? (
              <Text style={styles.muted}>{t.account.explainer}</Text>
            ) : (
              <PremiumLock title={`☁️ ${t.account.title}`} text={t.premium.lockedCloud} />
            )}
            {message ? <Text style={message.error ? styles.error : styles.success}>{message.text}</Text> : null}
            <Pressable onPress={remove} disabled={busy} style={styles.deleteLink}>
              <Text style={styles.deleteText}>{t.account.deleteAccount}</Text>
            </Pressable>
          </>
        ) : !premium ? (
          <PremiumLock title={`☁️ ${t.account.title}`} text={t.premium.lockedCloud} />
        ) : (
          <>
            <Text style={styles.body}>{t.account.explainer}</Text>
            <Card>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder={t.account.email}
                placeholderTextColor={colors.inkSoft}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                style={styles.input}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t.account.password}
                placeholderTextColor={colors.inkSoft}
                secureTextEntry
                autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
                style={styles.input}
                onSubmitEditing={submit}
              />
              {message ? <Text style={message.error ? styles.error : styles.success}>{message.text}</Text> : null}
              <Pressable
                style={[styles.primary, (busy || !email || password.length < 6) && styles.disabled]}
                onPress={submit}
                disabled={busy || !email || password.length < 6}>
                <Text style={styles.primaryText}>{busy ? t.account.working : mode === 'signIn' ? t.account.signIn : t.account.signUp}</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode(mode === 'signIn' ? 'signUp' : 'signIn');
                  setMessage(null);
                }}>
                <Text style={styles.toggle}>{mode === 'signIn' ? t.account.toggleToSignUp : t.account.toggleToSignIn}</Text>
              </Pressable>
            </Card>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    body: { fontSize: 14, color: c.ink, lineHeight: 20 },
    muted: { fontSize: 13, color: c.inkSoft, lineHeight: 19 },
    email: { fontSize: 16, fontWeight: '800', color: c.ink },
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
    primary: { backgroundColor: c.accent, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
    primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
    disabled: { opacity: 0.5 },
    secondary: { borderRadius: 14, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: c.line },
    secondaryText: { color: c.ink, fontWeight: '700' },
    toggle: { color: c.accentDark, fontWeight: '700', textAlign: 'center', paddingVertical: 4 },
    error: { color: c.danger, fontSize: 13 },
    success: { color: c.mint, fontSize: 13, fontWeight: '600' },
    deleteLink: { alignSelf: 'center', padding: 8 },
    deleteText: { color: c.danger, fontSize: 13, textDecorationLine: 'underline' },
  });
}
