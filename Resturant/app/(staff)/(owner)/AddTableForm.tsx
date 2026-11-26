import {useState} from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import ip from '@/Data/Addresses';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import TableIcon from '@/components/ui/TableIcon';
import { AppText, Button, Card, IconTile, Screen, Stepper, spacing, useAppTheme } from '@/components/ds';

/**
 * A form for the owner to add a table to the database: how many seats it has
 * and whether it is by the window. The new table gets the next table number on the server.
 */
export default function AddTableForm() {
    const [capacity,setCapacity] = useState<number>(2);
    const [isWindowSide,setIsWindowSide] = useState<boolean>(false);
    const [loading, setLoading] = useState(false);
    const { colors } = useAppTheme();
/**
 * Submits the form data to add a new table to the restaurant's database.
 * This function first checks for user authentication via token retrieval.
 * If the user is authenticated, it sends a POST request with the table's
 * capacity and window side preference. On successful addition, it notifies
 * the user. If an error occurs, it shows the error message.
 */
    const handleSubmit=async()=>{
        const token = await AsyncStorage.getItem("token");
        if(!token){
            alert("User is not authenticated.");
            return;
        }
        setLoading(true);
        try{
            const res = await axios.post(`http://${ip.julian}:5256/api/owner/add/table`,{
                capacity:capacity,
                isWindowSide:isWindowSide
            },
            {
                headers:{
                    "Content-Type":"application/json",
                    "X-Auth-Token":token
                }
            })
            if(res && res.status===200){
                ShowMessageOnPlat("Table added successfully!", "success");
            }
        }catch(e){
            ShowMessageOnPlat(`${e}`, "error");
        }
        finally {
            setLoading(false);
        }
    }
    return(
        <Screen
            title="Add table"
            subtitle="Customers will see it on their home screen right away."
            footer={<Button title="Add table" icon="add" size="lg" fullWidth loading={loading} onPress={handleSubmit} />}
        >
            <Card style={[styles.preview, { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }]}>
                <TableIcon size={96} colors={colors.gradient} />
                <AppText variant="subheading">{capacity} seats · {isWindowSide ? "Window" : "Inside"}</AppText>
            </Card>

            <Card>
                <View style={styles.row}>
                    <IconTile icon="people-outline" size={40} />
                    <View style={styles.flex}>
                        <AppText variant="bodyStrong">Seats</AppText>
                        <AppText variant="caption">How many people fit at the table</AppText>
                    </View>
                    <Stepper value={capacity} min={1} label="seats" onIncrement={() => setCapacity((c) => c + 1)} onDecrement={() => setCapacity((c) => Math.max(1, c - 1))} />
                </View>
                <View style={[styles.row, styles.divider, { borderTopColor: colors.border }]}>
                    <IconTile icon="sunny-outline" size={40} tone="warning" />
                    <View style={styles.flex}>
                        <AppText variant="bodyStrong">Window seat</AppText>
                        <AppText variant="caption">Shown to customers as a window table</AppText>
                    </View>
                    <Switch
                        value={isWindowSide}
                        onValueChange={setIsWindowSide}
                        trackColor={{ true: colors.primary, false: colors.border }}
                        thumbColor="#FFFFFF"
                        accessibilityLabel="Window seat"
                    />
                </View>
            </Card>
        </Screen>
    )
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    preview: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xl },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    divider: { borderTopWidth: 1, marginTop: spacing.md, paddingTop: spacing.md },
});
