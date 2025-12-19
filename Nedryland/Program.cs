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

app.MapPost("/contact", async () =>
{
    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    var sql = "SELECT username FROM users WHERE role = 'sysop' ORDER BY RANDOM() LIMIT 1";
    using var cmd = new NpgsqlCommand(sql, conn);
    
    var username = await cmd.ExecuteScalarAsync() as string;

    if (username != null)
    {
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

app.MapPost("/login", async (LoginRequest req) =>
{
    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    // Vi hämtar ID också!
    var sqlCheckUser = "SELECT id, password, role FROM users WHERE username = @u";
    using var cmd = new NpgsqlCommand(sqlCheckUser, conn);
    cmd.Parameters.AddWithValue("u", req.Username);

    using var reader = await cmd.ExecuteReaderAsync();
    
    if (await reader.ReadAsync())
    {
        var id = reader.GetInt32(0);      // <--- Hämta ID
        var storedPass = reader.GetString(1);
        var role = reader.GetString(2);

        if (storedPass == req.Password)
        {
            // Skicka med ID till generatorn
            var token = GenerateJwt(id, req.Username, role, keyBytes);
            return Results.Ok(new { token, role });
        }
        else
        {
            return Results.Json(new { error = "Wrong password" }, statusCode: 401);
        }
    }

    return Results.Json(new { error = "User not found" }, statusCode: 404);
});

app.MapPost("/simulate-admin-token", async (ClaimsPrincipal user) =>
{
    // 1. Säkerhetskoll: Bara Sysop får fuska!
    var userRole = user.FindFirst(ClaimTypes.Role)?.Value;
    if (userRole != "sysop") return Results.Unauthorized();

    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    // 2. Hämta Admin-användaren (Nedry) direkt från DB
    // Vi behöver inte kolla lösenord, för vi litar på Sysop här.
    var sql = "SELECT id, username, role FROM users WHERE role = 'admin' LIMIT 1";
    using var cmd = new NpgsqlCommand(sql, conn);
    
    using var reader = await cmd.ExecuteReaderAsync();
    if (await reader.ReadAsync())
    {
        var id = reader.GetInt32(0);
        var username = reader.GetString(1);
        var role = reader.GetString(2);

        // 3. Skapa en ÄKTA token åt Admin
        var token = GenerateJwt(id, username, role, keyBytes);
        
        return Results.Ok(new { token });
    }

    return Results.NotFound(new { error = "Admin not found" });
});

app.MapGet("/messages", async (ClaimsPrincipal user) =>
{
    var userIdClaim = user.FindFirst("id")?.Value;
    var userRole = user.FindFirst(ClaimTypes.Role)?.Value; 
    
    if (userIdClaim == null) return Results.Unauthorized();
    
    int userId = int.Parse(userIdClaim);

    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    string sql;

    if (userRole == "admin" || userRole == "sysop")
    {
        sql = @"SELECT m.content, u.username 
                FROM messages m 
                JOIN users u ON m.user_id = u.id 
                ORDER BY m.created_at DESC";
    }
    else
    {
        sql = @"SELECT m.content, u.username 
                FROM messages m 
                JOIN users u ON m.user_id = u.id 
                WHERE u.id = @uid 
                ORDER BY m.created_at DESC";
    }

    using var cmd = new NpgsqlCommand(sql, conn);
    cmd.Parameters.AddWithValue("uid", userId);

    var list = new List<object>();
    using var reader = await cmd.ExecuteReaderAsync();
    while (await reader.ReadAsync())
    {
        list.Add(new { 
            message = reader.GetString(0), 
            author = reader.GetString(1) 
        });
    }
    
    return Results.Ok(list);
});

app.MapGet("/practicehelp/{step}", async (int step, ClaimsPrincipal user) =>
{
   // 1. Kolla roll. Om ingen är inloggad, anta rollen 'all'
   var userRole = user.FindFirst(ClaimTypes.Role)?.Value ?? "all"; 
   
   using var conn = new NpgsqlConnection(connString);
   await conn.OpenAsync();

   // 2. SQL: Hämta hint för rätt steg OCH rätt roll (eller 'all')
   // Vi använder OR för att en inloggad sysop ska kunna se tips för steg 1 också om hen vill.
   var sql = @"SELECT hint_text FROM hints 
               WHERE step_id = @s 
               AND (role = @r OR role = 'all') 
               LIMIT 1";

   using var cmd = new NpgsqlCommand(sql, conn);
   cmd.Parameters.AddWithValue("s", step);
   cmd.Parameters.AddWithValue("r", userRole); // Skickar in 'sysop', 'admin' eller 'all'

   var hint = await cmd.ExecuteScalarAsync() as string;

   if (hint != null)
   {
       return Results.Ok(new { hint });
   }
   
   return Results.NotFound(new { error = "No hint found for this step." });
});

app.MapPost("/messages", async (RequestPayload req, HttpContext ctx) => 
{
    // Hämta ID direkt från Claims! (Vi sparade det som "id" i steg 1)
    var userIdClaim = ctx.User.FindFirst("id")?.Value;

    if (userIdClaim == null) return Results.Unauthorized();
    
    // Konvertera strängen "42" till int 42
    var userId = int.Parse(userIdClaim); 

    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();

    // Titta så kort och snygg koden blev! Ingen SELECT behövs först.
    var insertSql = "INSERT INTO messages (user_id, content) VALUES (@uid, @m)";
    using var insertCmd = new NpgsqlCommand(insertSql, conn);
    insertCmd.Parameters.AddWithValue("uid", userId);
    insertCmd.Parameters.AddWithValue("m", req.Message);
    
    await insertCmd.ExecuteNonQueryAsync();
    return Results.Ok();
});

app.MapDelete("/messages", async (HttpContext ctx) =>
{
    var userIdClaim = ctx.User.FindFirst("id")?.Value;
    if (userIdClaim == null) return Results.Unauthorized();
    var userId = int.Parse(userIdClaim);

    using var conn = new NpgsqlConnection(connString);
    await conn.OpenAsync();  

    // Vi litar på ID:t från token, så vi tar bort direkt
    var deleteSql = "DELETE FROM messages WHERE user_id = @uid";
    using var delCmd = new NpgsqlCommand(deleteSql, conn);
    delCmd.Parameters.AddWithValue("uid", userId);

    var rows = await delCmd.ExecuteNonQueryAsync();
    return Results.Ok(new { message = $"Deleted {rows} messages." });
});

app.Run("https://localhost:7001");

// --- HELPER ---
string GenerateJwt(int userId, string u, string r, byte[] k) // <--- Ny parameter: int userId
{
    var h = new JwtSecurityTokenHandler();
    var d = new SecurityTokenDescriptor {
        Subject = new ClaimsIdentity(new[] { 
            new Claim(ClaimTypes.Name, u),
            new Claim(ClaimTypes.Role, r),
            new Claim("id", userId.ToString()) // <--- HÄR BAKAR VI IN ID:t!
        }),
        Expires = DateTime.UtcNow.AddHours(2),
        SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(k), SecurityAlgorithms.HmacSha256Signature)
    };
    return h.WriteToken(h.CreateToken(d));
}

record LoginRequest(string Username, string Password);
record RequestPayload(string Message);