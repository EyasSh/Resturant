import { useState} from 'react';
import axios from 'axios';
import ip from "@/Data/Addresses";
import AsyncStorage from '@react-native-async-storage/async-storage';
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import { Button, Screen, TextField } from '@/components/ds';

/**
 * The "Add worker" screen, where the owner creates an account for a waiter.
 *
 * The form takes in the following fields: name, email, password, and phone
 *
 * When the form is submitted, the `handleSignup` function is called, which sends a POST request to the server with the data.
 * If the response is successful (200), the waiter is added and a success message is displayed
 * If there is an error, an alert is displayed to the user
 */
export default function WaiterSignup() {
    const [email,setEmail] = useState<string>('');
    const [password,setPassword] = useState<string>('');
    const [name,setName] = useState<string>('');
    const [phone,setPhone] = useState<string>('');
    const [loading, setLoading] = useState(false);
/**
 * Handles the signup request for a waiter by sending a POST request to the server
 * with the waiter's details. If the request is successful, it shows a success
 * message. If there is an error, it shows an alert with the error message.
 */
    const handleSignup = async() => {
        setLoading(true);
        try{
            const token = await AsyncStorage.getItem("token");
            const res = await axios.post(`http://${ip.julian}:5256/api/owner/add/waiter`,{
                name:name,
                email: email,
                password: password,
                phone: phone,
            },
        {
            headers:{
                "Content-Type":"application/json",
                "X-Auth-Token":token
            }
        })
            if(res && res.status===200){
                ShowMessageOnPlat("Waiter added successfully!", "success");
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
        <Screen
            title="Add worker"
            subtitle="They'll sign in from the staff terminal."
            footer={<Button title="Add worker" icon="person-add-outline" size="lg" fullWidth loading={loading} onPress={handleSignup} />}
        >
            <TextField label="Full name" icon="person-outline" autoCapitalize="words" placeholder="Jane Doe" value={name} onChangeText={setName} />
            <TextField label="Email" icon="mail-outline" keyboardType="email-address" placeholder="jane@restaurant.com" value={email} onChangeText={setEmail} />
            <TextField label="Password" icon="lock-closed-outline" secure placeholder="A temporary password" value={password} onChangeText={setPassword} />
            <TextField label="Phone" icon="call-outline" keyboardType="phone-pad" placeholder="050-000-0000" value={phone} onChangeText={setPhone} />
        </Screen>
    );
}
