using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using Server.DB;
using Server.Models;
using Server.Services;

namespace Server.Controllers;

[ApiController]
[Route("api/images")] // Base route for all actions in this controller
/// <summary>
/// Gives the client pictures of meals and drinks from free food picture APIs (TheMealDB / TheCocktailDB).
/// The client never calls those APIs itself; it always goes through these endpoints.
/// </summary>
public class FoodImageController : ControllerBase
{
    private readonly FoodImageService _images;
    private readonly IMongoCollection<Meal> _meals;

    /// <summary>
    /// Initializes a new instance of the <see cref="FoodImageController"/> class.
    /// </summary>
    /// <param name="images">The service that searches the food picture APIs.</param>
    /// <param name="dBWrapper">An instance of the MongoDB wrapper class.</param>
    public FoodImageController(FoodImageService images, MongoDBWrapper dBWrapper)
    {
        _images = images;
        _meals = dBWrapper.Meals;
    }

    /// <summary>
    /// Searches pictures that fit a meal name, best matches first. This action is restricted to authorized users.
    /// </summary>
    /// <param name="name">The meal name, e.g. "Onion Rings".</param>
    /// <param name="category">The menu category of the meal; "Beverages" searches drinks.</param>
    /// <param name="max">The maximum number of pictures to return (1-24, default 8).</param>
    /// <param name="ct">A cancellation token.</param>
    /// <returns>A successful status code (200) with <c>{ images: [{ title, imageUrl, source }] }</c>,
    /// or a bad request status code (400) if the name is missing.</returns>
    [Authorize]
    [HttpGet("meal")] // Route: api/images/meal?name=..&category=..&max=..
    public async Task<IActionResult> SearchMealImages([FromQuery] string name, [FromQuery] string? category, [FromQuery] int max = 8, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("A meal name is required.");
        }
        var images = await _images.SearchAsync(name, category, max, ct);
        return Ok(new { images });
    }

    /// <summary>
    /// Finds the single best picture for a meal name. This action is restricted to authorized users.
    /// </summary>
    /// <param name="name">The meal name.</param>
    /// <param name="category">The menu category of the meal.</param>
    /// <param name="ct">A cancellation token.</param>
    /// <returns>A successful status code (200) with <c>{ imageUrl }</c>, or a not found status code (404) if no picture fits.</returns>
    [Authorize]
    [HttpGet("meal/best")] // Route: api/images/meal/best?name=..&category=..
    public async Task<IActionResult> GetBestMealImage([FromQuery] string name, [FromQuery] string? category, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("A meal name is required.");
        }
        var imageUrl = await _images.FindBestAsync(name, category, ct);
        return imageUrl is null ? NotFound("No picture found.") : Ok(new { imageUrl });
    }

    /// <summary>
    /// Changes the picture of an existing meal. This action is restricted to authorized users.
    /// </summary>
    /// <param name="mealId">The ID of the meal.</param>
    /// <param name="request">The new picture url; when empty the best picture is looked up again.</param>
    /// <param name="ct">A cancellation token.</param>
    /// <returns>A successful status code (200) with <c>{ imageUrl }</c>, a bad request status code (400) for an invalid url,
    /// or a not found status code (404) if the meal or a picture was not found.</returns>
    [Authorize]
    [HttpPut("meal/{mealId}")] // Route: api/images/meal/{mealId}
    public async Task<IActionResult> SetMealImage(string mealId, [FromBody] MealImageRequest request, CancellationToken ct = default)
    {
        var meal = await _meals.Find(m => m.MealId == mealId).FirstOrDefaultAsync(ct);
        if (meal is null)
        {
            return NotFound("Meal not found.");
        }

        string? imageUrl = request.ImageUrl;
        if (string.IsNullOrWhiteSpace(imageUrl))
        {
            imageUrl = await _images.FindBestAsync(meal.MealName, meal.Category, ct);
            if (imageUrl is null) return NotFound("No picture found.");
        }
        else if (!FoodImageService.IsValidImageUrl(imageUrl))
        {
            return BadRequest("The picture url is not valid.");
        }

        await _meals.UpdateOneAsync(m => m.MealId == mealId,
            Builders<Meal>.Update.Set(m => m.ImageUrl, imageUrl), cancellationToken: ct);
        return Ok(new { imageUrl });
    }
}
