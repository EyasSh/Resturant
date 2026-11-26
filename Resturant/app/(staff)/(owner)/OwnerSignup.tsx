import { useState} from 'react';
import axios from 'axios';
import ip from '@/Data/Addresses';
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import { Button, Screen, TextField } from '@/components/ds';

/**
 * The owner signup screen, which displays a form for the owner to sign up
 *
 * The form takes in the following fields: name, email, password, phone, and restaurant number
 *
 * When the form is submitted, the `handleSignup` function is called, which sends a POST request to the server with the data.
 * If the response is successful (200), the owner is signed up and a success message is displayed
 * If there is an error, an alert is displayed to the user
 */
export default function OwnerSignup() {
    const [name,setName] = useState<string>('');
    const [email,setEmail] = useState<string>('');
    const [password,setPassword] = useState<string>('');
    const [phone,setPhone] = useState<string>('');
    const [restaurantNumber,setRestaurantNumber] = useState<string>('');
    const [loading, setLoading] = useState(false);
    /**
     * Handles the sign up request by sending a post request to the backend
     * with the owner's details. If the request is successful, it shows a
     * success message. If there is an error, it shows an alert with the error.
     */
    const handleSignup = async() => {
        try{
            if(name==='' || email==='' || password==='' || phone==='' || restaurantNumber===''){
                alert("Please fill all the fields");
                return;
            }
            setLoading(true);
            const res = await axios.post(`http://${ip.julian}:5256/api/owner/signup`,{
                Name:name,
                Email:email,
                Password:password,
                Phone: phone,
                RestaurantNumber:restaurantNumber
            })
            if(res && res.status===200){
                ShowMessageOnPlat("Signup Successful", "success");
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
            title="Create owner account"
            subtitle="Set up your restaurant in a few steps."
            footer={<Button title="Create account" size="lg" fullWidth loading={loading} onPress={handleSignup} />}
        >
            <TextField label="Full name" icon="person-outline" autoCapitalize="words" placeholder="Jane Doe" value={name} onChangeText={setName} />
            <TextField label="Email" icon="mail-outline" keyboardType="email-address" placeholder="you@restaurant.com" value={email} onChangeText={setEmail} />
            <TextField label="Password" icon="lock-closed-outline" secure placeholder="At least 8 characters" value={password} onChangeText={setPassword} />
            <TextField label="Phone" icon="call-outline" keyboardType="phone-pad" placeholder="050-000-0000" value={phone} onChangeText={setPhone} />
            <TextField label="Restaurant number" icon="storefront-outline" keyboardType="phone-pad" placeholder="Business number" value={restaurantNumber} onChangeText={setRestaurantNumber} />
        </Screen>
    );
}
