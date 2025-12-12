const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');

const dbPath = path.resolve(__dirname, 'data', 'database_system.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database ' + dbPath + ': ' + err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initDb();
    }
});

function initDb() {
    db.serialize(() => {
        // Create Users Table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT,
            email TEXT UNIQUE,
            password TEXT,
            role TEXT
        )`);

        // Create Tickets Table
        db.run(`CREATE TABLE IF NOT EXISTS tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            description TEXT,
            status TEXT DEFAULT 'abierto',
            userId INTEGER,
            FOREIGN KEY(userId) REFERENCES users(id)
        )`);

        // Create Comments Table
        db.run(`CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticketId INTEGER,
            userId INTEGER,
            content TEXT,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(ticketId) REFERENCES tickets(id),
            FOREIGN KEY(userId) REFERENCES users(id)
        )`);

        // Seed default users if they don't exist
        db.get("SELECT count(*) as count FROM users", [], (err, row) => {
            if (err) return console.error(err.message);
            if (row.count === 0) {
                console.log("Seeding default users...");
                const saltRounds = 10;
                const adminPass = bcrypt.hashSync('admin123', saltRounds);
                const userPass = bcrypt.hashSync('user123', saltRounds);

                const insert = db.prepare("INSERT INTO users (username, email, password, role) VALUES (?,?,?,?)");
                insert.run("AdminRoot", "admin@test.com", adminPass, "soporte");
                insert.run("User01", "user@test.com", userPass, "usuario");
                insert.finalize();
                console.log("Users seeded: admin@test.com / user@test.com");
            }
        });
    });
}

module.exports = db;
