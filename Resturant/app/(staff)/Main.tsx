import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NavigationProp } from "@/Routes/NavigationTypes";
import { AppText, Card, IconTile, Screen, spacing, useAppTheme } from "@/components/ds";

type Role = {
    title: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
    target: "WaiterLogin" | "OwnerLogin";
};

const roles: Role[] = [
    { title: "Chef / Waiter", description: "Serve tables, see orders and customer requests live.", icon: "restaurant", target: "WaiterLogin" },
    { title: "Owner", description: "Manage staff, tables, the menu and quick messages.", icon: "briefcase", target: "OwnerLogin" },
];

/**
 * This component is the main screen of the staff app. It shows one card per kind of staff,
 * each of which navigates to that staff member's login screen.
 */
function Main() {
    const navigation = useNavigation<NavigationProp>();
    const { colors } = useAppTheme();
    return (
        <Screen title="Staff terminal" subtitle="Choose how you want to sign in.">
            {roles.map((role) => (
                <Card key={role.target} onPress={() => navigation.navigate(role.target)} accessibilityLabel={`${role.title} sign in`}>
                    <View style={styles.row}>
                        <IconTile icon={role.icon} tone="gradient" size={56} />
                        <View style={styles.text}>
                            <AppText variant="subheading">{role.title}</AppText>
                            <AppText variant="caption">{role.description}</AppText>
                        </View>
                        <Ionicons name="chevron-forward" size={22} color={colors.textSubtle} />
                    </View>
                </Card>
            ))}
        </Screen>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.xs },
    text: { flex: 1, gap: 2 },
});

export default Main;
