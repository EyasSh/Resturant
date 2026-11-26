import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ip from "@/Data/Addresses";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationProp, RootStackParamList } from "@/Routes/NavigationTypes";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { Order, ProtoOrder } from "@/Types/Order";
import { Connection } from "@/Data/Hub";
import ShowMessageOnPlat from "@/components/ui/ShowMessageOnPlat";
import MealImage from "@/components/MealImage";
import { items } from "@/app/(staff)/(owner)/AddMealForm";
import * as signalR from "@microsoft/signalr";
import { AppText, Badge, Button, Card, Chip, EmptyState, IconButton, Screen, Section, Stepper, radius, spacing, useAppTheme } from "@/components/ds";

/* ===========================
   Module-level (global) stuff
   =========================== */

// Per-table storage keys (avoid collisions)
const orderKey = (tn: number) => `order:${tn}`;
const tombKey = (tn: number) => `order:tombstone:${tn}`;

// Track tombstones we already handled this session (avoid double nuking on remounts)
const handledTombstones = new Set<number>();

export type Meal = {
  mealId: string;
  mealName: string;
  price: number;
  category: string;
  /** A picture from the food picture API, found by the server */
  imageUrl?: string | null;
};

type ScreenProps = RouteProp<RootStackParamList, "Menu">;

/**
 * Initializes the component by hydrating the data and fetching the menu items.
 * Also sets up the SignalR hub connection. If either fails, logs the error to the console.
 * Finally, sets loading to false.
 * @returns {void}
 */
