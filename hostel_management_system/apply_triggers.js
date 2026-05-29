const fs = require('fs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            multipleStatements: true
        });

        console.log('Connected to the database. Applying triggers...');
        
        const sql = fs.readFileSync('triggers.sql', 'utf8');
        await connection.query(sql);
        
        console.log('Triggers applied successfully!');
        await connection.end();
    } catch (err) {
        console.error('Error applying triggers:', err.message);
        process.exit(1);
    }
}

run();
