import { useState, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import axios from "axios";
import ip from "@/Data/Addresses";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ShowMessageOnPlat from "@/components/ui/ShowMessageOnPlat";
import { QuickMessage } from "@/Types/QuickMessage";
import { Badge, Button, Card, EmptyState, IconTile, AppText, Screen, Section, TextField, spacing, useAppTheme } from "@/components/ds";

/**
 * AddQuickMessage lets the owner add a quick message: a ready-made request
 * (e.g. "Water please") customers can send to their waiter with one tap.
 * The existing messages are listed below the form.
 */
export default function AddQuickMessage() {
    const [message, setMessage] = useState<string>("")
    const [existingMessages , setExistingMessages] = useState<QuickMessage[]>([])
    const [saving, setSaving] = useState(false);
    const { colors } = useAppTheme();
/**
 * Sends a POST request to add a quick message to the server.
 *
 * This function retrieves the authentication token from AsyncStorage and
 * uses it to authenticate the request. On success, it shows the server's
 * response message and refreshes the list. On failure, it shows the error.
 */
    const handleAddMessage = async() => {
        if (!message.trim()) return;
        setSaving(true);
        try{
            const token = await AsyncStorage.getItem('token')
            const res = await axios.post(`http://${ip.julian}:5256/api/owner/add/message`,
                {
                    message: message
                },
                {
                    headers:
                    {
                    'x-auth-token':token
                    }
                }
            )
            ShowMessageOnPlat(res.data, "success")
            setMessage("")
            getExistingMessages()
        }
        catch(e){
            ShowMessageOnPlat(`${e}`, "error")
        }
        finally {
            setSaving(false);
        }
    }
    /**
     * Fetches the existing quick messages from the server.
     */
    const getExistingMessages = async() => {
        try{
            const token = await AsyncStorage.getItem('token')
            const res = await axios.get(`http://${ip.julian}:5256/api/owner/messages`, {
                headers: {
                    'x-auth-token': token
                }
            })
            if(res.status === 200 && res.data){
                setExistingMessages(res.data)
            }
        }
        catch(e){
            alert(`${e}`)
        }
    }
    useEffect(() => {
        getExistingMessages()
    }, [])
    return(
        <Screen title="Quick messages" subtitle="One-tap requests customers send to their waiter.">
            <TextField label="New message" icon="chatbubble-ellipses-outline" autoCapitalize="sentences" placeholder="e.g. Can we get the bill?" value={message} onChangeText={setMessage} returnKeyType="done" onSubmitEditing={handleAddMessage} />
            <Button title="Add message" icon="add" fullWidth loading={saving} disabled={!message.trim()} onPress={handleAddMessage} />

            <Section title="Existing" right={<Badge label={`${existingMessages.length}`} tone="primary" />}>
                {existingMessages.length === 0 ? (
                    <EmptyState icon="chatbubbles-outline" title="No messages yet" message="Add the requests your customers ask for most." />
                ) : (
                    <Card padded={false}>
                        {existingMessages.map((msg, index) => (
                            <View key={msg.id ?? index} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                                <IconTile icon="chatbubble-outline" size={36} />
                                <AppText variant="bodyStrong" style={styles.flex}>{msg.message}</AppText>
                            </View>
                        ))}
                    </Card>
                )}
            </Section>
        </Screen>
    )
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm },
});
