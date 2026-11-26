import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "@/Routes/NavigationTypes";
import { Order } from "@/Types/Order";
import MealImage from "@/components/MealImage";
import { AppText, Badge, Card, EmptyState, Screen, radius, spacing, useAppTheme } from "@/components/ds";

/**
 * A screen that displays the details of an order, like a receipt.
 *
 * Shows each meal in the order with its picture, quantity and price,
 * the order's status (ready or in progress) and the total at the bottom.
 *
 * @returns A JSX element representing the OrderPeak screen.
 */
export default function OrderPeak() {
    const route = useRoute<RouteProp<RootStackParamList, 'OrderPeak'>>();
    const params = route.params;
    const order = params && 'order' in params ? params.order : null;
    const [orderDetails] = useState<Order | null>(order);
    const { colors } = useAppTheme();
    const items = orderDetails?.orders ?? [];

    return (
        <Screen
            title={orderDetails ? `Table ${orderDetails.tableNumber}` : "Order"}
            subtitle={`${items.reduce((sum, i) => sum + i.quantity, 0)} items`}
            right={orderDetails ? <Badge label={orderDetails.isReady ? "Ready" : "In progress"} tone={orderDetails.isReady ? "success" : "warning"} dot /> : undefined}
        >
            {items.length === 0 ? (
                <EmptyState icon="receipt-outline" title="No order yet" message="This table hasn't ordered anything." />
            ) : (
                <Card padded={false}>
                    {items.map((item, index) => (
                        <View key={index} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                            <MealImage mealName={item.meal.mealName} imageUrl={item.meal.imageUrl} style={styles.image} />
                            <View style={styles.flex}>
                                <AppText variant="bodyStrong" numberOfLines={1}>{item.meal.mealName}</AppText>
                                <AppText variant="caption">{item.meal.category} · {item.meal.price.toFixed(2)} ₪</AppText>
                            </View>
                            <Badge label={`${item.quantity}×`} tone="primary" />
                        </View>
                    ))}
                    {orderDetails && (
                        <View style={[styles.total, { backgroundColor: colors.surfaceAlt }]}>
                            <AppText variant="subheading" style={styles.flex}>Total</AppText>
                            <AppText variant="heading" color="primary">{orderDetails.total.toFixed(2)} ₪</AppText>
                        </View>
                    )}
                </Card>
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1, gap: 2 },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm },
    image: { width: 52, height: 52, borderRadius: radius.sm },
    total: { flexDirection: "row", alignItems: "center", padding: spacing.md },
});
