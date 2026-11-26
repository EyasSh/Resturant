import { useEffect, useState } from "react";
import ip from "../../../Data/Addresses";
import { ActivityIndicator, Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ShowMessageOnPlat from "@/components/ui/ShowMessageOnPlat";
import { AppText, Button, Chip, EmptyState, ScalePressable, Screen, Section, TextField, radius, spacing, useAppTheme } from "@/components/ds";

/** A picture suggestion returned by the server's food picture endpoint (api/images/meal) */
type FoodImage = {
    title: string;
    imageUrl: string;
    source: string;
};
// Meal categories. A plain constant: hooks like useState may only be called inside a component.
export const items = [
        { label: 'Desserts', value: 'Desserts' },
        { label: 'Main Dish', value: 'Main Dish' },
        { label: 'Side Dish', value: 'Side Dish' },
        { label: 'Beverages', value: 'Beverages' },
    ];

const categoryIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
    'Desserts': 'ice-cream-outline',
    'Main Dish': 'restaurant-outline',
    'Side Dish': 'leaf-outline',
    'Beverages': 'cafe-outline',
};

const PICTURE_COLUMNS = 3;

/**
 * Component for adding a meal to the menu.
 * Provides a form with a name, a price and a category.
 * While the name is typed, picture suggestions from the server's food picture API are shown;
 * the owner can pick one (the first one is picked by default) and it is saved with the meal.
 * If the meal is added successfully a success message is shown, otherwise the error.
 */
export default function AddMealForm() {
    const { colors } = useAppTheme();
    const { width } = useWindowDimensions();
    const [name, setName] = useState<string>('');
    // Kept as text so decimals like "12.5" can be typed; parsed when the meal is added
    const [priceText, setPriceText] = useState<string>('');
    const [category, setCategory] = useState<string | null>(null);
    const [suggestions, setSuggestions] = useState<FoodImage[]>([]);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [searchingImages, setSearchingImages] = useState(false);
    const [saving, setSaving] = useState(false);
    // Suggestions are only searched (and shown) for names of 3+ letters
    const canSearchImages = name.trim().length >= 3;
    const pictureSize = (width - spacing.lg * 2 - spacing.xs * (PICTURE_COLUMNS - 1)) / PICTURE_COLUMNS;

    /**
     * Looks up picture suggestions for the typed name and category.
     * Waits until the owner stops typing for a moment, so the server isn't asked on every key press.
     * Responses of outdated searches are ignored.
     */
    useEffect(() => {
        const mealName = name.trim();
        if (mealName.length < 3) return;
        let current = true;
        const timer = setTimeout(async () => {
            setSearchingImages(true);
            try {
                const token = await AsyncStorage.getItem('token');
                const res = await axios.get<{ images: FoodImage[] }>(`http://${ip.julian}:5256/api/images/meal`, {
                    params: { name: mealName, category: category ?? undefined, max: 9 },
                    headers: { 'x-auth-token': token },
                });
                if (!current) return;
                const images = res.data.images ?? [];
                setSuggestions(images);
                setSelectedImage(images[0]?.imageUrl ?? null);
            } catch {
                if (current) {
                    setSuggestions([]);
                    setSelectedImage(null);
                }
            } finally {
                if (current) setSearchingImages(false);
            }
        }, 600);
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [name, category]);

    /**
     * Adds the meal on the server.
     *
     * Before making the API call, the function checks that the meal has a name, a category and a valid, positive price.
     */
    const handleAddMeal = async () => {
        const price = parseFloat(priceText.replace(',', '.'));
        if(name==='' || !price){
            alert("Can't add a no named OR free meal");
            return;
        }
        if(price<0)
        {
            alert("Price can't be negative");
            return;
        }
        if(!category)
        {
            alert("Please pick a category");
            return;
        }
        setSaving(true);
        try{
            const token = await AsyncStorage.getItem('token');
            await axios.post(`http://${ip.julian}:5256/api/owner/add/meal`,{
                mealName:name,
                price:price,
                category:category,
                // null lets the server pick the best picture by itself
                imageUrl:canSearchImages ? selectedImage : null
            },
            {
                headers:{
                    'x-auth-token':token
                }
            })
            ShowMessageOnPlat(`${name} added for ${price.toFixed(2)} ₪`, "success");
        }catch(e){
            ShowMessageOnPlat(`${e}`, "error");
        }
        finally {
            setSaving(false);
        }
    }

    return (
        <Screen
            title="Add a meal"
            subtitle="We'll find a picture for it automatically."
            footer={<Button title="Add to menu" icon="add" size="lg" fullWidth loading={saving} onPress={handleAddMeal} />}
        >
            <TextField label="Name" icon="fast-food-outline" autoCapitalize="words" placeholder="e.g. Onion Rings" value={name} onChangeText={setName} />
            <TextField label="Price" icon="pricetag-outline" keyboardType="decimal-pad" placeholder="0.00" hint="In shekels" value={priceText} onChangeText={setPriceText} />

            <Section title="Category">
                <View style={styles.chips}>
                    {items.map((item) => (
                        <Chip
                            key={item.value}
                            label={item.label}
                            icon={categoryIcons[item.value]}
                            selected={category === item.value}
                            onPress={() => setCategory(item.value)}
                        />
                    ))}
                </View>
            </Section>

            <Section title="Picture" right={searchingImages ? <ActivityIndicator color={colors.primary} /> : undefined}>
                {!canSearchImages ? (
                    <EmptyState icon="image-outline" title="Type a name" message="Picture suggestions appear as you type." />
                ) : !searchingImages && suggestions.length === 0 ? (
                    <EmptyState icon="image-outline" title="No pictures found" message="The server will try again when you save." />
                ) : (
                    <View style={styles.grid}>
                        {suggestions.map((item) => {
                            const isSelected = item.imageUrl === selectedImage;
                            return (
                                <ScalePressable
                                    key={item.imageUrl}
                                    onPress={() => setSelectedImage(item.imageUrl)}
                                    accessibilityRole="button"
                                    accessibilityLabel={item.title}
                                    accessibilityState={{ selected: isSelected }}
                                    style={[styles.picture, { width: pictureSize, height: pictureSize, borderColor: isSelected ? colors.primary : 'transparent' }]}
                                >
                                    <Image source={{ uri: item.imageUrl }} style={styles.pictureImage} />
                                    {isSelected && (
                                        <View style={[styles.check, { backgroundColor: colors.primary }]}>
                                            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                                        </View>
                                    )}
                                </ScalePressable>
                            );
                        })}
                    </View>
                )}
                {suggestions.length > 0 && (
                    <AppText variant="caption">
                        {suggestions.find((s) => s.imageUrl === selectedImage)?.title ?? ""}
                    </AppText>
                )}
            </Section>
        </Screen>
    )
}

const styles = StyleSheet.create({
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    picture: { borderRadius: radius.md, borderWidth: 3, overflow: 'hidden' },
    pictureImage: { width: '100%', height: '100%' },
    check: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
