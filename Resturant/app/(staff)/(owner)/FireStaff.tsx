import { useState, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import axios from "axios";
import ip from "@/Data/Addresses";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { FireWaiterParams } from "@/Types/FireWaiterParams";
import ShowMessageOnPlat from "@/components/ui/ShowMessageOnPlat";
import { AppText, Avatar, Badge, Card, EmptyState, IconButton, Screen, spacing, useAppTheme } from "@/components/ds";

/**
 * FireStaff Component
 *
 * Lists the restaurant's waiters, each with a button to remove them.
 * After a removal the list is updated right away and re-fetched from the API.
 *
 * @returns JSX.Element
 */
export default function FireStaff() {
    const [waiters, setWaiters] = useState<FireWaiterParams[]>([]);
    const { colors } = useAppTheme();

/**
 * Fetches the list of waiters from the server and updates the component's state.
 *
 * @remarks
 * Maps the waiters' data to handle both `id`/`_id` and `name`/`Name` field names.
 */
    const fetchWaiters = async () => {
        try {
            const token = await AsyncStorage.getItem('token');

            const res = await axios.get(`http://${ip.julian}:5256/api/owner/waiters`, {
                headers: {
                    "X-Auth-Token": token,
                },
            });

            if (res && res.status === 200) {
                setWaiters(res.data.map((waiter: any) => ({
                    id: waiter.id || waiter._id,
                    name: waiter.name || waiter.Name
                })));
            }
        } catch {
            // The empty state is shown instead
        }
    };

    /**
     * Removes a waiter from the restaurant's database.
     *
     * @param id The ID of the waiter to be removed.
     *
     * @remarks
     * Updates the list immediately and re-fetches it from the API to ensure consistency.
     */
    const RemoveWaiter = async (id: string) => {
        try {
            const token = await AsyncStorage.getItem('token');

            const res = await axios.delete(`http://${ip.julian}:5256/api/owner/delete/waiter?id=${id}`, {
                headers: {
                    "X-Auth-Token": token,
                },
            });
            if(res && res.status===400){
                ShowMessageOnPlat(`${res.data}`, "error");
                return;
            }
            if (res && res.status === 200) {
                ShowMessageOnPlat("Removed waiter successfully", "success");
                setWaiters(prevWaiters => prevWaiters.filter(waiter => waiter.id !== id));
                fetchWaiters();
            }
        } catch (error) {
            console.error("Error removing waiter:", error);
            ShowMessageOnPlat("Error removing waiter.", "error");
        }
    };

    useEffect(() => {
        fetchWaiters();
    }, []);

    return (
        <Screen title="Remove worker" subtitle="Removed workers can no longer sign in.">
            {waiters.length === 0 ? (
                <EmptyState icon="people-outline" title="No waiters found" message="Workers you add will show up here." />
            ) : (
                <Card padded={false}>
                    {waiters.map((waiter, index) => (
                        <View key={waiter.id} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                            <Avatar name={waiter.name} size={42} />
                            <View style={styles.flex}>
                                <AppText variant="bodyStrong">{waiter.name}</AppText>
                                <Badge label="Waiter" />
                            </View>
                            <IconButton icon="trash-outline" variant="danger" accessibilityLabel={`Remove ${waiter.name}`} onPress={() => RemoveWaiter(waiter.id)} />
                        </View>
                    ))}
                </Card>
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1, gap: 4 },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md },
});
