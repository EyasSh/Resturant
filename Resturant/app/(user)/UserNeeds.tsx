import { StyleSheet, View } from "react-native";
import { useState, useEffect } from "react";
import { NeedMessageProps, SelectedNeedMessages } from "@/Types/NeedMessageProps";
import { useRoute } from "@react-navigation/native";
import { Connection } from "@/Data/Hub";
import ShowMessageOnPlat from "@/components/ui/ShowMessageOnPlat";
import { AppText, Button, Card, Chip, EmptyState, IconButton, IconTile, Screen, Section, spacing, useAppTheme } from "@/components/ds";

/**
 * Component for managing user needs messages at a table.
 *
 * @param {number} tableNumber - The table number associated with the user needs.
 * 
 * This component allows users to add and remove predefined need messages for a table.
 * The messages are displayed in a scrollable view, and users can select messages to 
 * notify the waiter. The selected messages are stored in the component's state, and 
 * duplicates are prevented. Users can also remove messages from the selected list.
 */
export default function UserNeeds() {
    const [selectedNeedMessages, setSelectedNeedMessages] = useState<SelectedNeedMessages | null>(null);
    const [messages, setMessages] = useState<NeedMessageProps[] | null>([]);
    const route = useRoute();
    const {tableNumber} = route.params as {tableNumber: number};
    const hub = Connection.getHub();
    const { colors } = useAppTheme();
    useEffect(() => {
        if(hub && hub.state === "Connected"){
           console.log("Hub is Connected fetching messages");
           hub.off("ReceiveQuickMessageList")
           hub.invoke("GetQuickMsgs",)
              hub.on("ReceiveQuickMessageList", (messages: NeedMessageProps[]) => {
                 const updatedMessages = messages.map((msg,index) => ({
                    message:msg.message,
                    handleClick: () => Add(msg.message),
                 }));
                 setMessages(updatedMessages);
                 console.log("Received messages");
                });
        }
    }, []);
    useEffect(() => {}, [messages]);
/**
 * Sends the selected need messages to the waiter for the specified table.
 *
 * @param {SelectedNeedMessages} needs - The need messages and table number to be sent.
 *
 * This function checks if the SignalR hub is connected, and if so, it sends the 
 * specified need messages to the waiter using the "SendMessagesToWaiter" method. 
 * It listens for a success or failure response and displays the message using 
 * ShowMessageOnPlat. If the hub is not connected, it logs a message indicating 
 * the lack of connection.
 */

    const sendNeeds= async(needs: SelectedNeedMessages)=>
    {
        if(hub && hub.state === "Connected"){
            console.log("Hub is Connected sending messages");
            needs.tableNumber = tableNumber;
            await hub.invoke("SendMessagesToWaiter", needs);
            hub.on("ReceiveSuccessOrFail", (message: string) => {
                ShowMessageOnPlat(message);
            });
        }else{
            console.log("Hub is not connected");
        }
    }
/**
 * Adds a new message to the list of selected need messages for the table.
 *
 * @param {string} message - The need message to add.
 *
 * This function updates the state with a new message for a specific table
 * if the message does not already exist in the current list. It prevents
 * duplicate messages from being added.
 */

    const Add = (message: string) => {
        setSelectedNeedMessages(prev => {
            const messages = prev?.messages ?? [];
            const existingTableNumber = prev?.tableNumber ?? 1;
    
            // Prevent duplicates
            if (messages.includes(message)) {
                return prev; // No update
            }
    
            return {
                tableNumber: existingTableNumber,
                messages: [...messages, message],
            };
        });
    };
    
    
/**
 * Removes a message from the list of selected need messages for the table.
 *
 * @param {string} messageToRemove - The need message to remove.
 *
 * This function updates the state by filtering out the specified message from the
 * current list of messages for a specific table. If the message is not found, no
 * update is made to the state.
 */
    const Remove = (messageToRemove: string) => {
        setSelectedNeedMessages(prev => {
          if (!prev?.messages) return prev;
      
          const updatedMessages = prev.messages.filter(msg => msg !== messageToRemove);
          return {
            ...prev,
            messages: updatedMessages,
          };
        });
      };
      
    
    
    const selected = selectedNeedMessages?.messages ?? [];
    const toggle = (message: string) => (selected.includes(message) ? Remove(message) : Add(message));

    return (
        <Screen
            title="Call the waiter"
            subtitle={`Table ${tableNumber} · Tap what you need`}
            footer={
                <Button
                    title={selected.length ? `Notify waiter (${selected.length})` : "Notify waiter"}
                    icon="notifications"
                    size="lg"
                    fullWidth
                    disabled={!selected.length}
                    onPress={() => { sendNeeds(selectedNeedMessages as SelectedNeedMessages) }}
                />
            }
        >
            <Section title="Quick requests">
                {messages && messages.length > 0 ? (
                    <View style={styles.chips}>
                        {messages.map((msg, index) => (
                            <Chip
                                key={index}
                                label={msg.message}
                                selected={selected.includes(msg.message)}
                                icon={selected.includes(msg.message) ? "checkmark" : "add"}
                                onPress={() => toggle(msg.message)}
                            />
                        ))}
                    </View>
                ) : (
                    <EmptyState icon="chatbubbles-outline" title="No quick requests" message="The restaurant hasn't set up any requests yet." />
                )}
            </Section>

            {selected.length > 0 && (
                <Section title="Your request">
                    <Card padded={false}>
                        {selected.map((msg, index) => (
                            <View key={index} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                                <IconTile icon="hand-left-outline" size={36} />
                                <AppText variant="bodyStrong" style={styles.flex}>{msg}</AppText>
                                <IconButton icon="close" variant="ghost" size={36} accessibilityLabel={`Remove ${msg}`} onPress={() => Remove(msg)} />
                            </View>
                        ))}
                    </Card>
                </Section>
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
});
