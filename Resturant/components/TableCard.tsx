import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NavigationProp } from "@/Routes/NavigationTypes";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as signalR from '@microsoft/signalr';
import TableIcon from "./ui/TableIcon";
import ShowMessageOnPlat from "./ui/ShowMessageOnPlat";
import { AppText, Badge, Card, IconButton, spacing, useAppTheme } from "@/components/ds";


 export type TableProps = {
  tableNumber: number;
  isWindowSide: boolean;
  isOccupied: boolean;
  waiterId: string;
  userId: string;
  capacity : number;
  width: number |null | undefined;
  hub: signalR.HubConnection |null 
  onAssignUserToTable: ()=>Promise<void>
  onLeaveTable: (tableNumber:number)=>Promise<void>
  userName?: string;
}

/**
 * A component that represents a table card with information and actions for a specific table.
 *
 * This component displays details about a table, such as its number, occupancy status, 
 * window side status, and capacity. It allows users to interact with the table card 
 * through touch events. 
 * 
 * - If the table is occupied, it checks if the current user is assigned to it. If not, 
 *   a message is shown; if yes, the user is navigated to the menu.
 * - If the table is not occupied, the current user can be assigned to it using the 
 *   provided callback function.
 * - Users can also leave the table through the "Leave" button, triggering an appropriate 
 *   callback.
 * 
 * Props:
 * - `tableNumber` (number): The number of the table.
 * - `isWindowSide` (boolean): Indicates if the table is by the window.
 * - `isOccupied` (boolean): Indicates if the table is currently occupied.
 * - `waiterId` (string): The ID of the waiter assigned to the table.
 * - `userId` (string): The ID of the user assigned to the table.
 * - `capacity` (number): The seating capacity of the table.
 * - `width` (number | null | undefined): The width of the table card.
 * - `hub` (signalR.HubConnection | null): SignalR hub connection for real-time updates.
 * - `onAssignUserToTable` (function): Callback to assign the current user to the table.
 * - `onLeaveTable` (function): Callback for the user to leave the table.
 */
export default function TableCard(props: TableProps) {
  const {
    isOccupied,
    isWindowSide,
    userId,
    waiterId,
    capacity,
    tableNumber,
    width,
    hub,
    onAssignUserToTable,
    onLeaveTable
  } = props;

  const navigation = useNavigation<NavigationProp>();
  const { colors } = useAppTheme();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [connection, setConnection] = useState<signalR.HubConnection | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    /**
     * Initializes the component by fetching the user data from AsyncStorage
     * and setting the userId state. Also sets the SignalR hub connection.
     * If either fails, logs the error to the console.
     * Finally, sets loading to false.
     */
    const init = async () => {
      try {
        const stringfiedUser = await AsyncStorage.getItem('user');
        const u = JSON.parse(stringfiedUser!);
        setCurrentUserId(u.id);
        setConnection(hub);
        
      } catch (e) {
        console.error("Failed to initialize user or hub:", e);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [hub]);

  /**
   * Handles the press event on the table card.
   *
   * This function checks if the current user is assigned to the table or not.
   * - If the table is occupied by another user, a message is shown indicating that
   *   the table is already occupied.
   * - If the table is occupied by the current user, a message is shown to notify
   *   that the user is already assigned to the table, and then navigates to the menu.
   * - If the table is not occupied, it calls the callback function to assign the
   *   current user to the table.
   */
  const handlePress = async () => {
    if (!currentUserId) return;

    const stringfiedUser = await AsyncStorage.getItem('user');
    const u = JSON.parse(stringfiedUser!);

    if (isOccupied && userId !== u.id) {
      ShowMessageOnPlat("Table is already occupied", "error");
      return;
    }

    if (isOccupied && userId === u.id) {
      ShowMessageOnPlat("You are already at this table");
      navigation.navigate('Menu', { tableNumber});
      return;
    }

    if (!isOccupied && onAssignUserToTable) {
      onAssignUserToTable();
    }
  };

/**
 * Handles the event when the current user wants to leave the table.
 * 
 * @async
 * @remarks
 * This function first checks if there is a current user ID. If not, it returns early.
 * It retrieves the user data from AsyncStorage to verify the user's identity.
 * If the current user is the one assigned to the table and the `onLeaveTable` callback is provided,
 * it invokes the callback to handle the leave action.
 */
  const handleLeave = async () => {
    if (!currentUserId) return;

    const stringfiedUser = await AsyncStorage.getItem('user');
    const u = JSON.parse(stringfiedUser!);

    if (userId === u.id && onLeaveTable) {
      await onLeaveTable(tableNumber);
    }
  };

  if (loading) return null; // Or show a skeleton, shimmer, or placeholder

  const isMine = isOccupied && userId === currentUserId;
  const status = isMine
    ? { label: "Yours", tone: "primary" as const }
    : isOccupied
      ? { label: "Taken", tone: "danger" as const }
      : { label: "Free", tone: "success" as const };

  return (
    <Card
      padded={false}
      highlighted={isMine}
      onPress={async () => await handlePress()}
      style={{ width: width ?? undefined }}
      accessibilityLabel={`Table ${tableNumber}, ${status.label}, ${capacity} seats`}
    >
      {/* Illustration on a soft tint of the table's status */}
      <View style={[styles.art, { backgroundColor: isOccupied && !isMine ? colors.surfaceAlt : colors.primarySoft }]}>
        <TableIcon size={64} colors={isOccupied && !isMine ? [colors.textSubtle, colors.textMuted] : colors.gradient} />
        <View style={styles.badge}>
          <Badge label={status.label} tone={status.tone} dot />
        </View>
      </View>

      <View style={styles.body}>
        <AppText variant="subheading">Table {tableNumber}</AppText>
        <View style={styles.meta}>
          <Ionicons name="people-outline" size={14} color={colors.textMuted} />
          <AppText variant="caption">{capacity}</AppText>
          <View style={[styles.dot, { backgroundColor: colors.textSubtle }]} />
          <Ionicons name={isWindowSide ? "sunny-outline" : "home-outline"} size={14} color={colors.textMuted} />
          <AppText variant="caption">{isWindowSide ? "Window" : "Inside"}</AppText>
        </View>

        {isMine && (
          <View style={styles.actions}>
            <IconButton
              icon="notifications-outline"
              variant="soft"
              size={38}
              accessibilityLabel="Call the waiter"
              onPress={() => navigation.navigate("UserNeeds", { tableNumber })}
            />
            <IconButton icon="exit-outline" variant="danger" size={38} accessibilityLabel="Leave the table" onPress={handleLeave} />
          </View>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  art: { height: 104, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 10, left: 10 },
  body: { padding: spacing.sm, paddingTop: spacing.sm, gap: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 3, height: 3, borderRadius: 2, marginHorizontal: 3 },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs },
});
