import { useState, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from "@/Routes/NavigationTypes";
import { Connection } from '@/Data/Hub';
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import { AppText, Button, Card, EmptyState, IconTile, Screen, spacing } from '@/components/ds';

/**
 * Shows a waiter the live requests ("needs") of the customer at a table.
 * New requests arrive through SignalR; tapping "Served" removes a request for everyone.
 */
function PeakNeeds() {
    const route = useRoute<RouteProp<RootStackParamList, 'PeakNeeds'>>();
    const { tableNumber } = route.params as { tableNumber: number };
    const [needs, setNeeds] = useState<string[]>([]);
    const connection = Connection.getHub();

    // --------------------------------------------------------
    // DELETE MESSAGE (Waiter action)
    // --------------------------------------------------------
    const deleteNeed = (msg: string) => {
        // Remove from UI immediately
        setNeeds(prev => prev.filter(n => n !== msg));

        // Remove from server; put it back if the server couldn't remove it
        connection?.invoke("DeleteUserNeed", tableNumber, msg)
            .catch(() => {
                setNeeds(prev => (prev.includes(msg) ? prev : [...prev, msg]));
                ShowMessageOnPlat("Couldn't mark it as served, try again", "error");
            });
    };

    // --------------------------------------------------------
    // LOAD + LISTEN TO SIGNALR EVENTS
    // --------------------------------------------------------
    useEffect(() => {
        if (!connection) return;

        const handleReceive = (messages: string[]) => {
            setNeeds(messages);
        };

        const handleDeleted = (tbl: number, msg: string) => {
            if (tbl === tableNumber) {
                setNeeds(prev => prev.filter(n => n !== msg));
            }
        };

        try {
            // Ask server for current needs
            connection.invoke("GetUserNeeds", tableNumber);

            // Listeners
            connection.on("ReceiveMessagesToWaiter", handleReceive);
            connection.on("UserNeedDeleted", handleDeleted);

        } catch (err) {
            console.error("Error:", err);
        }

        return () => {
            connection.off("ReceiveMessagesToWaiter", handleReceive);
            connection.off("UserNeedDeleted", handleDeleted);
        };
    }, [connection, tableNumber]);

    // --------------------------------------------------------
    // UI
    // --------------------------------------------------------
    return (
        <Screen title="Customer needs" subtitle={`Table ${tableNumber} · Tap "Served" when done`}>
            {needs.length === 0 ? (
                <EmptyState icon="happy-outline" title="All good here" message="The customer doesn't need anything right now." />
            ) : (
                needs.slice().reverse().map((msg, idx) => (
                    <Card key={idx}>
                        <View style={styles.row}>
                            <IconTile icon="hand-left-outline" size={44} tone="warning" />
                            <AppText variant="subheading" style={styles.flex}>{msg}</AppText>
                            <Button title="Served" icon="checkmark" variant="success" size="sm" onPress={() => deleteNeed(msg)} />
                        </View>
                    </Card>
                ))
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});

export default PeakNeeds;
