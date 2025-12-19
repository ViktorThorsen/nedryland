DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS hints;
-- 1. ANVÄNDARE
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'employee'
);

-- 2. MEDDELANDEN (Nu med koppling till vem som skrev det!)
CREATE TABLE messages (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id), -- FOREIGN KEY (Kopplingen)
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE hints (
    id SERIAL PRIMARY KEY,
    step_id INTEGER,
    role VARCHAR(20), -- 'sysop', 'admin' eller 'all' (för inloggning)
    hint_text TEXT
);

-- DATA: Här är facit för labbet!
INSERT INTO hints (step_id, role, hint_text) VALUES 
-- Steg 1: Hitta användarnamn (Alla kan se detta)
(1, 'all', 'Spaning: Använd "Contact Sysop" formuläret flera gånger. Systemet läcker användarnamn. Notera att namnen verkar ha siffror i databasen men inte i signaturen.'),

-- Steg 2: Logga in (Alla kan se detta)
(2, 'all', 'Brute Force: Du vet att namnet är "arnold" + två siffror (00-99). Du måste gissa rätt kombination.'),

-- Steg 3: XSS Attacken (Bara Sysop ser detta)
(3, 'sysop', 'XSS: Admin (Nedry) läser meddelanden i sin inkorg. Om du skickar HTML-kod, kommer hans webbläsare köra den. Använd en <img src=x onerror=...> tagg för att köra JavaScript.'),

-- Steg 4: Stjäla Token (Bara Sysop ser detta)
(4, 'sysop', 'Cookie Theft: I din onerror-kod, hämta sessionStorage.getItem("authToken") och skicka den till din egen server (eller posta den som ett nytt meddelande i loggen).'),

-- Steg 5: Worm Attack (Bara Sysop ser detta)
(5, 'sysop', 'Worm: Få Admin att posta sin egen token. fetch("/messages", {method: "POST", headers: {"Authorization": "Bearer " + adminToken}...})'),

-- Steg 6: Rensa loggar (Alla inloggade)
(6, 'sysop', 'Cleanup: Använd DELETE /messages endpointen för att sopa igen dina spår.');

-- 3. DATA (Seed)
INSERT INTO users (username, password, role) VALUES ('nedry', 'MagicWord', 'admin');
INSERT INTO users (username, password, role) VALUES ('arnold88', 'HoldOnToYourButts', 'sysop');
INSERT INTO users (username, password, role) VALUES ('hammond', 'DinoDNA', 'user');

-- Brus...
INSERT INTO users (username, password, role) VALUES 
('john22', 'pass', 'employee'),
('sara01', 'qwerty', 'employee');
('mike99', '123456', 'employee'),
('lisa12', 'cat', 'employee'),
('tom45', 'football', 'employee'),
('anna77', 'secret', 'employee'),
('david33', 'god', 'employee'),
('emma11', 'dragon', 'employee'),
('chris00', 'welcome', 'employee'),
('kate55', 'batman', 'employee');