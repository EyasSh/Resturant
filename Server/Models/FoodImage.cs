namespace Server.Models;

/// <summary>
/// A picture of a dish or drink found through one of the free food picture APIs.
/// </summary>
/// <param name="Title">The name the API gives the pictured dish, ingredient or drink.</param>
/// <param name="ImageUrl">An absolute https url of the picture.</param>
/// <param name="Source">Which API the picture came from (TheMealDB or TheCocktailDB).</param>
public record FoodImage(string Title, string ImageUrl, string Source);

/// <summary>
/// The body of a request that changes the picture of an existing meal.
/// </summary>
public class MealImageRequest
{
    /// <summary>
    /// The new picture url. When empty the server looks the best picture up by itself.
    /// </summary>
    public string? ImageUrl { get; set; }
}
