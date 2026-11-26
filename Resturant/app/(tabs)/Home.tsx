import React, { useState, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TableCard from '@/components/TableCard';
import axios from 'axios';
import ip from '@/Data/Addresses';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as signalR from '@microsoft/signalr';
import { TableProps } from '@/components/TableCard';
import { useNavigation } from '@react-navigation/native';
import { NavigationProp } from '@/Routes/NavigationTypes';
import { Order } from "@/Types/Order";
import { Connection } from '@/Data/Hub';
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import GradientBackground from '@/components/ui/GradientBackground';
import { AppText, Avatar, Badge, Button, Card, EmptyState, IconTile, Screen, Section, spacing, useAppTheme } from '@/components/ds';
const GRID_GAP = spacing.sm;

/**
 * The main page of the application, displaying a grid of table cards.
 * 
 * The component fetches the list of tables from the server upon mounting, and
 * sets up SignalR event listeners for handling various server notifications
 * (user connection, table occupation, table leaving, and order ready).
 * 
 * The component also handles the user assigning themselves to a table and
 * leaving a table.
 * 
 * @returns {JSX.Element} The main page of the application.
 */
export default function MainPage() {
  const [tables, setTables] = useState<TableProps[]>([]);
  const [signalRConnection, setSignalRConnection] = useState<signalR.HubConnection | null>(null);
  const [userId, setUserId] = useState<string>("");
  const [userName, setUserName] = useState<string>("");
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useAppTheme();
  // Two columns on phones, three on tablets, filling the width between the screen paddings
  const { width: screenWidth } = useWindowDimensions();
  const numColumns = screenWidth > 600 ? 3 : 2;
  const cardWidth = (screenWidth - spacing.lg * 2 - GRID_GAP * (numColumns - 1)) / numColumns;

  useEffect(() => {
  /**
   * Fetches the list of tables from the server and updates the state with the result.
   * The function also handles errors by displaying an alert to the user.
   */
    const fetchTables = async () => {
      const token = await AsyncStorage.getItem("token");
      try {
        const res = await axios.get(`http://${ip.julian}:5256/api/user/tables`, {
          headers: { "x-auth-token": token },
        });
        if (res && res.status === 200) {
          setTables(res.data.tables);
        }
      } catch (e) {
        alert(e);
      }
    };

    /**
     * Fetches the user data from AsyncStorage and updates the component's state
     * with the user's id and name. If the user is found, the connect function is
     * called to establish a SignalR connection using the user's id and name.
     * If no user is found, an alert is displayed to the user.
     * 
     * @async
     * @returns {Promise<void>} A Promise that resolves when the user data is successfully
     * fetched and the state is updated, or rejects with an error if the request fails.
     * 
     * @remarks
     * This function is called when the component mounts, and it is responsible for
     * setting up the SignalR connection using the user's id and name. If the user
     * is not found, an alert is displayed to the user.
     */
    const fetchUser = async () => {
      const user = await AsyncStorage.getItem("user");
      if (user) {
        const u = JSON.parse(user);
        setUserId(u.id);
        setUserName(u.name);
        connect(u.id, u.name ?? "");
      } else {
        alert("No user found");
      }
    };

    fetchUser();
    fetchTables();
  }, []);

useEffect(() => {
  if (!signalRConnection) return;

/**
 * Registers SignalR event listeners for handling various server notifications.
 * 
 * The listeners handle the following events:
 * 
 * - "ConnectNotification": Updates the table state and stores the session ID 
 *   in AsyncStorage upon successful connection.
 * 
 * - "ReceiveTableMessage": Updates the table state and displays a message when 
 *   a user occupies a table.
 * 
 * - "ReceiveTableLeaveMessage": Updates the table state when a user leaves a 
 *   table.
 * 
 * - "ReceiveOrderReadyMessage": Clears order information from AsyncStorage when 
 *   an order is ready, and writes a tombstone to prevent stale restores.
 */
  const registerListeners = () => {
    signalRConnection.off("ConnectNotification");
    signalRConnection.on("ConnectNotification", async (sid: string, isOkay: boolean, tables: TableProps[]) => {
      if (isOkay) {
        ShowMessageOnPlat("Connected to the server");
        await AsyncStorage.setItem("sid", sid);
        setTables(tables);
      }
    });

    signalRConnection.off("ReceiveTableMessage");
    signalRConnection.on(
      "ReceiveTableMessage",
      (message: string, isOkay: boolean, userId: string, tableNumber: number, tables: TableProps[]) => {
        if (isOkay) {
          setTables(tables);
          ShowMessageOnPlat(`Table ${tableNumber} is now occupied by user ${userId}`);
        }
      }
    );

    signalRConnection.off("ReceiveTableLeaveMessage");
    signalRConnection.on("ReceiveTableLeaveMessage", (tables: TableProps[]) => {
      setTables(tables);
    });

    // 🔧 Re-engineered: make Home nuke storage exactly like Menu does + add a tombstone
    signalRConnection.off("ReceiveOrderReadyMessage");
    signalRConnection.on("ReceiveOrderReadyMessage", async (order: Order, tableNumber: number) => {
      try {
        // Only clear if the saved order matches this table
        const raw = await AsyncStorage.getItem("order");
        if (raw) {
          const local: Order = JSON.parse(raw);
          if (local.tableNumber === order.tableNumber) {
            await AsyncStorage.removeItem("order");

            // Verify removal; if some race re-wrote it, force an empty/ready object
            const check = await AsyncStorage.getItem("order");
            if (check) {
              const tombstone: Order = {
                tableNumber: order.tableNumber,
                orders: [],
                total: 0,
                isReady: true,
              };
              await AsyncStorage.setItem("order", JSON.stringify(tombstone));
            }
          }
        }

        // Write a tombstone (defensive): if Menu mounts later, it can choose to ignore stale restores
        await AsyncStorage.setItem(
          "order:tombstone",
          JSON.stringify({ tableNumber: order.tableNumber, ts: Date.now() })
        );
      } catch {
        // swallow
      } finally {
        ShowMessageOnPlat(`Order is ready at table ${tableNumber}`);
      }
    });
  };

  registerListeners();

  return () => {
    signalRConnection.off("ConnectNotification");
    signalRConnection.off("ReceiveTableMessage");
    signalRConnection.off("ReceiveTableLeaveMessage");
    signalRConnection.off("ReceiveOrderReadyMessage");
  };
}, [signalRConnection]);


/**
 * Establishes a SignalR connection with the server using the user's id and name.
 * When the connection is established, it shows a message to the user and sets
 * the component's state with the connection object.
 * If the connection fails, it shows an alert to the user.
 * @async
 * @param {string} id The user's id to use for the SignalR connection.
 * @param {string} name The user's name to use for the SignalR connection.
 * @returns {Promise<void>} A Promise that resolves when the connection is established,
 * or rejects with an error if the connection fails.
 */
  const connect = async (id: string, name: string) => {
    if (!id) return;
    try {
      const connection = await Connection.connectHub(id, "user", name);
      if(!connection) {
        alert("Failed to establish SignalR connection");
        return;
      }
      if(connection.state === "Connected"){
        ShowMessageOnPlat("Connected to the server");
      }
      setSignalRConnection(connection);
      Connection.setHub(connection);
    } catch (error) {
      console.error("SignalR connection error:", error);
    }
  };

/**
 * Assigns a user to a specified table if they are not already seated at another table.
 * 
 * @async
 * @param {string} userId - The ID of the user to be assigned to the table.
 * @param {number} tableNumber - The number of the table to which the user should be assigned.
 * 
 * @remarks
 * If the user is already seated at a different table, a message is shown and the function returns early.
 * Otherwise, it invokes the SignalR method to assign the user to the table and navigates to the Menu screen.
 * Displays an error message if an exception occurs during the process.
 */
  const handleAssignUserToTable = async (userId: string, tableNumber: number) => {
    try {
      const existingTable = tables.find(t => t.userId === userId && t.tableNumber !== tableNumber);
      if (existingTable) {
        ShowMessageOnPlat(`Already seated at table ${existingTable.tableNumber}. Cannot occupy another table.`);
        return;
      }

      signalRConnection?.invoke("AssignUserToTable", userId, tableNumber);
      navigation.navigate("Menu", { tableNumber });
    } catch (err) {
      ShowMessageOnPlat("Failed to assign user to table");
    }
  };

/**
 * Handles the event when a user wants to leave a table.
 * 
 * @async
 * @param {number} tableNumber - The number of the table the user wants to leave.
 * 
 * @remarks
 * If a SignalR connection is established, it invokes the 'LeaveTable' method on the server with the specified table number.
 * Listens for the 'ReceiveTableLeaveMessage' event to update the table state and display a message to the user.
 * Catches and handles errors occurring during the process, displaying an error message if the operation fails.
 */
  const handleLeaveTable = async (tableNumber: number) => {
    try {
      if(signalRConnection){
        signalRConnection.invoke("LeaveTable", tableNumber);
        signalRConnection.on("ReceiveTableLeaveMessage", (tables: TableProps[]) => {
          setTables(tables);
          ShowMessageOnPlat(`Left table ${tableNumber}`);
        });
      }
    } catch (err) {
      ShowMessageOnPlat("Failed to leave table");
    }
  };

  const myTable = tables.find((t) => t.isOccupied && t.userId === userId);
  const freeCount = tables.filter((t) => !t.isOccupied).length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = userName.split(" ")[0];

  return (
    <Screen edges={["top"]} right={<Avatar name={userName} />}>
      <View style={styles.header}>
        <AppText variant="caption">{greeting}{firstName ? "," : ""}</AppText>
        <AppText variant="title">{firstName || "Welcome"}</AppText>
      </View>

      {/* Menu banner */}
      <Card padded={false} style={[styles.bannerCard, { backgroundColor: colors.gradient[1] }]} onPress={() => navigation.navigate("Menu", { tableNumber: -1 })} accessibilityLabel="Browse the menu">
        <View style={styles.banner}>
          <GradientBackground colors={colors.gradient} />
          <View style={styles.bannerText}>
            <AppText variant="overline" style={styles.onGradientSoft}>Hungry?</AppText>
            <AppText variant="heading" style={styles.onGradient}>{"Browse today's menu"}</AppText>
            <AppText variant="caption" style={styles.onGradientSoft}>See every dish before you sit down</AppText>
          </View>
          <View style={styles.bannerIcon}>
            <Ionicons name="fast-food" size={34} color="#FFFFFF" />
          </View>
        </View>
      </Card>

      {/* The customer's own table */}
      {myTable && (
        <Card highlighted>
          <View style={styles.myTable}>
            <IconTile icon="checkmark-circle" tone="success" size={44} />
            <View style={styles.flex}>
              <AppText variant="subheading">{`You're at table ${myTable.tableNumber}`}</AppText>
              <AppText variant="caption">Order food or call your waiter</AppText>
            </View>
          </View>
          <View style={styles.myTableActions}>
            <Button title="Order" icon="restaurant-outline" size="sm" onPress={() => navigation.navigate("Menu", { tableNumber: myTable.tableNumber })} />
            <Button title="Call waiter" icon="notifications-outline" variant="secondary" size="sm" onPress={() => navigation.navigate("UserNeeds", { tableNumber: myTable.tableNumber })} />
          </View>
        </Card>
      )}

      <Section
        title="Tables"
        right={signalRConnection != null && tables.length > 0 ? <Badge label={`${freeCount} free`} tone="success" dot /> : undefined}
      >
        {signalRConnection == null ? (
          <Card>
            <View style={styles.connecting}>
              <ActivityIndicator color={colors.primary} />
              <AppText color="textMuted">Connecting to the restaurant...</AppText>
            </View>
          </Card>
        ) : tables.length === 0 ? (
          <EmptyState icon="grid-outline" title="No tables yet" message="The restaurant hasn't added any tables." />
        ) : (
          <View style={styles.grid}>
            {tables.map((table, index) => (
              <TableCard
                key={index}
                width={cardWidth}
                tableNumber={table.tableNumber}
                isOccupied={table.isOccupied}
                isWindowSide={table.isWindowSide}
                userId={table.userId ?? ""}
                waiterId={table.waiterId ?? ""}
                capacity={table.capacity}
                hub={signalRConnection}
                onAssignUserToTable={async () => await handleAssignUserToTable(userId, table.tableNumber)}
                onLeaveTable={async (tableNumber) => await handleLeaveTable(tableNumber)}
              />
            ))}
          </View>
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { marginBottom: spacing.xs },
  // No border, and a gradient-colored background, so no card edge shows around the gradient
  bannerCard: { borderWidth: 0 },
  banner: { flexDirection: "row", alignItems: "center", padding: spacing.lg, minHeight: 120 },
  bannerText: { flex: 1, gap: 4 },
  bannerIcon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.2)" },
  onGradient: { color: "#FFFFFF" },
  onGradientSoft: { color: "rgba(255,255,255,0.85)" },
  myTable: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  myTableActions: { flexDirection: "row", gap: spacing.xs, marginTop: spacing.md },
  connecting: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GRID_GAP },
});
