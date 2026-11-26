using Server.DB;
using Server.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Server.Controllers;
using MongoDB.Driver;
using Server.Security;
using Swashbuckle.AspNetCore.SwaggerGen;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container
//Enabling Controllers and adding NewtonsoftJson for json formatting
builder.Services.AddControllers().AddNewtonsoftJson();
//Enable the app to see the controllers
builder.Services.AddEndpointsApiExplorer();
//Adding UI to test controllers when running the server
builder.Services.AddSwaggerGen();
//Adding SignalR for real-time communication
builder.Services.AddSignalR();

// MongoDB Dependency Injection
builder.Services.AddSingleton<IMongoClient>(sp =>
{
    var configuration = sp.GetRequiredService<IConfiguration>();
    var connectionString = configuration.GetValue<string>("DB:ConnectionString");
    return new MongoClient(connectionString);
});
//Adding the MongoDBWrapper to the services
builder.Services.AddScoped<MongoDBWrapper>();
//Adding the sockets to the services
builder.Services.AddScoped<SocketService>();
// Controller Injection
builder.Services.AddScoped<UserController>();
builder.Services.AddScoped<OwnerController>();
builder.Services.AddScoped<WaiterController>();
//Email Service Injection
builder.Services.AddScoped<EmailService>();
//Security Manager Injection
builder.Services.AddScoped<SecurityManager>();
//Food picture APIs (TheMealDB / TheCocktailDB) with an in-memory cache of their answers
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient<FoodImageService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(8);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("ResturantServer/1.0");
});
//Authentication Service
builder.Services.AddSingleton<IHttpContextAccessor, HttpContextAccessor>();
//CORS: lets the app run in a browser (Expo web) and reach the server from another origin.
//Phones don't need it. Only the websites listed in appsettings.json (Cors:AllowedOrigins) are allowed;
//credentials are allowed because SignalR's browser client sends them.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
{
    options.AddPolicy("AppClients", policy => policy
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials()
        //The login token is sent in this header; browsers hide custom response headers unless exposed
        .WithExposedHeaders("X-Auth-Token"));
});

// JWT Authentication Configuration
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = false,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"] ?? string.Empty)
        )
    };
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            if (context.Request.Headers.ContainsKey("X-Auth-Token".ToLower()))
            {
                context.Token = context.Request.Headers["X-Auth-Token".ToLower()];
            }
            else if (context.Request.Headers.ContainsKey("X-Auth-Token"))
            {
                context.Token = context.Request.Headers["X-Auth-Token"];
            }
            return Task.CompletedTask;
        }
    };
});



//using a url available on the entire network IE if you're on a router called "router" 
// you can access the server from any device on the network
builder.WebHost.UseUrls("http://0.0.0.0:5256");

//Building the app with the services
var app = builder.Build();

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    //Using swagger functionality
    app.UseSwagger();
    //Using swagger UI
    app.UseSwaggerUI();
}
//Enabling access to the hub through a "/hub" endpoint
app.MapHub<SocketService>("hub");
app.UseHttpsRedirection();
//Enabling routing
app.UseRouting();
//Enabling CORS (after routing so it also covers the hub and the controllers)
app.UseCors("AppClients");
//Enabling authentication and authorization
app.UseAuthentication();
app.UseAuthorization();
//Enabling the controllers
app.MapControllers();         // CORS Middleware
// API Endpoints
app.MapGet("/weatherforecast", () =>
{
    var summaries = new[]
    {
        "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
    };

    var forecast = Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast(
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-20, 55),
            summaries[Random.Shared.Next(summaries.Length)]
        ))
        .ToArray();
    return forecast;
});



app.MapControllers(); // Map API Controllers


app.Run();

// Record for Weather Forecast
record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}
