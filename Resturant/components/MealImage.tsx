import React, { useState } from "react";
import { Image, type ImageStyle, type StyleProp } from "react-native";
import mealImages from "@/Types/MealImages";

type MealImageProps = {
  mealName: string;
  imageUrl?: string | null;
  style?: StyleProp<ImageStyle>;
};

const noPicture = require("@/assets/images/no-pictures.png");

/**
 * The picture of a meal.
 *
 * Meals with a hand-picked picture bundled in the app (see Types/MealImages.ts) keep it.
 * Every other meal shows the picture the server found through the food picture API (`imageUrl`).
 * If that picture is missing or fails to load (e.g. offline), a "no picture" placeholder is shown.
 *
 * @param {string} mealName - The meal name, used to find a bundled picture.
 * @param {string | null} [imageUrl] - The picture url the server saved for the meal.
 * @param {StyleProp<ImageStyle>} [style] - Style of the image.
 */
export default function MealImage({ mealName, imageUrl, style }: MealImageProps) {
  // Remembers which url failed, so a new url gets a new try
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const bundled = mealImages[mealName.replace(/\s+/g, "")];

  const source = bundled ?? (imageUrl && imageUrl !== failedUrl ? { uri: imageUrl } : noPicture);
  return <Image source={source} style={style} resizeMode="cover" onError={() => setFailedUrl(imageUrl ?? null)} />;
}
