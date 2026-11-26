import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from './AppText';
import { fonts, radius, spacing, useAppTheme } from './theme';

export type TextFieldProps = {
  label?: string;
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  keyboardType?: KeyboardTypeOptions;
  secure?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
  multiline?: boolean;
  /** Makes the field a button (e.g. opens a date picker) instead of a text input. */
  onPress?: () => void;
  hint?: string;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
};

/**
 * A labelled text input with an optional leading icon.
 * Password fields get a show/hide toggle; the border turns brand-colored while focused.
 */
export function TextField({
  label, value, onChangeText, placeholder, icon, keyboardType, secure, autoCapitalize = 'none',
  autoComplete, multiline, onPress, hint, returnKeyType, onSubmitEditing,
}: TextFieldProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const box = (
    <View
      style={[
        styles.box,
        multiline && styles.multiline,
        { backgroundColor: colors.surface, borderColor: focused ? colors.primary : colors.border },
      ]}
    >
      {icon && <Ionicons name={icon} size={20} color={focused ? colors.primary : colors.textSubtle} />}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        keyboardType={keyboardType}
        secureTextEntry={secure && hidden}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        autoCorrect={false}
        multiline={multiline}
        editable={!onPress}
        pointerEvents={onPress ? 'none' : 'auto'}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, { color: colors.text }, multiline && { textAlignVertical: 'top' }]}
      />
      {secure && (
        <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
          <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textSubtle} />
        </Pressable>
      )}
      {onPress && <Ionicons name="chevron-down" size={18} color={colors.textSubtle} />}
    </View>
  );

  return (
    <View style={styles.wrapper}>
      {label && <AppText variant="label" color="textMuted">{label}</AppText>}
      {onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label ?? placeholder}>{box}</Pressable> : box}
      {hint && <AppText variant="caption" color="textSubtle">{hint}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs, alignSelf: 'stretch' },
  box: {
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  multiline: { minHeight: 110, alignItems: 'flex-start', paddingVertical: spacing.sm },
  // minWidth 0 lets the input shrink, so trailing icons (eye, chevron) stay inside the box
  input: { flex: 1, minWidth: 0, fontFamily: fonts.medium, fontSize: 15, paddingVertical: 14 },
});
