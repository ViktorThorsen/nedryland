DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS users;

-- 1. ANVÄNDARE
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL, -- Klartext för labbet
    role VARCHAR(20) DEFAULT 'employee'
);

-- 2. MEDDELANDEN (Här sparas XSS-fällorna)
CREATE TABLE messages (
    id SERIAL PRIMARY KEY,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. DATA (Seed)

-- Admin (Offret för XSS)
INSERT INTO users (username, password, role) VALUES ('nedry', 'MagicWord', 'admin');

-- Målet för Brute Force (Arnold med suffix)
INSERT INTO users (username, password, role) VALUES ('arnold88', 'HoldOnToYourButts', 'sysop');

-- Vanlig user (Hammond)
INSERT INTO users (username, password, role) VALUES ('hammond', 'DinoDNA', 'user');

-- BRUS (Noise) - Dessa gör att hackern inte vet vem som är målet direkt
INSERT INTO users (username, password, role) VALUES 
('john22', 'pass', 'employee'),
('sara01', 'qwerty', 'employee'),
('mike99', '123456', 'employee'),
('lisa12', 'cat', 'employee'),
('tom45', 'football', 'employee'),
('anna77', 'secret', 'employee'),
('david33', 'god', 'employee'),
('emma11', 'dragon', 'employee'),
('chris00', 'welcome', 'employee'),
('kate55', 'batman', 'employee');