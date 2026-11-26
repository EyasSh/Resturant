import { useState, useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import axios from "axios";
import ip from "@/Data/Addresses";
import AsyncStorage from "@react-native-async-storage/async-storage";
import TableIcon from "@/components/ui/TableIcon";
import { AppText, Badge, Card, EmptyState, IconButton, Screen, spacing, useAppTheme } from "@/components/ds";

export type Table = {
    id: string;
    capacity: number;
    tableNumber: number;
    isWindowSide: boolean;
    isOccupied: boolean;
    waiterId: string;
    userId: string;
};

/**
 * A page for the owner to remove tables from the database.
 * The page will fetch the current list of tables and display them
 * as cards with the table number, capacity, window side and occupied status.
 * The owner can delete a table with the trash button on its card.
 * The page will also display a message if no tables are available.
 */
export default function RemoveTable() {
    const [tables, setTables] = useState<Table[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const { colors } = useAppTheme();

    useEffect(() => {
        /**
         * Fetches the list of tables from the server and updates the AsyncStorage.
         * If the response is successful (200), the tables are stored in AsyncStorage
         * If there is an error, an alert is displayed to the user
         * Finally, the loading state is set to false
         */
        const fetchTables = async () => {
            try {
                const token = await AsyncStorage.getItem("token");
                const res = await axios.get(`http://${ip.julian}:5256/api/owner/tables`, {
                    headers: { "x-auth-token": token },
                });
                if (res && res.status === 200) {
                    setTables(res.data);
                    await AsyncStorage.setItem("tables", JSON.stringify(res.data));
                }
            } catch (e) {
                alert(e);
            } finally {
                setLoading(false);
            }
        };
        fetchTables();
    }, []);

    /**
     * Deletes a table from the database and updates the AsyncStorage.
     * @param number the table number to delete
     * @returns a promise that resolves when the deletion is complete
     */
    const handleDelete = async (number: number) => {
        try {
            // Retrieve stored tables
            const storedTables = await AsyncStorage.getItem("tables");
            let tablesArray = storedTables ? JSON.parse(storedTables) : [];

            // Remove the table with the given number
            const updatedTables = tablesArray.filter((table: { tableNumber: number }) => table.tableNumber !== number);

            // Update AsyncStorage with the filtered list
            await AsyncStorage.setItem("tables", JSON.stringify(updatedTables));

            const token = await AsyncStorage.getItem("token");
            const res = await axios.delete(
                `http://${ip.julian}:5256/api/owner/delete/tables?number=${number}`,
                { headers: { "x-auth-token": token } }
            );

            if (res && res.status === 200) {
                console.log("API Response:", res.data);

                // Ensure tables exist in response before setting state
                if (Array.isArray(res.data.tables)) {
                    setTables(res.data.tables);
                    await AsyncStorage.setItem("tables", JSON.stringify(res.data.tables));
                } else {
                    setTables(updatedTables); // Fallback to filtered list if API response is missing tables
                }
            }
        } catch (e) {
            alert(e);
        }
    };

    return (
        <Screen title="Remove table" subtitle="Removing a table renumbers the ones after it.">
            {loading ? (
                <ActivityIndicator color={colors.primary} style={styles.loader} />
            ) : Array.isArray(tables) && tables.length > 0 ? (
                tables.map((table) => (
                    <Card key={table.id}>
                        <View style={styles.row}>
                            <View style={[styles.art, { backgroundColor: colors.primarySoft }]}>
                                <TableIcon size={40} colors={colors.gradient} />
                            </View>
                            <View style={styles.flex}>
                                <AppText variant="subheading">Table {table.tableNumber}</AppText>
                                <View style={styles.badges}>
                                    <Badge label={`${table.capacity} seats`} icon="people-outline" />
                                    <Badge label={table.isWindowSide ? "Window" : "Inside"} icon={table.isWindowSide ? "sunny-outline" : "home-outline"} />
                                    <Badge label={table.isOccupied ? "Occupied" : "Free"} tone={table.isOccupied ? "danger" : "success"} dot />
                                </View>
                            </View>
                            <IconButton icon="trash-outline" variant="danger" accessibilityLabel={`Remove table ${table.tableNumber}`} onPress={() => handleDelete(table.tableNumber)} />
                        </View>
                    </Card>
                ))
            ) : (
                <EmptyState icon="grid-outline" title="No tables" message="Tables you add will show up here." />
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1, gap: spacing.xs },
    loader: { marginTop: spacing.xxl },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
    art: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
    badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
