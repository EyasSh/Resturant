import { StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import LogoutButton from '@/components/LogoutButton';
import { Connection } from '@/Data/Hub';
import { AppText, Avatar, Card, IconTile, Screen, spacing, useAppTheme } from '@/components/ds';

/**
 * Profile displays the logged-in customer's account details and the logout button.
 *
 * The user's name and email are read from AsyncStorage; "Guest" is shown when they are missing.
 */
export default function Profile() {
  const [name, setName] = useState<string | null>(null);
  const [Email, setEmail] = useState<string | null>(null);
  const { colors } = useAppTheme();

  useEffect(() => {
  /**
   * Fetches the user's name and email from AsyncStorage and sets them in the component's state.
   */
    const fetchUser = async () => {
      try {
        const user = await AsyncStorage.getItem('user');
        if (user) {
          const parsedUser = JSON.parse(user);
          setName(parsedUser?.name ?? 'Guest');
          setEmail(parsedUser?.email ?? 'No Email')
        } else {
          alert('User not found in AsyncStorage.');
        }
      } catch (error) {
        console.error('Failed to load user from AsyncStorage:', error);
      }
    };

    fetchUser();
  }, []);

  const rows: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }[] = [
    { icon: 'person-outline', label: 'Name', value: name ?? 'Guest' },
    { icon: 'mail-outline', label: 'Email', value: Email ?? 'Guest' },
  ];

  return (
    <Screen edges={['top']}>
      <View style={styles.hero}>
        <Avatar name={name} size={96} />
        <AppText variant="title" center>{name ?? 'Guest'}</AppText>
        <AppText color="textMuted" center>{Email ?? ''}</AppText>
      </View>

      <Card padded={false}>
        {rows.map((row, i) => (
          <View key={row.label} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
            <IconTile icon={row.icon} size={40} />
            <View style={styles.rowText}>
              <AppText variant="caption">{row.label}</AppText>
              <AppText variant="bodyStrong" numberOfLines={1}>{row.value}</AppText>
            </View>
          </View>
        ))}
      </Card>

      <View style={styles.logout}>
        <LogoutButton full action={async () => { await Connection.getHub()?.stop(); }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.lg, marginTop: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  rowText: { flex: 1, gap: 2 },
  logout: { marginTop: spacing.lg },
});
