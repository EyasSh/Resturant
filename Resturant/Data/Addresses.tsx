import Constants from "expo-constants";
import { Platform } from "react-native";

/** Used only when the address can't be detected, e.g. in a standalone build that doesn't run from Expo. */
const FALLBACK_IP = "10.0.0.39";

/**
 * Finds the PC's address on the network, so it never has to be typed in by hand.
 * The C# server runs on the same PC as Expo, so:
 * - on a phone, the app uses the address it downloaded its code from (the Expo dev server, e.g. "10.0.0.39:8081");
 * - in a browser, it uses the address of the page itself.
 */
function detectServerIp(): string {
    if (Platform.OS === "web" && typeof window !== "undefined" && window.location.hostname) {
        return window.location.hostname;
    }
    const hostUri =
        Constants.expoConfig?.hostUri ??
        // Older Expo Go versions only report the address here
        (Constants as any).expoGoConfig?.debuggerHost ??
        (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;
    // "10.0.0.39:8081" -> "10.0.0.39"
    const host = typeof hostUri === "string" ? hostUri.split(":")[0] : "";
    // A tunnel address (expo start --tunnel) is not the PC, so it can't reach the C# server
    if (host && !host.endsWith(".exp.direct")) {
        return host;
    }
    return FALLBACK_IP;
}

const ip={
    julian:detectServerIp(),
    nitc:"192.168.122.19"
}
export default ip