export default function Menu() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ScreenProps>();
  // Use -1 as “browse only”. If caller passes nothing, treat as browse.
  const { tableNumber = -1 } = route.params ?? { tableNumber: -1 };

  const [menuItems, setMenuItems] = useState<Meal[]>([]);
  const [list, setList] = useState<ProtoOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hubConnection, setHubConnection] = useState<signalR.HubConnection | null>(null);

  // UI hint used when a previous order was completed while away
  const [savedOrderReady, setSavedOrderReady] = useState<boolean>(false);

  // Filter UI
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const categories = ["All", ...items.map((i) => i.value)];

  // Prevent the persist effect from firing while we hydrate
  const hydratingRef = useRef(true);

  // The chosen payment method (cash / card); shown in the order summary
  const [payment, setPayment] = useState<"cash" | "card">("cash");
  const { colors } = useAppTheme();

  // ===== SignalR helper: wait until Connected (enum, not string) =====
  async function waitForHubConnection(timeout = 5000): Promise<signalR.HubConnection | null> {
    const start = Date.now();
    return new Promise((resolve) => {
      const t = setInterval(() => {
        const conn = Connection.getHub();
        if (conn && conn.state === signalR.HubConnectionState.Connected) {
          clearInterval(t);
          resolve(conn);
        } else if (Date.now() - start > timeout) {
          clearInterval(t);
          resolve(null);
        }
      }, 100);
    });
  }

  // ======================
  // Init (hydrate + fetch)
  // ======================
  useEffect(() => {
    let mounted = true;

  /**
   * Initializes the component by hydrating the data and fetching the menu items.
   * Also sets up the SignalR hub connection. If either fails, logs the error to the console.
   * Finally, sets loading to false.
   */
    async function init() {
      try {
        setLoading(true);
        hydratingRef.current = true;
        setError(null);

        // ---- Tombstone handling (global per session) ----
        if (tableNumber >= 0 && !handledTombstones.has(tableNumber)) {
          try {
            const tomb = await AsyncStorage.getItem(tombKey(tableNumber));
            if (tomb) {
              // If there’s any tomb for this table, nuke local draft and flip the “ready” flag
              await AsyncStorage.removeItem(orderKey(tableNumber));
              await AsyncStorage.removeItem(tombKey(tableNumber));
              handledTombstones.add(tableNumber);
              if (mounted) {
                setList([]);
                setSavedOrderReady(true);
              }
            }
          } catch {
            // ignore
          }
        }

        // ---- Restore draft if not already “ready” and we’re on a real table ----
        if (tableNumber >= 0 && !handledTombstones.has(tableNumber)) {
          try {
            const raw = await AsyncStorage.getItem(orderKey(tableNumber));
            if (raw) {
              const saved: Order = JSON.parse(raw);
              if (saved.tableNumber === tableNumber && saved.isReady === false) {
                if (mounted) {
                  setList(saved.orders ?? []);
                  setSavedOrderReady(false);
                }
              } else if (mounted) {
                setList([]);
              }
            } else if (mounted) {
              setList([]);
            }
          } catch {
            if (mounted) setList([]);
          }
        } else {
          // Browsing or tomb handled: start clean unless we already set it above
          if (mounted && tableNumber < 0) {
            setList([]);
            setSavedOrderReady(false);
          }
        }

        // ---- Fetch menu items ----
        const token = await AsyncStorage.getItem("token");
        if (!token) throw new Error("User is not authenticated.");
        const resp = await axios.get<{ meals: Meal[] }>(
          `http://${ip.julian}:5256/api/user/meals`,
          { headers: { "X-Auth-Token": token } }
        );
        if (resp.status !== 200) throw new Error("Failed to fetch meals.");
        if (mounted) setMenuItems(Array.isArray(resp.data.meals) ? resp.data.meals : []);

        // ---- Hub connection ----
        const conn = await waitForHubConnection();
        if (mounted) {
          if (conn) {
            setHubConnection(conn);
            ShowMessageOnPlat("Connected set at Menu");
          } else {
            setHubConnection(null);
            ShowMessageOnPlat("SignalR connection not ready");
          }
        }
      } catch (e: any) {
        if (mounted) setError(e?.message ?? "Unknown error");
      } finally {
        if (mounted) {
          hydratingRef.current = false; // allow persistence now
          setLoading(false);
        }
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, [tableNumber]);

  // =======================
  // Persist draft on change
  // =======================
  useEffect(() => {
    if (hydratingRef.current) return;         // skip during hydration
    if (tableNumber < 0) return;              // browsing only -> don’t persist

/**
 * Persist the current draft order to storage.
 * If the list is empty, remove the persisted item instead.
 * @ignore storage errors
 */
    const persist = async () => {
      try {
        if (list.length === 0) {
          await AsyncStorage.removeItem(orderKey(tableNumber));
          return;
        }
        const total = Number(
          list.reduce((sum, i) => sum + i.meal.price * i.quantity, 0).toFixed(2)
        );
        const draft: Order = { tableNumber, orders: list, total, isReady: false };
        await AsyncStorage.setItem(orderKey(tableNumber), JSON.stringify(draft));
      } catch {
        // ignore storage errors
      }
    };
    persist();
  }, [list, tableNumber]);

  // ====================
  // Server ACK (success)
  // ====================
  useEffect(() => {
    if (!hubConnection) return;

    const onSuccess = (isOkay: boolean, order: Order) => {
      if (isOkay) {
        ShowMessageOnPlat(`Order sent successfully for table ${order.tableNumber}`);
      } else {
        ShowMessageOnPlat("Failed to send order");
      }
    };

    hubConnection.off("ReceiveOrderSuccessMessage");
    hubConnection.on("ReceiveOrderSuccessMessage", onSuccess);

    return () => hubConnection.off("ReceiveOrderSuccessMessage", onSuccess);
  }, [hubConnection]);

  // ===========================
  // Order becomes READY handler
  // ===========================
  useEffect(() => {
    if (!hubConnection) return;

    const onOrderReady = async (order: Order, tblNum: number) => {
      if (!order) return;
      if (order.tableNumber !== tableNumber) return;

      try {
        await AsyncStorage.removeItem(orderKey(tableNumber));
        // Write a tombstone for this table so if we navigate away and back, we won’t re-hydrate
        await AsyncStorage.setItem(tombKey(tableNumber), JSON.stringify({ tableNumber }));
        handledTombstones.add(tableNumber);
      } catch {}

      setList([]);
      setSavedOrderReady(true);
      ShowMessageOnPlat(`Order is ready for table ${tblNum}`);
    };

    hubConnection.off("ReceiveOrderReadyMessage");
    hubConnection.on("ReceiveOrderReadyMessage", onOrderReady);

    return () => hubConnection.off("ReceiveOrderReadyMessage", onOrderReady);
  }, [hubConnection, tableNumber]);

  // =================
  // UI actions / calc
  // =================
  function addItemToList(item: Meal) {
    setList((prev) => {
      const idx = prev.findIndex((i) => i.meal.mealId === item.mealId);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx].quantity += 1;
        return updated;
      }
      return [...prev, { meal: item, quantity: 1 }];
    });
  }

/**
 * Removes an item from the list of meals to be ordered.
 *
 * @param {Meal} item - The meal to remove from the list.
 *
 * If the item is found in the list and has a quantity greater than 1, the quantity is
 * decremented by 1. If the item is found in the list and has a quantity of 1, the
 * item is removed from the list. If the item is not found in the list, the list
 * remains unchanged.
 */
  function removeItemFromList(item: Meal) {
    setList((prev) => {
      const idx = prev.findIndex((i) => i.meal.mealId === item.mealId);
      if (idx >= 0) {
        const updated = [...prev];
        if (updated[idx].quantity > 1) {
          updated[idx].quantity -= 1;
          return updated;
        }
        return prev.filter((i) => i.meal.mealId !== item.mealId);
      }
      return prev;
    });
  }

/**
 * Calculates the total cost of the current order.
 * It iterates over the list of order items and sums up the cost of each item.
 * The total cost is then formatted to two decimal places and returned as a string.
 * @returns {string} The total cost of the order as a string, formatted to two decimal places.
 */
  function calculateTotal() {
    return list.reduce((sum, i) => sum + i.meal.price * i.quantity, 0).toFixed(2);
  }

/**
 * Handle sending an order to the server.
 * If the table number is invalid or no items are in the order, an alert is shown.
 * If the hub connection is not connected, an alert is shown.
 * Otherwise, the order is sent to the server and stored in AsyncStorage until it is marked as ready.
 * If the request fails, an error alert is shown.
 */
const handleSendOrder = async () => {
  if (tableNumber < 0 || list.length === 0) {
    alert(
      `Please select a table and add items to your order.\nTable: ${tableNumber}\nItems: ${list.length}`
    );
    return;
  }

  if (!hubConnection || hubConnection.state !== signalR.HubConnectionState.Connected) {
    alert(`Hub is ${hubConnection?.state} or disconnected at table ${tableNumber}`);
    return;
  }

  const order: Order = {
    tableNumber,
    orders: list,
    total: Number(calculateTotal()),
    isReady: false,
  };

  try {
    // ✅ send to server
    await hubConnection.invoke("OrderMeal", order);

    // ✅ delete local draft immediately
    await AsyncStorage.removeItem(orderKey(tableNumber));

    // optional UI reset
    setList([]);
    setSavedOrderReady(false);

    // navigate away or give feedback
    ShowMessageOnPlat(`Order sent for table ${tableNumber}`);
    navigation.pop();
  } catch (err) {
    console.error("Failed to send order:", err);
    alert("Error sending order to the server.");
  }
};


  const filteredItems =
    selectedCategory === "All"
      ? menuItems
      : menuItems.filter((m) => m.category === selectedCategory);
  const itemCount = list.reduce((sum, i) => sum + i.quantity, 0);
  const isOrdering = tableNumber >= 0;

  // =========
  // Rendering
  // =========
  if (loading) {
    return (
      <Screen title="Menu" scroll={false}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <AppText color="textMuted">Loading the menu...</AppText>
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen title="Menu">
        <EmptyState icon="cloud-offline-outline" title="Couldn't load the menu" message={error} />
      </Screen>
    );
  }

  return (
    <Screen
      title="Menu"
      subtitle={isOrdering ? `Ordering for table ${tableNumber}` : "Browse what we're cooking today"}
      scroll={false}
      contentStyle={styles.noSidePadding}
      footer={
        isOrdering && list.length > 0 ? (
          <View style={styles.checkout}>
            <View style={styles.flex}>
              <AppText variant="caption">{itemCount} {itemCount === 1 ? "item" : "items"}</AppText>
              <AppText variant="heading">{calculateTotal()} ₪</AppText>
            </View>
            <Button title="Place order" iconRight="arrow-forward" size="lg" onPress={handleSendOrder} />
          </View>
        ) : undefined
      }
    >
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.mealId}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {savedOrderReady && (
              <Card style={{ backgroundColor: colors.successSoft, borderColor: colors.successSoft }}>
                <View style={styles.row}>
                  <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                  <AppText variant="bodyStrong" style={styles.flex}>Your last order is ready. Enjoy!</AppText>
                </View>
              </Card>
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {categories.map((cat) => (
                <Chip key={cat} label={cat} selected={selectedCategory === cat} onPress={() => setSelectedCategory(cat)} />
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="fast-food-outline" title="Nothing here yet" message="No dishes in this category right now." />
        }
        renderItem={({ item }) => {
          const selected = list.find((i) => i.meal.mealId === item.mealId);
          const qty = selected ? selected.quantity : 0;

          return (
            <Card padded={false} highlighted={qty > 0}>
              <View style={styles.meal}>
                <MealImage mealName={item.mealName} imageUrl={item.imageUrl} style={styles.mealImage} />
                <View style={styles.mealInfo}>
                  <AppText variant="overline">{item.category}</AppText>
                  <AppText variant="subheading" numberOfLines={2}>{item.mealName}</AppText>
                  <View style={styles.priceRow}>
                    <AppText variant="heading" color="primary">{item.price.toFixed(2)} ₪</AppText>
                    {isOrdering && (
                      qty > 0 ? (
                        <Stepper
                          value={qty}
                          label={item.mealName}
                          onIncrement={() => addItemToList(item)}
                          onDecrement={() => removeItemFromList(item)}
                        />
                      ) : (
                        <IconButton icon="add" variant="primary" size={36} accessibilityLabel={`Add ${item.mealName}`} onPress={() => addItemToList(item)} />
                      )
                    )}
                  </View>
                </View>
              </View>
            </Card>
          );
        }}
        ListFooterComponent={
          isOrdering && list.length > 0 ? (
            <Section title="Your order">
              <Card>
                {list.map((i) => (
                  <View key={i.meal.mealId} style={styles.summaryRow}>
                    <Badge label={`${i.quantity}×`} tone="primary" />
                    <AppText style={styles.flex} numberOfLines={1}>{i.meal.mealName}</AppText>
                    <AppText variant="bodyStrong">{(i.meal.price * i.quantity).toFixed(2)} ₪</AppText>
                  </View>
                ))}
                <View style={[styles.summaryRow, styles.totalRow, { borderTopColor: colors.border }]}>
                  <AppText variant="subheading" style={styles.flex}>Total</AppText>
                  <AppText variant="heading">{calculateTotal()} ₪</AppText>
                </View>
              </Card>
              <AppText variant="label" color="textMuted">Payment method</AppText>
              <View style={styles.row}>
                <Chip label="Cash" icon="cash-outline" selected={payment === "cash"} onPress={() => setPayment("cash")} />
                <Chip label="Card" icon="card-outline" selected={payment === "card"} onPress={() => setPayment("card")} />
              </View>
            </Section>
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm },
  noSidePadding: { paddingHorizontal: 0 },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.sm },
  listHeader: { gap: spacing.md, marginBottom: spacing.xs },
  chips: { gap: spacing.xs },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  meal: { flexDirection: "row", padding: spacing.sm, gap: spacing.md },
  mealImage: { width: 104, height: 104, borderRadius: radius.md },
  mealInfo: { flex: 1, gap: 2, justifyContent: "space-between" },
  priceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.xs },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xs },
  totalRow: { borderTopWidth: 1, marginTop: spacing.xs, paddingTop: spacing.sm },
  checkout: { flexDirection: "row", alignItems: "center", gap: spacing.md },
});
