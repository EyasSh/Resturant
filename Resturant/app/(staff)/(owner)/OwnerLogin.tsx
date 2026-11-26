import React,{ useState} from 'react';
import { StyleSheet, View } from 'react-native';
import axios from 'axios';
import ip from '@/Data/Addresses';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationProp } from '@/Routes/NavigationTypes';
import { useNavigation } from '@react-navigation/native';
import { AppText, Button, IconTile, Screen, TextField, spacing } from '@/components/ds';

/**
 * Component for the owner login screen
 *
 * @remarks
 * Reached from the staff terminal. The owner enters email and password; on success the token and owner data
 * are saved in AsyncStorage and the Owner screen opens. On failure an alert shows the error.
 * The owner can also go to the Owner Signup screen.
 *
 * @returns the Owner Login component
 */
export default function OwnerLogin() {
    const [email,setEmail] = useState<string>('');
    const [password,setPassword] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const navigation = useNavigation<NavigationProp>();
    /**
     * Handles the login process for the owner.
     * Performs validation and sends a request to the server to
     * authenticate the user.
     * If the user is authenticated, sets the token and user data in
     * AsyncStorage and navigates to the Owner screen.
     * If the user is not authenticated, displays an error message.
     */
    const handleLogin = async() => {
        try{
            if(email==='' || password===''){
                alert("Please fill all the fields");
                return;
            }
            setLoading(true);
            const res = await axios.post(`http://${ip.julian}:5256/api/owner`,{
                email: email,
                password: password
            })
            if(res && res.status===200){
                await AsyncStorage.setItem('token', res.headers['x-auth-token']);
                await AsyncStorage.setItem("owner",JSON.stringify(res.data.owner))
                navigation.navigate("Owner");
            }
        }
        catch(e){
            alert(e);
        }
        finally {
            setLoading(false);
        }
    }
    return (
        <Screen>
            <View style={styles.head}>
                <IconTile icon="briefcase" tone="gradient" size={64} />
                <AppText variant="title">Owner sign in</AppText>
                <AppText color="textMuted">Manage your restaurant from one place.</AppText>
            </View>
            <TextField label="Email" icon="mail-outline" keyboardType="email-address" placeholder="you@restaurant.com" value={email} onChangeText={setEmail} />
            <TextField label="Password" icon="lock-closed-outline" secure placeholder="Your password" value={password} onChangeText={setPassword} returnKeyType="go" onSubmitEditing={handleLogin} />
            <Button title="Sign in" iconRight="arrow-forward" size="lg" fullWidth loading={loading} onPress={handleLogin} style={styles.cta} />
            <View style={styles.signupRow}>
                <AppText color="textMuted">New restaurant?</AppText>
                <Button title="Create owner account" variant="ghost" size="sm" onPress={() => navigation.navigate("OwnerSignup")} />
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    head: { gap: spacing.xs, marginBottom: spacing.md },
    cta: { marginTop: spacing.xs },
    signupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
