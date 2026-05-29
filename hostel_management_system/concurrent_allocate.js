const mysql = require('mysql2/promise');
require('dotenv').config();

const args = process.argv.slice(2);
if (args.length < 2) {
    console.error('Usage: node concurrent_allocate.js <student_id> <room_no>');
    process.exit(1);
}

const student_id = args[0];
const room_no = args[1];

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

        log(adminId, `SELECT FOR UPDATE issued`);
        // Lock the room row precisely
        const [room] = await connection.execute(
            'SELECT room_id FROM ROOM WHERE room_no = ? FOR UPDATE',
            [room_no]
        );

        if (room.length === 0) {
            throw new Error(`Room No ${room_no} not found`);
        }
        const room_id = room[0].room_id;

        // Optionally lock the student or allotment history to reflect broad table locking
        await connection.execute('SELECT student_id FROM STUDENT WHERE student_id = ? FOR UPDATE', [student_id]);

        log(adminId, 'SLEEP started');
        await connection.query('SELECT SLEEP(2)');
        log(adminId, 'SLEEP done');

        log(adminId, 'INSERT attempted');
        // Let trigger validate rules
        const allotment_id = Math.floor(Math.random() * 100000);
        await connection.execute(
            `INSERT INTO ALLOTMENT (allotment_id, allotment_date, allotment_status, room_id, student_id)
             VALUES (?, CURDATE(), 'Allotted', ?, ?)`,
            [allotment_id, room_id, student_id]
        );

        // Required Cleanup mirroring proper Application Logic
        await connection.execute(`UPDATE APPLICATION SET application_status = 'Approved' WHERE student_id = ?`, [student_id]);
        await connection.execute(`UPDATE WAITLIST SET status = 'Promoted' WHERE student_id = ? AND status = 'Waiting'`, [student_id]);

        log(adminId, 'COMMIT');
        await connection.execute('COMMIT');
        log(adminId, 'final result: Success! Room allocated.');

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
    console.log(`Starting concurrency race condition test...`);
    console.log(`Target: Student ID [${student_id}] -> Room No [${room_no}]`);
    console.log('----------------------------------------------------');
    
    // Fire both off concurrently
    await Promise.allSettled([runAdmin(1), runAdmin(2)]);
    
    console.log('----------------------------------------------------');
    console.log('Concurrency test finished.');
}

main();
