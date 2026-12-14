import Constants from 'expo-constants';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { CollectionRow } from '@/components/collection-row';
import { DisclaimerBox } from '@/components/disclaimer-box';
import { PremiumLock } from '@/components/premium-lock';
import { ProgressBar } from '@/components/progress-bar';
import { ScreenHeader } from '@/components/screen-header';
import { Segmented } from '@/components/segmented';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useAuth } from '@/hooks/use-auth';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useCollectionStats } from '@/hooks/use-collection-stats';
import { useLanguage } from '@/hooks/use-language';
import { useNotifications } from '@/hooks/use-notifications';
import { usePremium } from '@/hooks/use-premium';
import { type ThemeMode, useThemePreference } from '@/hooks/use-theme-preference';
import { LANGUAGES } from '@/i18n/strings';

export default function ProfileTab() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, setLanguage, t } = useLanguage();
  const { mode, setMode } = useThemePreference();
  const { session, configured } = useAuth();
  const { premium } = usePremium();
  const notifications = useNotifications();
  const { stats, done, total } = useCollectionStats();
  const bottomSpace = useBottomSpace();
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#FF8FA3', '#8C7BFF']} icon="🪐" title={t.profile.title} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        {premium ? (
          <Card title={t.profile.overall}>
            <View style={styles.overallRow}>
              <Text style={styles.big}>{pct}%</Text>
              <Text style={styles.muted}>{t.collections.progress(done, total)}</Text>
            </View>
            <ProgressBar value={done} total={total} />
          </Card>
        ) : (
          <PremiumLock title={t.profile.overall} text={t.premium.lockedProgress} />
        )}

        <Text style={styles.section}>{t.profile.perCollection}</Text>
        {stats.map((s) => (
          <CollectionRow key={s.collection.id} stat={s} />
        ))}

        <Card title={`☁️ ${t.profile.account}`}>
          <Text style={styles.body}>{session?.user.email ? t.profile.signedInAs(session.user.email) : t.profile.notSignedIn}</Text>
          {configured || session ? (
            <Link href="/account" style={styles.link}>
              {session ? t.profile.manageAccount : t.profile.signInCta}
            </Link>
          ) : (
            <Text style={styles.muted}>{t.account.notConfiguredTitle}</Text>
          )}
        </Card>

        <Card title={`✨ ${t.profile.premium}`}>
          {premium ? (
            <Text style={styles.body}>{t.profile.premiumActive}</Text>
          ) : (
            <Link href="/premium" style={styles.link}>
              {t.profile.premiumCta}
            </Link>
          )}
        </Card>

        <Card title={`💬 ${t.feedback.title}`}>
          <Text style={styles.body}>{t.feedback.subtitle}</Text>
          <Link href="/feedback" style={styles.link}>
            {t.feedback.link}
          </Link>
        </Card>

        <Card title={`⚙️ ${t.profile.settings}`}>
          <Text style={styles.label}>{t.profile.language}</Text>
          <Segmented options={LANGUAGES.map((l) => ({ key: l.code, label: l.native }))} value={language} onChange={setLanguage} />
          <Text style={styles.label}>{t.profile.theme}</Text>
          <Segmented<ThemeMode>
            options={[
              { key: 'system', label: t.profile.themeSystem },
              { key: 'light', label: t.profile.themeLight },
              { key: 'dark', label: t.profile.themeDark },
            ]}
            value={mode}
            onChange={setMode}
          />
        </Card>

        {notifications.supported && (
          <Card title={`🔔 ${t.notifications.title}`}>
            <Text style={styles.muted}>{t.notifications.intro}</Text>
            {(['codes', 'events', 'updates', 'cloudReminder'] as const).map((key) => {
              const locked = key === 'cloudReminder' && !premium;
              return (
                <View key={key} style={styles.switchRow}>
                  <Text style={[styles.body, styles.switchLabel, locked && styles.lockedText]}>
                    {t.notifications[key]}
                    {locked ? `  ✨ ${t.profile.premium}` : ''}
                  </Text>
                  <Switch
                    value={!locked && notifications.settings[key]}
                    disabled={locked}
                    onValueChange={async (value) => {
                      const ok = await notifications.setSetting(key, value);
                      if (!ok) Alert.alert(t.notifications.title, t.notifications.denied);
                    }}
                  />
                </View>
              );
            })}
            <Text style={styles.note}>{t.notifications.note}</Text>
          </Card>
        )}

        <Card title={`ℹ️ ${t.profile.about}`}>
          <DisclaimerBox text={t.disclaimer} />
          <Link href="/privacy" style={styles.link}>
            {t.profile.privacy}
          </Link>
          <Text style={styles.muted}>{t.profile.version(Constants.expoConfig?.version ?? '1.0.0')}</Text>
        </Card>
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    overallRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    big: { fontSize: 32, fontWeight: '800', color: c.ink },
    section: { fontSize: 13, fontWeight: '800', color: c.inkSoft, textTransform: 'uppercase', marginTop: 4 },
    body: { fontSize: 14, color: c.ink, lineHeight: 20 },
    muted: { fontSize: 13, color: c.inkSoft },
    label: { fontSize: 12, fontWeight: '700', color: c.inkSoft },
    link: { color: c.accentDark, fontWeight: '700', fontSize: 14 },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    switchLabel: { flex: 1 },
    lockedText: { color: c.inkSoft },
    note: { fontSize: 12, color: c.inkSoft, lineHeight: 17 },
  });
}
