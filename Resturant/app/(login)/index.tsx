import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import ip from '@/Data/Addresses';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationProp } from '@/Routes/NavigationTypes';
import GradientBackground from '@/components/ui/GradientBackground';
import { AppText, Button, IconTile, TextField, radius, shadow, spacing, useAppTheme } from '@/components/ds';

/**
 * The customer login screen (the app's first screen).
 * Customers sign in with email and password to reach the tabs layout,
 * can create an account, or switch to the staff terminal.
 *
 * @returns A JSX element representing the login screen.
 */
export default function Login() {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useAppTheme();

  /**
   * Handles the login process for customers.
   * Performs validation and sends a request to the server to
   * authenticate the user.
   * If the user is authenticated, sets the token and user data in
   * AsyncStorage and navigates to the tabs layout.
   * If the user is not authenticated, displays an error message.
   */
  const handleLogin = async() => {
    if (email && password) {
      setLoading(true);
      try{
        const res = await axios.post(`http://${ip.julian}:5256/api/user/login`,{
            email: email,
            password: password
        })
        if(res&& res.status===200){
            await AsyncStorage.setItem('token', res.headers['x-auth-token']);
            await AsyncStorage.setItem('user', JSON.stringify(res.data.user));
        }
        // Navigate to the tabs layout
        navigation.reset({
          index: 0,
          routes: [{ name: 'Tabs' }],
        });
      }
      catch(e:any){
        alert(e.message);
      }
      finally {
        setLoading(false);
      }
    } else {
      alert('Please enter email and password!');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Brand hero */}
      <View style={styles.hero}>
        <GradientBackground colors={colors.gradient} />
        <SafeAreaView edges={['top']} style={styles.heroContent}>
          <View style={styles.markRing}>
            <IconTile icon="restaurant" tone="soft" size={64} />
          </View>
          <AppText variant="display" style={styles.onHero}>Restaurant Manager</AppText>
          <AppText variant="body" style={[styles.onHero, styles.heroSub]}>
            Find a table, order from your phone and call the waiter in one tap.
          </AppText>
        </SafeAreaView>
      </View>

      <KeyboardAvoidingView style={styles.overlap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }, shadow(colors.text, 2)]}>
            <View style={styles.sheetHead}>
              <AppText variant="title">Welcome back</AppText>
              <AppText color="textMuted">Sign in to continue</AppText>
            </View>
            <TextField
              label="Email"
              icon="mail-outline"
              keyboardType="email-address"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
            />
            <TextField
              label="Password"
              icon="lock-closed-outline"
              secure
              autoComplete="password"
              placeholder="Your password"
              value={password}
              onChangeText={setPassword}
              returnKeyType="go"
              onSubmitEditing={handleLogin}
            />
            <Button title="Sign in" iconRight="arrow-forward" size="lg" fullWidth loading={loading} onPress={handleLogin} />
            <View style={styles.signupRow}>
              <AppText color="textMuted">New here?</AppText>
              <Button title="Create an account" variant="ghost" size="sm" onPress={() => navigation.navigate('Signup')} />
            </View>
          </View>

          <View style={styles.divider}>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
            <AppText variant="overline">Restaurant staff</AppText>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
          </View>
          <Button
            title="Open staff terminal"
            icon="briefcase-outline"
            variant="outline"
            size="lg"
            fullWidth
            onPress={() => navigation.navigate('Terminals')}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { height: 330, overflow: 'hidden', borderBottomLeftRadius: 36, borderBottomRightRadius: 36 },
  heroContent: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xl, gap: spacing.sm },
  markRing: { alignSelf: 'flex-start', padding: 6, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.25)', marginBottom: spacing.xs },
  onHero: { color: '#FFFFFF' },
  heroSub: { opacity: 0.9, maxWidth: 320 },
  overlap: { flex: 1, marginTop: -64 },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  sheet: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.xl, gap: spacing.md },
  sheetHead: { gap: 2, marginBottom: spacing.xs },
  signupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  line: { flex: 1, height: 1 },
});
