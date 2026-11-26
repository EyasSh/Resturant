import { useState,useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LogoutButton from '@/components/LogoutButton';
import axios from 'axios';
import ip from '@/Data/Addresses';
import * as signalR from '@microsoft/signalr';
import { NavigationProp } from '@/Routes/NavigationTypes';
import { useNavigation } from '@react-navigation/native';
import { Connection } from '@/Data/Hub';
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import { AppText, Badge, Button, Card, IconTile, Screen, spacing } from '@/components/ds';
type OwnerDTO={
    id : string,
    name: string,
    email: string,
    phone: string,
    password: string,
    restaurantNumber: string
}
/**
 * The owner screen, which displays the main menu of options for the owner
 * 
 * This screen is only accessible to the owner of the restaurant
 * 
 * It displays one card per thing the owner manages (staff, tables, menu, quick messages),
 * each with an Add and a Remove action
 * 
 * The owner can navigate to the respective screens using the buttons
 * 
 * The owner can also logout by using the logout button
 */
function Owner() {
    const [owner, setOwner] =useState<OwnerDTO>({id: "", name: "" , email: "", phone: "", password: "", restaurantNumber: "" });
    const [signalRConnection, setSignalRConnection] = useState<signalR.HubConnection | null>(null);
    const navigation = useNavigation<NavigationProp>();
    useEffect(() => {
        /**
         * Fetches the owner data from AsyncStorage and sets the state of the owner to that data
         * If no data is found, the owner state is not changed
         */
        const fetchOwner = async () => {
            const ownerData = await AsyncStorage.getItem("owner");
            if (ownerData) {
                setOwner(JSON.parse(ownerData));
            }
        };
    
        /**
         * Fetches the list of meals from the server and updates the AsyncStorage
         * If the response is successful (200), the meals are stored in AsyncStorage
         * If there is an error, an alert is displayed to the user
         */
        const fetchMeals = async () => {
            const token = await AsyncStorage.getItem('token');
            try {
                const res = await axios.get(`http://${ip.julian}:5256/api/owner/meals`, {
                    headers: { 'x-auth-token': token }
                });
    
                if (res && res.status === 200) {
                    await AsyncStorage.setItem('meals', JSON.stringify(res.data));
                }
            } catch {
                alert("An error occurred or waiter already online");
            }
        };
    
        fetchOwner();
        fetchMeals();
    }, []); // Runs only once on mount
    
    useEffect(() => {
        if (!owner.id) return; // Prevent connecting with an empty owner ID
    
        /**
         * Establishes a connection to the SignalR hub with the specified owner ID and "owner" privilage level
         * 
         * The connection is established using the HubConnectionBuilder
         * 
         * The connection is then stored in the component's state
         * 
         * An event listener is set for the "ConnectNotification" event. When this event is triggered, an alert is displayed to the user
         * and the session ID is stored in AsyncStorage
         * 
         * If an error occurs during connection, an error is logged to the console
         */
        const connect = async () => {
            const connection = await Connection.connectHub(owner.id, "owner");
            
            try {
                
                setSignalRConnection(connection);
                if(connection){
                    // detach any old listeners
                    connection.off("ConnectNotification");
                    await connection.on("ConnectNotification", async(sid: string,isOkay: boolean) => {
                        if(isOkay){
                            ShowMessageOnPlat('Session established', 'success');
                            await AsyncStorage.setItem('sid', sid);
                        }
                    })
                }
                
            } catch (error) {
                console.error('SignalR connection error:', error);
            }
        };
    
        connect();
    }, [owner.id]); // Runs when owner.id changes
    
    return (
        <Screen
            back={false}
            right={<LogoutButton action={async()=>await signalRConnection?.stop()} />}
        >
            <View style={styles.header}>
                <AppText variant="overline">Owner dashboard</AppText>
                <AppText variant="title">Hi, {owner.name ? owner.name.split(" ")[0] : "there"}</AppText>
                <View style={styles.status}>
                    <Badge label={signalRConnection ? "Live" : "Offline"} tone={signalRConnection ? "success" : "neutral"} dot />
                </View>
            </View>

            {sections.map((section) => (
                <Card key={section.title}>
                    <View style={styles.cardHead}>
                        <IconTile icon={section.icon} tone="gradient" size={48} />
                        <View style={styles.flex}>
                            <AppText variant="subheading">{section.title}</AppText>
                            <AppText variant="caption">{section.description}</AppText>
                        </View>
                    </View>
                    <View style={styles.actions}>
                        <Button title="Add" icon="add" variant="secondary" size="sm" style={styles.flex} onPress={() => navigation.navigate(section.add)} />
                        <Button title="Remove" icon="trash-outline" variant="outline" size="sm" style={styles.flex} onPress={() => navigation.navigate(section.remove)} />
                    </View>
                </Card>
            ))}
        </Screen>
    );
}

type ManageSection = {
    title: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
    add: "WaiterSignup" | "AddTableForm" | "AddMealForm" | "AddQuickMessage";
    remove: "FireStaff" | "RemoveTable" | "RemoveMeal" | "RemoveQuickMessage";
};

const sections: ManageSection[] = [
    { title: "Staff", description: "Waiters and chefs who serve your tables", icon: "people", add: "WaiterSignup", remove: "FireStaff" },
    { title: "Tables", description: "Seats customers can occupy from the app", icon: "grid", add: "AddTableForm", remove: "RemoveTable" },
    { title: "Menu", description: "Dishes and drinks with their pictures", icon: "fast-food", add: "AddMealForm", remove: "RemoveMeal" },
    { title: "Quick messages", description: "Requests customers send to the waiter", icon: "chatbubbles", add: "AddQuickMessage", remove: "RemoveQuickMessage" },
];

const styles = StyleSheet.create({
    flex: { flex: 1 },
    header: { gap: 2, marginBottom: spacing.sm },
    status: { marginTop: spacing.xs },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.md },
});

export default Owner;
