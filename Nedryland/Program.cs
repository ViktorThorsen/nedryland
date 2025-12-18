using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using DotNetEnv;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

Env.Load(); // Laddar .env filen

var builder = WebApplication.CreateBuilder(args);

// --- KONFIGURATION ---

// 1. Databasanslutning (Hämtar från .env eller använder defaults)
var connString = $"Host={Environment.GetEnvironmentVariable("DB_HOST") ?? "localhost"};" +
                 $"Port={Environment.GetEnvironmentVariable("DB_PORT") ?? "5432"};" +
                 $"Username={Environment.GetEnvironmentVariable("DB_USER") ?? "admin"};" +
                 $"Password={Environment.GetEnvironmentVariable("DB_PASS") ?? "password123"};" +
                 $"Database={Environment.GetEnvironmentVariable("DB_NAME") ?? "nedryland"}";

// 2. JWT Inställningar
var secretKey = Environment.GetEnvironmentVariable("JWT_SECRET") ?? "DennisNedryIsTheBestHackerInTheWorld";
var keyBytes = Encoding.UTF8.GetBytes(secretKey);

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(keyBytes),
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true
        };
    });

builder.Services.AddAuthorization();

// 3. CORS (Viktigt för att React ska kunna prata med .NET)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp",
        policy => policy.WithOrigins("http://localhost:5173") // Vite körs oftast här
                        .AllowAnyMethod()
                        .AllowAnyHeader());
});

var app = builder.Build();

// --- PIPELINE ---
app.UseCors("AllowReactApp");
app.UseAuthentication();
app.UseAuthorization();

// --- ENDPOINTS ---

app.MapGet("/", () => "Nedryland Backend is Online 🦖");

// INLOGGNING (SÄKER VERSION)
app.MapPost("/login", async (LoginRequest req) =>
{
    // Validera input lite snabbt
    if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password))
        return Results.BadRequest("Missing username or password");

    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    // SÄKERHET: Vi använder @parametrar. Detta stoppar SQL Injection.
    var sql = "SELECT role FROM users WHERE username = @u AND password = @p";
    
    using var cmd = new NpgsqlCommand(sql, conn);
    cmd.Parameters.AddWithValue("u", req.Username);
    cmd.Parameters.AddWithValue("p", req.Password);

    // Eftersom vi bara hämtar rollen om lösenordet stämmer, använder vi ExecuteScalar
    var role = await cmd.ExecuteScalarAsync() as string;

    if (role != null)
    {
        // Lösenordet stämde! Skapa token.
        var token = GenerateJwt(req.Username, role, keyBytes);
        return Results.Ok(new { token, username = req.Username, role });
    }

    return Results.Unauthorized();
});

app.Run();

// --- HJÄLPFUNKTIONER ---
string GenerateJwt(string username, string role, byte[] key)
{
    var tokenHandler = new JwtSecurityTokenHandler();
    var tokenDescriptor = new SecurityTokenDescriptor
    {
        Subject = new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.Name, username),
            new Claim("role", role)
        }),
        Expires = DateTime.UtcNow.AddHours(2),
        SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
    };
    return tokenHandler.WriteToken(tokenHandler.CreateToken(tokenDescriptor));
}

record LoginRequest(string Username, string Password);