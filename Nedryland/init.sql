DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL, -- Klartext för att göra labbet genomförbart
    role VARCHAR(20) DEFAULT 'user'
);

-- Admin
INSERT INTO users (username, password, role) 
VALUES ('Nedry', 'MagicWord', 'admin');

-- Vanlig user
INSERT INTO users (username, password, role) 
VALUES ('Hammond', 'DinoDNA', 'user');