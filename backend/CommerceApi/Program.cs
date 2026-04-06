using System.Text;
using CommerceApi.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Stripe;

var builder = WebApplication.CreateBuilder(args);

// ── Database ─────────────────────────────────────────────
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// ── JWT Authentication ────────────────────────────────────
var jwtSecret  = builder.Configuration["Jwt:Secret"]!;
var jwtIssuer  = builder.Configuration["Jwt:Issuer"]!;
var jwtAudience = builder.Configuration["Jwt:Audience"]!;

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            // Laravel's jwt-auth doesn't embed iss/aud by default — skip those checks
            ValidateIssuer   = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ClockSkew        = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();

// ── CORS ──────────────────────────────────────────────────
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:5173"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactPolicy", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials());
});

// ── Stripe ────────────────────────────────────────────────
StripeConfiguration.ApiKey = builder.Configuration["Stripe:SecretKey"];

// ── HttpClient (for calling Laravel internal webhook) ─────
builder.Services.AddHttpClient("Laravel", client =>
{
    client.BaseAddress = new Uri(builder.Configuration["LaravelUrl"]!);
    client.DefaultRequestHeaders.Add(
        "X-Internal-Secret",
        builder.Configuration["InternalSecret"]);
});

// ── Controllers + Swagger ─────────────────────────────────
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ── Config for controllers ────────────────────────────────
builder.Services.AddSingleton(builder.Configuration);

var app = builder.Build();

// ── Auto-create DB + tables on startup (like Spring Boot ddl-auto=create) ──
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

    // Creates the database if it doesn't exist, then creates all tables
    // based on the DbSet<> models — no manual SQL needed.
    db.Database.EnsureCreated();

    // ── Seed a demo product if the table is empty ──────────────
    if (!db.Products.Any())
    {
        db.Products.AddRange(
            new CommerceApi.Models.Product
            {
                Name        = "Wireless Noise-Cancelling Headphones",
                Sku         = "WNC-HEADPHONES-001",
                Description = "Premium over-ear headphones with 30-hour battery life and active noise cancellation.",
                Price       = 149.99m,
                Stock       = 50,
                ImageUrl    = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
                IsActive    = true,
                CreatedAt   = DateTime.UtcNow,
            },
            new CommerceApi.Models.Product
            {
                Name        = "Mechanical Gaming Keyboard",
                Sku         = "MECH-KB-RGB-002",
                Description = "TKL mechanical keyboard with per-key RGB lighting and tactile blue switches.",
                Price       = 89.99m,
                Stock       = 35,
                ImageUrl    = "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400",
                IsActive    = true,
                CreatedAt   = DateTime.UtcNow,
            },
            new CommerceApi.Models.Product
            {
                Name        = "4K USB-C Hub",
                Sku         = "USB-HUB-4K-003",
                Description = "7-in-1 USB-C hub with 4K HDMI, 100W PD, and 3 USB-A ports.",
                Price       = 49.99m,
                Stock       = 100,
                ImageUrl    = "https://images.unsplash.com/photo-1625723044792-44de16ccb4e9?w=400",
                IsActive    = true,
                CreatedAt   = DateTime.UtcNow,
            }
        );
        db.SaveChanges();
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("ReactPolicy");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
