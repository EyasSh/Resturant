import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import axios from 'axios';
import ip from '@/Data/Addresses';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { NavigationProp } from '@/Routes/NavigationTypes';
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import { AppText, Button, IconTile, Screen, TextField, spacing } from '@/components/ds';

/**
 * Component for the waiter login screen
 *
 * @remarks
 * Reached from the staff terminal. The waiter enters email and password; on success the token and
 * waiter data are saved in AsyncStorage and the Waiter screen opens. On failure an alert shows the error.
 *
 * @returns the Waiter Login component
 */
export default  function WaiterLogin() {
    const [email,setEmail] = useState<string>('');
    const [password,setPassword] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const navigation = useNavigation<NavigationProp>();
    /**
     * Handles the login process for the waiter.
     * Performs validation and sends a request to the server to
     * authenticate the user.
     * If the user is authenticated, sets the token and user data in
     * AsyncStorage and navigates to the Waiter screen.
     * If the user is not authenticated, displays an error message.
     */
    const handleLogin = async() => {
        try{
            if(email==='' || password===''){
                ShowMessageOnPlat("Please fill all the fields", "error");
                return;
            }
            setLoading(true);
            const res = await axios.post(`http://${ip.julian}:5256/api/waiter`,{
                email: email,
                password: password
            })
            if(res && res.status===200){
                await AsyncStorage.setItem('token', res.headers['x-auth-token']);
                await AsyncStorage.setItem("waiter",JSON.stringify(res.data.waiter))
                navigation.navigate("Waiter")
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
                <IconTile icon="restaurant" tone="gradient" size={64} />
                <AppText variant="title">Waiter sign in</AppText>
                <AppText color="textMuted">Use the account the owner created for you.</AppText>
            </View>
            <TextField label="Email" icon="mail-outline" keyboardType="email-address" placeholder="you@restaurant.com" value={email} onChangeText={setEmail} />
            <TextField label="Password" icon="lock-closed-outline" secure placeholder="Your password" value={password} onChangeText={setPassword} returnKeyType="go" onSubmitEditing={handleLogin} />
            <Button title="Sign in" iconRight="arrow-forward" size="lg" fullWidth loading={loading} onPress={handleLogin} style={styles.cta} />
        </Screen>
    );
}

const styles = StyleSheet.create({
    head: { gap: spacing.xs, marginBottom: spacing.md },
    cta: { marginTop: spacing.xs },
});
