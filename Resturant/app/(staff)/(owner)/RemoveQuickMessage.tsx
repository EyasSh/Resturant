import React, { useEffect, useState, useCallback } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import ip from '@/Data/Addresses';
import { QuickMessage } from '@/Types/QuickMessage';
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import { AppText, Button, Card, EmptyState, ScalePressable, Screen, spacing, useAppTheme } from '@/components/ds';

const API_BASE = `http://${ip.julian}:5256/api/owner`;

/**
 * Component for removing quick messages.
 *
 * The component displays a list of quick messages. Users can select multiple
 * quick messages by tapping on them. The selected quick messages can be
 * removed with the "Remove selected" button.
 */
function RemoveQuickMessage() {
  const [quickMessages, setQuickMessages] = useState<QuickMessage[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [removing, setRemoving] = useState<boolean>(false);
  const { colors } = useAppTheme();

/**
 * Fetches the quick messages from the server.
 */
  const fetchQuickMessages = useCallback(async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await axios.get<QuickMessage[]>(`${API_BASE}/messages`, {
        headers: { 'x-auth-token': token || '' },
      });
      setQuickMessages(response.data);
    } catch (error) {
      console.error('Fetch error:', error);
      ShowMessageOnPlat('Failed to load quick messages.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuickMessages();
  }, [fetchQuickMessages]);

  /**
   * Toggles the selection of a quick message.
   * @param {string} id The ID of the quick message to toggle.
   */
  const toggleSelection = useCallback((id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  }, []);

  /**
   * Removes the selected quick messages from the server.
   */
  const handleRemove = useCallback(async () => {
    if (!selectedIds.length) return;
    setRemoving(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await axios.delete(`${API_BASE}/delete/messages`, {
        headers: { 'x-auth-token': token || '' },
        data: { quickMessageIds: selectedIds },
      });
      if (response.status === 200) {
        setQuickMessages(prev => prev.filter(msg => !selectedIds.includes(msg.id)));
        setSelectedIds([]);
        ShowMessageOnPlat('Selected messages removed.', 'success');
      } else {
        ShowMessageOnPlat('Error removing messages.', 'error');
      }
    } catch (error) {
      console.error('Remove error:', error);
      ShowMessageOnPlat('Failed to remove messages.', 'error');
    } finally {
      setRemoving(false);
    }
  }, [selectedIds]);

  return (
    <Screen
      title="Remove messages"
      subtitle="Select the quick messages you no longer need."
      footer={
        <Button
          title={selectedIds.length ? `Remove selected (${selectedIds.length})` : 'Remove selected'}
          icon="trash-outline"
          variant="danger"
          size="lg"
          fullWidth
          loading={removing}
          disabled={!selectedIds.length}
          onPress={handleRemove}
        />
      }
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : quickMessages.length ? (
        <Card padded={false}>
          {quickMessages.map((item, index) => {
            const isSelected = selectedIds.includes(item.id);
            return (
              <ScalePressable
                key={item.id}
                onPress={() => toggleSelection(item.id)}
                scaleTo={0.99}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
                style={[
                  styles.row,
                  index > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                  isSelected && { backgroundColor: colors.dangerSoft },
                ]}
              >
                <Ionicons
                  name={isSelected ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={isSelected ? colors.danger : colors.textSubtle}
                />
                <AppText variant="bodyStrong" style={styles.flex}>{item.message}</AppText>
              </ScalePressable>
            );
          })}
        </Card>
      ) : (
        <EmptyState icon="chatbubbles-outline" title="No quick messages" message="There's nothing to remove." />
      )}
    </Screen>
  );
}

export default RemoveQuickMessage;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loader: { marginTop: spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
});
