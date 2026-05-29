const mysql = require('mysql2/promise');
require('dotenv').config();

const args = process.argv.slice(2);
if (args.length < 1) {
    console.error('Usage: node concurrent_reject.js <student_id>');
    process.exit(1);
}

const student_id = args[0];

function log(admin, msg) {
    const time = new Date().toISOString();
    console.log(`[${time}] [Admin ${admin}] ${msg}`);
}

async function runAdmin(adminId) {
    let connection;
    try {
        log(adminId, 'connection opened');
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        log(adminId, 'BEGIN');
        await connection.query('BEGIN');

        log(adminId, `SELECT FOR UPDATE issued for Student ${student_id}`);
        // Pessimistic Row Lock targeting the student's active waitlist entry
        // This lock strictly guarantees only one Admin can touch this row at once.
        const [waitlist] = await connection.execute(
            `SELECT * FROM WAITLIST WHERE student_id = ? AND status = 'Waiting' FOR UPDATE`,
            [student_id]
        );

        // If another transaction already won the lock and changed the status, the array length is 0.
        if (waitlist.length === 0) {
            throw new Error(`Student ID ${student_id} is not currently actively 'Waiting' on any waitlist (Target state already updated!).`);
        }

        log(adminId, 'SLEEP started');
        await connection.query('SELECT SLEEP(2)');
        log(adminId, 'SLEEP done');

        log(adminId, 'UPDATE/DELETE attempted');
        
        // Exact API Match logic
        await connection.execute(
            `UPDATE WAITLIST SET status = 'Removed' WHERE student_id = ? AND status = 'Waiting'`,
            [student_id]
        );

        // Reject pending application dependency
        await connection.execute(
            `UPDATE APPLICATION SET application_status = 'Rejected' WHERE student_id = ? AND application_status = 'Pending'`,
            [student_id]
        );

        log(adminId, 'COMMIT');
        await connection.query('COMMIT');
        log(adminId, 'final result: Success! Student completely rejected/removed.');

    } catch (error) {
        log(adminId, 'ROLLBACK');
        if (connection) await connection.query('ROLLBACK');
        log(adminId, `final result: Failed - ${error.message}`);
    } finally {
        if (connection) {
            await connection.end();
            log(adminId, 'connection closed');
        }
    }
}

async function main() {
    console.log(`Starting concurrency race condition test (Rejection)...`);
    console.log(`Target: Student ID [${student_id}]`);
    console.log('----------------------------------------------------');
    
    // Fire both admins consecutively via parallel threads
    await Promise.allSettled([runAdmin(1), runAdmin(2)]);
    
    console.log('----------------------------------------------------');
    console.log('Concurrency test finished.');
}

main();
