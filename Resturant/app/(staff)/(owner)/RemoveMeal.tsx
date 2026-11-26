import { useState, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import axios from "axios";
import ip from "@/Data/Addresses";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Meal } from "../../(Menu)/Menu";
import MealImage from "@/components/MealImage";
import ShowMessageOnPlat from "@/components/ui/ShowMessageOnPlat";
import { AppText, Card, EmptyState, IconButton, Screen, radius, spacing, useAppTheme } from "@/components/ds";

/**
 * Component for removing meals from the database and AsyncStorage.
 * Fetches meals from AsyncStorage when mounted and displays them in a list.
 * Each meal (with its picture) has a remove button that calls the RemoveMealFromDbAndStorage function.
 * If the meal is removed successfully, the UI is updated to reflect the change.
 * If there are no meals available, displays a "No meals available" message.
 */
export default function RemoveMeal() {
    const [meals, setMeals] = useState<Meal[]>([]);
    const { colors } = useAppTheme();
/**
 * Removes a meal from the database and AsyncStorage by its ID.
 * 
 * This function performs the following steps:
 * 1. Finds the meal by its ID from the current state.
 * 2. Alerts if the meal is not found.
 * 3. Sends a DELETE request to the server to remove the meal from the database.
 * 4. Alerts the user if the meal is removed successfully.
 * 5. Updates the local meals array and AsyncStorage to exclude the removed meal.
 * 6. Updates the state to reflect the removal in the UI.
 * 
 * @param {string} mealId - The ID of the meal to be removed.
 */
    const RemoveMealFromDbAndStorage = async (mealId: string) => {
        try {
            // ✅ Find the meal by ID before removing it
            const mealToRemove = meals.find(meal => meal.mealId === mealId);
    
            if (!mealToRemove) {
                alert(`Meal with ID ${mealId} not found.`);
                return;
            }
            const token = await AsyncStorage.getItem('token');
            
            const res = await axios.delete(`http://${ip.julian}:5256/api/owner/delete/meal?mealId=${mealId}`,{
                headers: {
                "x-auth-token": token,
            }});
            if (res && res.status === 200) {
                ShowMessageOnPlat(`${mealToRemove.mealName} removed`, "success");
            }
            // ✅ Remove meal from array
            const updatedMeals = meals.filter(meal => meal.mealId !== mealId);
    
            // ✅ Update AsyncStorage
            await AsyncStorage.setItem("meals", JSON.stringify(updatedMeals));
    
            // ✅ Update the state to reflect UI changes
            setMeals(updatedMeals);
    
           
        } catch (error) {
            console.error("Error removing meal:", error);
        }
    };
    
    useEffect(() => {
        /**
         * Fetches meals from AsyncStorage and updates the component state.
         * If meals are found, they are parsed and mapped to ensure correct type.
         * If meals are not found, the state remains unchanged.
         * If there is an error parsing meals, an error is logged to the console.
         */
        const fetchMeals = async () => {
            try {
                const m = await AsyncStorage.getItem("meals");
                if (m) {
                    
                    // Parse and map the data to ensure correct type
                    const parsedMeals: Meal[] = JSON.parse(m).map((meal: any) => ({
                        mealId: meal.mealId || "",
                        mealName: meal.mealName || "",
                        price: typeof meal.price === "number" ? meal.price : 0, // Ensure price is a number
                        category: meal.category || "",
                        imageUrl: meal.imageUrl ?? null,
                    }));
    
                    setMeals(parsedMeals);
                }
            } catch (error) {
                console.error("Error parsing meals:", error);
            }
        };
    
        fetchMeals();
    }, []);
    
    return (
        <Screen title="Remove meal" subtitle="Removed meals disappear from the menu right away.">
            {meals.length > 0 ? (
                <Card padded={false}>
                    {meals.map((meal, index) => (
                        <View key={meal.mealId} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                            <MealImage mealName={meal.mealName} imageUrl={meal.imageUrl} style={styles.image} />
                            <View style={styles.flex}>
                                <AppText variant="bodyStrong" numberOfLines={1}>{meal.mealName}</AppText>
                                <AppText variant="caption">{meal.category}</AppText>
                                <AppText variant="label" color="primary">{meal.price.toFixed(2)} ₪</AppText>
                            </View>
                            <IconButton icon="trash-outline" variant="danger" accessibilityLabel={`Remove ${meal.mealName}`} onPress={() => RemoveMealFromDbAndStorage(meal.mealId)} />
                        </View>
                    ))}
                </Card>
            ) : (
                <EmptyState icon="fast-food-outline" title="No meals available" message="Meals you add will show up here." />
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1, gap: 2 },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm },
    image: { width: 60, height: 60, borderRadius: radius.sm },
});
