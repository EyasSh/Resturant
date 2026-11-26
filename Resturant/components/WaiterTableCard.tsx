import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WaiterTableProps } from '@/Types/WaiterTableProps';
import { AppText, Badge, Button, Card, spacing, useAppTheme } from '@/components/ds';

/**
 * A table card for waiters.
 *
 * This component displays a table number, occupation status, and a main button that
 * allows a waiter to wait a table if it is free or leave a table if they are
 * currently waiting it. If the waiter is waiting the table, they will also see
 * additional actions to peak at the customer's needs or order, or to mark the order
 * as ready.
 *
 * @param {WaiterTableProps} props - The properties for this component:
 *   - `tableNumber`: The number of the table.
 *   - `waiterid`: The id of the waiter currently waiting the table, if any.
 *   - `isOccupied`: Whether the table is occupied by a customer.
 *   - `userName`: The username of the waiter currently waiting the table.
 *   - `occupyAction`: An action to wait the table.
 *   - `leaveAction`: An action to leave the table.
 *   - `peakOrderAction`: An action to peak at the customer's order.
 *   - `peakNeedAction`: An action to peak at the customer's needs.
 *   - `markOrderReadyAction`: An action to mark the order as ready.
 */
export default function WaiterTableCard(props: WaiterTableProps) {
  const { tableNumber, waiterid, isOccupied, userName } = props;

  // Only thing we need locally: *current waiter id* for comparison
  const [currWaiterId, setCurrWaiterId] = useState<string | null>(null);
  const { colors } = useAppTheme();

  useEffect(() => {
/**
 * Retrieves the current waiter's ID from AsyncStorage and updates the component's state.
 *
 * @async
 * @returns {Promise<void>} A promise that resolves when the waiter ID is successfully fetched and updated in the state.
 *
 * @remarks
 * This function accesses AsyncStorage to obtain the stored waiter object, parses it to extract the waiter's ID, and sets the state with the retrieved ID. If no waiter object is found, the state is updated with null.
 */

    const getId = async () => {
      const stored = await AsyncStorage.getItem('waiter');
      const id = stored ? JSON.parse(stored).id : null;
      setCurrWaiterId(id);
    };
    getId();
  }, []);

  // Derive everything from props + currWaiterId (no extra local mirrors)
  const isFree = !waiterid;                         // no one waiting this table
  const isSelf = !!currWaiterId && waiterid === currWaiterId;

  /**
   * Handles the main button action for the WaiterTableCard component.
   *
   * If the table is free, waits the table by calling the occupyAction
   * prop. If the table is being waited by the current waiter, leaves the
   * table by calling the leaveAction prop. If someone else is waiting, does
   * nothing.
   */
  const mainButtonAction = () => {
    if (isFree) {
      // Wait table
      props.occupyAction?.();
    } else if (isSelf) {
      // Leave table
      props.leaveAction?.();
    } else {
      // Someone else is waiting
      // no-op or toast – keep as is to match your UX
    }
  };

  const status = isSelf
    ? { label: 'Serving', tone: 'primary' as const }
    : isFree
      ? { label: 'No waiter', tone: 'warning' as const }
      : { label: 'Taken', tone: 'neutral' as const };

  return (
    <Card highlighted={isSelf}>
      <View style={styles.head}>
        <View style={[styles.number, { backgroundColor: isSelf ? colors.primary : colors.surfaceAlt }]}>
          <AppText variant="heading" style={{ color: isSelf ? colors.onPrimary : colors.text }}>{tableNumber}</AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="subheading">Table {tableNumber}</AppText>
          <View style={styles.meta}>
            <Ionicons name={isOccupied ? 'person' : 'person-outline'} size={14} color={colors.textMuted} />
            <AppText variant="caption">{isOccupied ? userName || 'Guest' : 'No customer'}</AppText>
          </View>
        </View>
        <Badge label={status.label} tone={status.tone} dot />
      </View>

      {isFree && <Button title="Wait this table" icon="hand-right-outline" fullWidth style={styles.main} onPress={mainButtonAction} />}

      {/* Only show the table actions if *you* are the waiter for this table */}
      {isSelf && (
        <>
          <View style={styles.actions}>
            <Button title="Needs" icon="notifications-outline" variant="secondary" size="sm" style={styles.flex} onPress={() => props.peakNeedAction?.()} />
            <Button title="Order" icon="receipt-outline" variant="secondary" size="sm" style={styles.flex} onPress={() => props.peakOrderAction?.()} />
          </View>
          <View style={styles.actions}>
            <Button title="Order ready" icon="checkmark-done" variant="success" size="sm" style={styles.flex} onPress={() => props.markOrderReadyAction?.()} />
            <Button title="Stop serving" icon="exit-outline" variant="outline" size="sm" style={styles.flex} onPress={mainButtonAction} />
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  number: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  main: { marginTop: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
});
