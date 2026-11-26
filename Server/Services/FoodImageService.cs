using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using MongoDB.Driver;
using Server.Models;

namespace Server.Services;

/// <summary>
/// Finds pictures of meals and drinks through the free, key-less APIs of
/// <see href="https://www.themealdb.com/api.php">TheMealDB</see> and
/// <see href="https://www.thecocktaildb.com/api.php">TheCocktailDB</see>.
/// </summary>
/// <remarks>
/// Every API response is cached in memory, so searching the same name twice
/// (or for every client that opens the menu) does not hit the APIs again.
/// </remarks>
public class FoodImageService
{
    const string MealDbApi = "https://www.themealdb.com/api/json/v1/1/";
    const string CocktailDbApi = "https://www.thecocktaildb.com/api/json/v1/1/";
    const string MealDb = "TheMealDB";
    const string CocktailDb = "TheCocktailDB";

    static readonly TimeSpan CacheTime = TimeSpan.FromHours(12);
    static readonly TimeSpan FailedCacheTime = TimeSpan.FromMinutes(1);

    // Words that say nothing about what the dish looks like
    static readonly HashSet<string> IgnoredWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "and", "with", "the", "of", "in", "on", "a", "special", "house", "fresh", "homemade", "our", "classic"
    };

    // Our menu categories mapped to a TheMealDB category whose picture is used as the last resort
    static readonly Dictionary<string, string> CategoryFallbacks = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Desserts"] = "Dessert",
        ["Main Dish"] = "Beef",
        ["Side Dish"] = "Side",
    };

    private readonly HttpClient _http;
    private readonly IMemoryCache _cache;
    private readonly ILogger<FoodImageService> _logger;

    /// <summary>
    /// Initializes a new instance of the <see cref="FoodImageService"/> class.
    /// </summary>
    /// <param name="http">A typed http client configured in Program.cs.</param>
    /// <param name="cache">The memory cache for the API responses.</param>
    /// <param name="logger">The logger used to report API failures.</param>
    public FoodImageService(HttpClient http, IMemoryCache cache, ILogger<FoodImageService> logger)
    {
        _http = http;
        _cache = cache;
        _logger = logger;
    }

    /// <summary>
    /// Searches pictures that fit a meal, best matches first.
    /// </summary>
    /// <param name="name">The meal name, e.g. "Onion Rings".</param>
    /// <param name="category">The menu category of the meal ("Beverages" searches drinks).</param>
    /// <param name="max">The maximum number of pictures to return.</param>
    /// <param name="ct">A cancellation token.</param>
    /// <returns>Up to <paramref name="max"/> distinct pictures; empty when nothing was found.</returns>
    /// <remarks>
    /// The search goes from exact to loose: the full name, ingredient pictures, every word of the name,
    /// dishes that use those ingredients and finally a picture of the category.
    /// </remarks>
    public async Task<IReadOnlyList<FoodImage>> SearchAsync(string name, string? category, int max = 8, CancellationToken ct = default)
    {
        name = name.Trim();
        max = Math.Clamp(max, 1, 24);
        var found = new List<FoodImage>();
        if (name.Length == 0) return found;

        bool isDrink = string.Equals(category, "Beverages", StringComparison.OrdinalIgnoreCase);
        string api = isDrink ? CocktailDbApi : MealDbApi;
        var words = name
            .Split([' ', '-', ',', '&', '/'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(w => w.Length >= 3 && !IgnoredWords.Contains(w))
            .ToList();

        // Adds pictures until there are enough, and tells the caller whether to keep searching
        bool Add(IEnumerable<FoodImage> images)
        {
            foreach (var image in images)
            {
                if (found.Count >= max) break;
                if (found.All(f => f.ImageUrl != image.ImageUrl)) found.Add(image);
            }
            return found.Count < max;
        }

        // 1. The dish/drink by its full name, exact title matches first.
        //    Also without spaces, since the APIs write e.g. "Cheesecake" where menus write "Cheese Cake".
        var byName = await GetListAsync($"{api}search.php?s={Uri.EscapeDataString(name)}", isDrink, ct);
        string compactName = string.Concat(name.Where(c => !char.IsWhiteSpace(c)));
        if (compactName != name)
        {
            byName = [.. byName, .. await GetListAsync($"{api}search.php?s={Uri.EscapeDataString(compactName)}", isDrink, ct)];
        }
        bool IsExact(FoodImage image) =>
            string.Equals(image.Title, name, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(image.Title, compactName, StringComparison.OrdinalIgnoreCase);
        if (!Add(byName.Where(IsExact))) return found;

        // 2. A picture of the ingredient itself (e.g. "Tea", "Orange Juice").
        //    Drinks prefer it over loose matches, which are mostly cocktails ("Kurant Tea")
        var ingredientImages = await GetIngredientImagesAsync(name, words, isDrink, ct);
        if (isDrink && !Add(ingredientImages)) return found;

        // 3. The rest of the full name matches, then dishes/drinks named after each word
        if (!Add(byName)) return found;
        foreach (var word in words)
        {
            if (!Add(await GetListAsync($"{api}search.php?s={Uri.EscapeDataString(word)}", isDrink, ct))) return found;
        }
        if (!isDrink && !Add(ingredientImages)) return found;

        // 4. Dishes/drinks that are made with those ingredients
        foreach (var word in words)
        {
            if (!Add(await GetListAsync($"{api}filter.php?i={Uri.EscapeDataString(word)}", isDrink, ct))) return found;
        }

        // 5. Anything from the same category
        if (isDrink)
        {
            Add(await GetListAsync($"{CocktailDbApi}filter.php?c={Uri.EscapeDataString("Soft Drink")}", true, ct));
        }
        else if (category is not null && CategoryFallbacks.TryGetValue(category, out var mealDbCategory))
        {
            Add(await GetListAsync($"{MealDbApi}filter.php?c={Uri.EscapeDataString(mealDbCategory)}", false, ct));
        }
        return found;
    }

    /// <summary>
    /// Finds the single best picture for a meal.
    /// </summary>
    /// <param name="name">The meal name.</param>
    /// <param name="category">The menu category of the meal.</param>
    /// <param name="ct">A cancellation token.</param>
    /// <returns>The picture url, or null when nothing was found.</returns>
    public async Task<string?> FindBestAsync(string name, string? category, CancellationToken ct = default)
    {
        var images = await SearchAsync(name, category, 1, ct);
        return images.FirstOrDefault()?.ImageUrl;
    }

    /// <summary>
    /// Looks up and saves a picture for every meal in <paramref name="meals"/> that has none yet.
    /// </summary>
    /// <param name="collection">The meals collection to save the found urls in.</param>
    /// <param name="meals">The meals that were read from <paramref name="collection"/>; updated in place.</param>
    /// <param name="ct">A cancellation token.</param>
    /// <remarks>Used so meals that were added before pictures existed get one the first time the menu is read.</remarks>
    public async Task FillMissingImagesAsync(IMongoCollection<Meal> collection, IEnumerable<Meal> meals, CancellationToken ct = default)
    {
        var missing = meals.Where(m => string.IsNullOrWhiteSpace(m.ImageUrl) && m.MealId is not null).ToList();
        await Parallel.ForEachAsync(missing, new ParallelOptions { MaxDegreeOfParallelism = 4, CancellationToken = ct }, async (meal, token) =>
        {
            var url = await FindBestAsync(meal.MealName, meal.Category, token);
            if (url is null) return;
            meal.ImageUrl = url;
            await collection.UpdateOneAsync(m => m.MealId == meal.MealId,
                Builders<Meal>.Update.Set(m => m.ImageUrl, url), cancellationToken: token);
        });
    }

    /// <summary>
    /// Checks that a url given by a client is an absolute http(s) url, so random text is never saved as a picture.
    /// </summary>
    /// <param name="url">The url to check.</param>
    /// <returns>True when the url can be used as a picture source.</returns>
    public static bool IsValidImageUrl(string? url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp);

    /// <summary>
    /// Pictures of ingredients whose name is the meal name or one of its words.
    /// </summary>
    private async Task<IEnumerable<FoodImage>> GetIngredientImagesAsync(string name, List<string> words, bool isDrink, CancellationToken ct)
    {
        var mealIngredients = isDrink ? [] : await GetMealIngredientNamesAsync(ct);
        var images = new List<FoodImage>();
        foreach (var candidate in words.Prepend(name).Distinct(StringComparer.OrdinalIgnoreCase))
        {
            var match = isDrink
                ? await FindDrinkIngredientAsync(candidate, ct)
                : mealIngredients.FirstOrDefault(i =>
                    string.Equals(i, candidate, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(i, candidate.TrimEnd('s'), StringComparison.OrdinalIgnoreCase));
            if (match is null) continue;
            var escaped = Uri.EscapeDataString(match);
            images.Add(isDrink
                ? new FoodImage(match, $"https://www.thecocktaildb.com/images/ingredients/{escaped}-Medium.png", CocktailDb)
                : new FoodImage(match, $"https://www.themealdb.com/images/ingredients/{escaped}-medium.png", MealDb));
        }
        return images;
    }

    /// <summary>
    /// The names of all ingredients TheMealDB has pictures of.
    /// </summary>
    private async Task<List<string>> GetMealIngredientNamesAsync(CancellationToken ct) =>
        await GetCachedAsync($"{MealDbApi}list.php?i=list", root =>
            Items(root, false)
                .Select(item => GetString(item, "strIngredient"))
                .OfType<string>()
                .ToList(), ct) ?? [];

    /// <summary>
    /// The TheCocktailDB ingredient named <paramref name="name"/>, or null.
    /// Looked up one by one because the free ingredient list of TheCocktailDB is cut at 100 entries.
    /// </summary>
    private async Task<string?> FindDrinkIngredientAsync(string name, CancellationToken ct)
    {
        var found = await GetCachedAsync($"{CocktailDbApi}search.php?i={Uri.EscapeDataString(name)}", root =>
            (root.TryGetProperty("ingredients", out var items) && items.ValueKind == JsonValueKind.Array
                ? items.EnumerateArray().Select(item => GetString(item, "strIngredient")).OfType<string>()
                : []).ToList(), ct);
        return found?.FirstOrDefault(i => string.Equals(i, name, StringComparison.OrdinalIgnoreCase));
    }

    /// <summary>
    /// Reads a list of dishes or drinks (search.php / filter.php) as pictures.
    /// </summary>
    private async Task<List<FoodImage>> GetListAsync(string url, bool isDrink, CancellationToken ct)
    {
        string titleProperty = isDrink ? "strDrink" : "strMeal";
        string thumbProperty = isDrink ? "strDrinkThumb" : "strMealThumb";
        string source = isDrink ? CocktailDb : MealDb;
        return await GetCachedAsync(url, root =>
            Items(root, isDrink)
                .Select(item => (Title: GetString(item, titleProperty), Thumb: GetString(item, thumbProperty)))
                .Where(x => x.Title is not null && IsValidImageUrl(x.Thumb))
                .Select(x => new FoodImage(x.Title!, x.Thumb!, source))
                .ToList(), ct) ?? [];
    }

    /// <summary>
    /// Downloads <paramref name="url"/>, parses it with <paramref name="parse"/> and caches the result.
    /// Failures are logged, cached for a short time and returned as null so a broken API never breaks the menu.
    /// </summary>
    private async Task<T?> GetCachedAsync<T>(string url, Func<JsonElement, T> parse, CancellationToken ct) where T : class
    {
        if (_cache.TryGetValue(url, out T? cached)) return cached;
        try
        {
            using var response = await _http.GetAsync(url, ct);
            response.EnsureSuccessStatusCode();
            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var document = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
            var result = parse(document.RootElement);
            _cache.Set(url, result, CacheTime);
            return result;
        }
        catch (Exception e) when (e is HttpRequestException or JsonException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            _logger.LogWarning(e, "Food picture API request failed: {Url}", url);
            _cache.Set<T?>(url, null, FailedCacheTime);
            return null;
        }
    }

    /// <summary>
    /// The items of a TheMealDB ("meals") or TheCocktailDB ("drinks") response; the APIs return null instead of an empty array.
    /// </summary>
    private static IEnumerable<JsonElement> Items(JsonElement root, bool isDrink) =>
        root.TryGetProperty(isDrink ? "drinks" : "meals", out var items) && items.ValueKind == JsonValueKind.Array
            ? items.EnumerateArray()
            : [];

    private static string? GetString(JsonElement item, string property) =>
        item.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
}
