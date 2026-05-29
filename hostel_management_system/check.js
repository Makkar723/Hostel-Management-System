const mysql = require('mysql2/promise');
require('dotenv').config();
async function check() {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });
  const [triggers] = await c.query('SHOW TRIGGERS');
  console.log("TRIGGERS:", triggers);
  
  const [cols] = await c.query('DESCRIBE APPLICATION');
  console.log("APPLICATION:", cols);
  
  const [cols2] = await c.query('DESCRIBE WAITLIST');
  console.log("WAITLIST:", cols2);

  process.exit(0);
}
check();
