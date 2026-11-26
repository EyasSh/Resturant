import Toast from "react-native-toast-message";

/**
 * Shows a short message to the user as a themed toast at the top of the screen
 * (same look on Android, iOS and web; see components/ui/ToastConfig.tsx).
 *
 * @param {string} message - The message to display.
 * @param {"info" | "success" | "error"} [type="info"] - Changes the icon and accent color of the toast.
 */
export default function ShowMessageOnPlat(message: string, type: "info" | "success" | "error" = "info") {
    Toast.show({ type, text1: message, position: "top", visibilityTime: 2500 });
}
