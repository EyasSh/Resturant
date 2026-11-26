import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { spacing, shadow, useAppTheme } from './theme';

export type ScreenProps = {
  title?: string;
  subtitle?: string;
  /** Shows a back button; on by default when there is a screen to go back to. */
  back?: boolean;
  /** Elements shown at the right side of the top bar (icon buttons, avatar...). */
  right?: React.ReactNode;
  /** Wraps the content in a ScrollView (default). Turn off for screens that render their own list. */
  scroll?: boolean;
  /** A bar that stays at the bottom of the screen (e.g. the main action). */
  footer?: React.ReactNode;
  /** Safe area edges to pad; screens inside the tab bar leave out 'bottom'. */
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

/**
 * The frame of every screen: safe areas, background, a top bar with back button,
 * a large title, scrolling, keyboard avoiding and an optional sticky footer.
 */
export function Screen({ title, subtitle, back, right, scroll = true, footer, edges = ['top', 'bottom'], contentStyle, children }: ScreenProps) {
  const { colors } = useAppTheme();
  const navigation = useNavigation();
  const showBack = back ?? navigation.canGoBack();
  const hasTopBar = showBack || !!right;

  const header = (title || subtitle) && (
    <View style={styles.header}>
      {title && <AppText variant="title">{title}</AppText>}
      {subtitle && <AppText variant="body" color="textMuted">{subtitle}</AppText>}
    </View>
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={footer ? edges.filter((e) => e !== 'bottom') : edges}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {hasTopBar && (
          <View style={styles.topBar}>
            {showBack ? (
              <IconButton icon="chevron-back" accessibilityLabel="Go back" onPress={() => navigation.goBack()} />
            ) : (
              <View />
            )}
            <View style={styles.right}>{right}</View>
          </View>
        )}
        {scroll ? (
          <ScrollView
            contentContainerStyle={[styles.content, !hasTopBar && styles.contentNoBar, contentStyle]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {header}
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.root, styles.flatContent, !hasTopBar && styles.contentNoBar, contentStyle]}>
            {header}
            {children}
          </View>
        )}
        {footer && (
          <SafeAreaView edges={edges.includes('bottom') ? ['bottom'] : []} style={[styles.footer, { backgroundColor: colors.surface, borderColor: colors.border }, shadow(colors.text, 2)]}>
            {footer}
          </SafeAreaView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  right: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  header: { gap: spacing.xxs, marginBottom: spacing.xl },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, paddingTop: spacing.xs, gap: spacing.md },
  flatContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  contentNoBar: { paddingTop: spacing.xl },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
});
