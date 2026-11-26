import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationProp } from '@/Routes/NavigationTypes';
import { useNavigation } from '@react-navigation/native';
import { Button, IconButton } from "@/components/ds";

type LogoutProps = {
    /** Called before leaving, e.g. to stop the SignalR connection. */
    action?: () => void | Promise<void> | null
    /** Shows a full-width "Log out" button instead of the round icon button. */
    full?: boolean
}

/**
 * Logs out: clears AsyncStorage, runs `action` (if given) and returns to the "Login" screen.
 * The navigation history is reset so the back button can't return to a logged-in screen.
 *
 * @example
 * <LogoutButton action={() => connection?.stop()} />
 */
export default function LogoutButton(props: LogoutProps) {
    const navigation = useNavigation<NavigationProp>();
    const logout = async () => {
        await AsyncStorage.clear();
        try {
            await props.action?.();
        } catch (e) {
            console.warn("Logout action failed:", e);
        }
        navigation.reset({ index: 0, routes: [{ name: "Login" }] });
    }

    return props.full
        ? <Button title="Log out" icon="log-out-outline" variant="danger" size="lg" fullWidth onPress={logout} />
        : <IconButton icon="log-out-outline" variant="danger" accessibilityLabel="Log out" onPress={logout} />;
}
