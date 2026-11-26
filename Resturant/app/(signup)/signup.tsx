import React, { useState } from 'react';
import DateTimePicker, { DateTimePickerChangeEvent } from '@react-native-community/datetimepicker';
import axios from 'axios';
import ip from '@/Data/Addresses'
import ShowMessageOnPlat from '@/components/ui/ShowMessageOnPlat';
import { Button, Screen, TextField } from '@/components/ds';

/**
 * Signup component: the form a customer fills in to create an account
 * (name, email, password, date of birth and phone).
 *
 * @return {JSX.Element} - Signup component
 */
export default function Signup() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [dob, setDob] = useState(''); // Store as YYYY-MM-DD
    const [dobDate, setDobDate] = useState(new Date(2000, 0, 1)); // Default to Year 2000
    const [phone, setPhone] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [loading, setLoading] = useState(false);

/**
 * Handles a date being selected in the date picker.
 * Updates both the display date and the formatted date of birth that is sent to the server.
 *
 * @param {DateTimePickerChangeEvent} event - The event triggered by the date picker.
 * @param {Date} selectedDate - The date selected by the user. It is stored
 *                              in 'YYYY-MM-DD' format for the signup request.
 */
    const handleDateChange = (event: DateTimePickerChangeEvent, selectedDate: Date) => {
        setDobDate(selectedDate);
        // toLocaleDateString('en-CA') gives YYYY-MM-DD without timezone shifts
        setDob(selectedDate.toLocaleDateString('en-CA'));
        setShowDatePicker(false);
    };

    /**
     * Handles the date picker being dismissed (Cancel) without selecting a date.
     * Keeps the previously selected date and hides the picker.
     */
    const handleDateDismiss = () => {
        setShowDatePicker(false);
    };

    /**
     * Handles the sign up request by sending a post request to the backend
     * with the user's details. If the request is successful, it shows a toast
     * with the response message. If there is an error, it shows an alert with
     * the error message.
     */
    const handleSignup = async() => {
        setLoading(true);
        try{
            const res = await axios.post(`http://${ip.julian}:5256/api/user/signup`,{
                name:name,
                email: email,
                password: password,
                date: dob,
                phone: phone
            })
            if(res && res.status===200){
                ShowMessageOnPlat(res.data, "success");
            }
        }
        catch(e:any){
            alert(e.message);
        }
        finally {
            setLoading(false);
        }
    };

    return (
        <Screen
            title="Create account"
            subtitle="It takes less than a minute."
            footer={<Button title="Create account" size="lg" fullWidth loading={loading} onPress={handleSignup} />}
        >
            <TextField label="Full name" icon="person-outline" autoCapitalize="words" placeholder="Jane Doe" value={name} onChangeText={setName} />
            <TextField label="Email" icon="mail-outline" keyboardType="email-address" placeholder="you@example.com" value={email} onChangeText={setEmail} />
            <TextField label="Password" icon="lock-closed-outline" secure placeholder="At least 8 characters" value={password} onChangeText={setPassword} />
            <TextField
                label="Date of birth"
                icon="calendar-outline"
                placeholder="Select a date"
                value={dob}
                onPress={() => setShowDatePicker(true)}
            />
            {showDatePicker && (
                <DateTimePicker
                    value={dobDate}
                    mode="date"
                    display="spinner"
                    onValueChange={handleDateChange}
                    onDismiss={handleDateDismiss}
                    maximumDate={new Date()} // Prevent selecting future dates
                />
            )}
            <TextField label="Phone" icon="call-outline" keyboardType="phone-pad" placeholder="050-000-0000" value={phone} onChangeText={setPhone} />
        </Screen>
    );
}

