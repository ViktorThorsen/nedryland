var builder = WebApplication.CreateBuilder(args);

// 1. Lägg till CORS (Nödvändigt för att React ska kunna prata med .NET)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll",
        policy => policy
            .AllowAnyOrigin()  // Tillåter anrop från alla (inkl. din React-app)
            .AllowAnyMethod()  // Tillåter GET, POST, PUT, etc.
            .AllowAnyHeader());
});

var app = builder.Build();

// 2. Aktivera CORS
app.UseCors("AllowAll");

// 3. Din fejk-databas (En lista i minnet)
var users = new List<User>
{
    new User(1, "Admin", "SuperSecretAdminPassword"),
    new User(2, "Viktor", "MyPassword123"),
    new User(3, "Bror", "Password2024")
};

// 4. Endpoint: Hämta lista på alla användare
app.MapGet("/users", () => users);

// 5. Endpoint: Hämta en specifik användare via ID
// (Detta är perfekt för att öva IDOR - testa byt ID i URL:en!)
app.MapGet("/users/{id}", (int id) =>
{
    var user = users.FirstOrDefault(u => u.Id == id);
    return user is not null ? Results.Ok(user) : Results.NotFound("User not found");
});

app.Run();

// Din datamodell
record User(int Id, string Username, string SecretData);