import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ToastConfig, ToastConfigParams } from "react-native-toast-message";
import { AppText, radius, shadow, spacing, useAppTheme } from "@/components/ds";

type Kind = "info" | "success" | "error";

/**
 * A toast in the app's style: a floating rounded card with a colored icon.
 */
function AppToast({ text1, kind }: ToastConfigParams<unknown> & { kind: Kind }) {
  const { colors } = useAppTheme();
  const look: Record<Kind, { icon: keyof typeof Ionicons.glyphMap; fg: string; bg: string }> = {
    info: { icon: "notifications", fg: colors.primary, bg: colors.primarySoft },
    success: { icon: "checkmark-circle", fg: colors.success, bg: colors.successSoft },
    error: { icon: "alert-circle", fg: colors.danger, bg: colors.dangerSoft },
  };
  const { icon, fg, bg } = look[kind];
  return (
    <View style={[styles.toast, { backgroundColor: colors.surface, borderColor: colors.border }, shadow(colors.text, 2)]}>
      <View style={[styles.icon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={18} color={fg} />
      </View>
      <AppText variant="bodyStrong" style={styles.text}>{text1}</AppText>
    </View>
  );
}

/** Passed to <Toast config={toastConfig} /> in app/_layout.tsx. */
export const toastConfig: ToastConfig = {
  info: (props) => <AppToast {...props} kind="info" />,
  success: (props) => <AppToast {...props} kind="success" />,
  error: (props) => <AppToast {...props} kind="error" />,
};

const styles = StyleSheet.create({
  toast: {
    width: "92%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    paddingRight: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
});
