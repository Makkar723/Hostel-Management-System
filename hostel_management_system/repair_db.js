const mysql = require('mysql2/promise');
require('dotenv').config();

async function fix() {
    try {
        const c = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Dropping impossible trigger...');
        await c.query('DROP TRIGGER IF EXISTS promote_waitlist');
        
        console.log('Fixing corrupted waitlist statuses...');
        await c.query(`
            UPDATE WAITLIST w
            JOIN ALLOTMENT a ON w.student_id = a.student_id
            SET w.status = 'Promoted'
            WHERE a.allotment_status = 'Allotted' AND w.status = 'Waiting'
        `);

        console.log('Fixing corrupted application statuses...');
        await c.query(`
            UPDATE APPLICATION a
            JOIN ALLOTMENT al ON a.student_id = al.student_id
            SET a.application_status = 'Approved'
            WHERE al.allotment_status = 'Allotted' AND a.application_status = 'Pending'
        `);
        
        console.log('Done!');
        await c.end();
    } catch (e) {
        console.error(e);
    }
}
fix();
