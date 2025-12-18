using System.Text;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Npgsql;
using DotNetEnv; // <--- VIKTIGT: Denna behövs!

// 1. Ladda miljövariabler från .env filen
Env.Load();

var builder = WebApplication.CreateBuilder(args);

// --- DB CONNECTION STRING (Dynamisk) ---
var dbHost = Environment.GetEnvironmentVariable("DB_HOST");
var dbPort = Environment.GetEnvironmentVariable("DB_PORT");
var dbUser = Environment.GetEnvironmentVariable("DB_USER");
var dbPass = Environment.GetEnvironmentVariable("DB_PASS");
var dbName = Environment.GetEnvironmentVariable("DB_NAME");

var connString = $"Host={dbHost};Port={dbPort};Username={dbUser};Password={dbPass};Database={dbName}";

// --- JWT SECRET (Dynamisk) ---
var secretKey = Environment.GetEnvironmentVariable("JWT_SECRET");
var keyBytes = Encoding.UTF8.GetBytes(secretKey);

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(keyBytes),
            ValidateIssuer = false, ValidateAudience = false, ValidateLifetime = true
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddCors(o => o.AddPolicy("AllowAll", p => p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));

var app = builder.Build();
app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();

// --- ENDPOINTS ---

// 1. LEAK ENDPOINT (Hämta random user från DB)
app.MapPost("/contact", async () =>
{
    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    // Hämta en slumpmässig användare (PostgreSQL specifikt: ORDER BY RANDOM())
    var sql = "SELECT username FROM users WHERE role = 'sysop' ORDER BY RANDOM() LIMIT 1";
    using var cmd = new NpgsqlCommand(sql, conn);
    
    var username = await cmd.ExecuteScalarAsync() as string;

    if (username != null)
    {
        // LOGIK: Ta bort siffror (john22 -> john) för att skapa läckan
        var cleanName = Regex.Replace(username, @"[\d-]", ""); 
        var randomTicket = new Random().Next(1000, 9999);

        var responseMessage = $"COMMAND TRAFFIC CONTROL: Message received.\n" + 
                              $"Ticket #{randomTicket} created.\n" +
                              $"System is currently in LOCKDOWN mode.\n\n" +
                              $"/ {cleanName}"; // LÄCKAN!
        
        return Results.Ok(new { reply = responseMessage });
    }
    return Results.Problem("Database error");
});

// 2. LOGIN (Sårbar för User Enumeration)
app.MapPost("/login", async (LoginRequest req) =>
{
    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    // Steg 1: Kolla om användaren FINNS (utan att kolla lösenordet först)
    var sqlCheckUser = "SELECT password, role FROM users WHERE username = @u";
    using var cmd = new NpgsqlCommand(sqlCheckUser, conn);
    cmd.Parameters.AddWithValue("u", req.Username);

    using var reader = await cmd.ExecuteReaderAsync();
    
    if (await reader.ReadAsync())
    {
        // Användaren finns!
        var storedPass = reader.GetString(0);
        var role = reader.GetString(1);

        // Steg 2: Kolla lösenordet
        if (storedPass == req.Password)
        {
            var token = GenerateJwt(req.Username, role, keyBytes);
            return Results.Ok(new { token, role });
        }
        else
        {
            // SÅRBARHET: Vi berättar att användaren finns!
            return Results.Json(new { error = "Wrong password" }, statusCode: 401);
        }
    }

    // Användaren finns inte
    return Results.Json(new { error = "User not found" }, statusCode: 404);
});

// 3. SPARA XSS-MEDDELANDE (Säkert mot SQL-Injection, men sparar scriptet)
app.MapPost("/request-access", async (RequestPayload req) => {
    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    var sql = "INSERT INTO messages (content) VALUES (@m)";
    using var cmd = new NpgsqlCommand(sql, conn);
    cmd.Parameters.AddWithValue("m", req.Message);
    
    await cmd.ExecuteNonQueryAsync();
    return Results.Ok();
});

// 4. ADMIN LÄSER (Hämtar XSS-koden)
app.MapGet("/admin/messages", async () =>
{
    var list = new List<string>();
    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    var sql = "SELECT content FROM messages ORDER BY created_at DESC";
    using var cmd = new NpgsqlCommand(sql, conn);
    using var reader = await cmd.ExecuteReaderAsync();

    while (await reader.ReadAsync())
    {
        list.Add(reader.GetString(0));
    }
    return list;
});

app.Run("https://localhost:7001");

// --- HELPER ---
string GenerateJwt(string u, string r, byte[] k)
{
    var h = new JwtSecurityTokenHandler();
    var d = new SecurityTokenDescriptor {
        Subject = new ClaimsIdentity(new[] { new Claim(ClaimTypes.Name, u), new Claim("role", r) }),
        Expires = DateTime.UtcNow.AddHours(2),
        SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(k), SecurityAlgorithms.HmacSha256Signature)
    };
    return h.WriteToken(h.CreateToken(d));
}

record LoginRequest(string Username, string Password);
record RequestPayload(string Message);