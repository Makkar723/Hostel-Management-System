require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test DB connection
pool.getConnection()
    .then(connection => {
        console.log('Connected to MySQL database!');
        connection.release();
    })
    .catch(err => {
        console.error('Error connecting to MySQL:', err);
    });

// API Routes

// 1. POST /apply
app.post('/apply', async (req, res) => {
    let connection;
    try {
        const { student_id, priority } = req.body;
        connection = await pool.getConnection();

        await connection.query('BEGIN');

        // Generate random IDs
        const application_id = Math.floor(Math.random() * 100000);
        const waitlist_id = Math.floor(Math.random() * 100000);

        // 1a. Check if student is already actively allotted a room
        const [existingAllotment] = await connection.execute(`SELECT * FROM ALLOTMENT WHERE student_id = ? AND allotment_status = 'Allotted'`, [student_id]);
        if (existingAllotment.length > 0) {
            await connection.query('ROLLBACK');
            return res.status(400).json({ success: false, error: 'Student already has an active room allotment.' });
        }

        // 1b. Check if student already actively waitlisted to prevent duplicates
        const [existing] = await connection.execute(`SELECT * FROM WAITLIST WHERE student_id = ? AND status = 'Waiting'`, [student_id]);
        if (existing.length > 0) {
            await connection.query('ROLLBACK');
            return res.status(400).json({ success: false, error: 'Student is already on the waitlist.' });
        }

        // 2. Identify gender to auto-assign hostel waitlist
        const [studentInfo] = await connection.execute(`SELECT gender FROM STUDENT WHERE student_id = ?`, [student_id]);
        if (studentInfo.length === 0) {
            await connection.query('ROLLBACK');
            return res.status(400).json({ success: false, error: 'Student ID not found in database.' });
        }
        const gender = studentInfo[0].gender;

        // 3. Find a hostel matching their gender
        const [hostels] = await connection.execute(`SELECT hostel_id FROM HOSTEL WHERE category = ? ORDER BY hostel_id LIMIT 1`, [gender]);
        if (hostels.length === 0) {
            await connection.query('ROLLBACK');
            return res.status(400).json({ success: false, error: 'No hostel found matching student gender.' });
        }
        const hostel_id = hostels[0].hostel_id;

        // 4. Calculate next waitlist position for this hostel
        const [ws] = await connection.execute(`SELECT COALESCE(MAX(waitlist_position), 0) + 1 as next_pos FROM WAITLIST WHERE hostel_id = ? AND status = 'Waiting'`, [hostel_id]);
        const next_pos = ws[0].next_pos;

        // 5. Insert Application
        await connection.execute(
            `INSERT INTO APPLICATION (application_id, application_date, priority, application_status, student_id)
             VALUES (?, CURDATE(), ?, 'Pending', ?)`,
            [application_id, priority, student_id]
        );

        // 6. Insert Waitlist
        await connection.execute(
            `INSERT INTO WAITLIST (waitlist_id, waitlist_position, status, hostel_id, student_id)
             VALUES (?, ?, 'Waiting', ?, ?)`,
            [waitlist_id, next_pos, hostel_id, student_id]
        );

        await connection.query('COMMIT');
        res.json({ success: true, message: 'Application submitted & intelligently added to waitlist!' });
    } catch (error) {
        if (connection) await connection.query('ROLLBACK');
        console.error('Error in /apply:', error);
        res.status(500).json({ success: false, error: error.message || 'Internal Server Error' });
    } finally {
        if (connection) connection.release();
    }
});

// 2. POST /allocate
app.post('/allocate', async (req, res) => {
    let connection;
    try {
        const { student_id, room_no: requested_room_no } = req.body;
        connection = await pool.getConnection();

        let target_room_id = null;

        if (requested_room_no) {
            // User requested a specific room number, e.g. "A101"
            // Look up the actual INT room_id from the database
            const [roomCheck] = await connection.execute(
                `SELECT room_id FROM ROOM WHERE room_no = ?`,
                [requested_room_no]
            );

            if (roomCheck.length === 0) {
                return res.status(400).json({ success: false, error: 'That Room No does not exist in the database.' });
            }
            target_room_id = roomCheck[0].room_id;
        } else {
            // Find a room with available capacity matching student gender
            const [rooms] = await connection.execute(`
                SELECT r.room_id
                FROM ROOM r
                JOIN HOSTEL h ON r.hostel_id = h.hostel_id
                JOIN STUDENT s ON s.student_id = ?
                WHERE h.category = s.gender
                  AND r.max_occupancy >
                (
                    SELECT COUNT(*)
                    FROM ALLOTMENT a
                    WHERE a.room_id = r.room_id
                      AND a.allotment_status = 'Allotted'
                )
                LIMIT 1
            `, [student_id]);

            if (rooms.length === 0) {
                return res.status(400).json({ success: false, error: 'No rooms available for auto-assignment' });
            }
            target_room_id = rooms[0].room_id;
        }

        const allotment_id = Math.floor(Math.random() * 100000);

        // Insert into ALLOTMENT. 
        // Triggers 'validate_allotment_rules' (BEFORE INSERT) and 'promote_student_on_allotment' (AFTER INSERT) will handle validation and state updates.
        await connection.execute(
            `INSERT INTO ALLOTMENT (allotment_id, allotment_date, allotment_status, room_id, student_id)
             VALUES (?, CURDATE(), 'Allotted', ?, ?)`,
            [allotment_id, target_room_id, student_id]
        );

        res.json({ success: true, message: `Room ${target_room_id} allocated successfully`, allotment_id, room_id: target_room_id });
    } catch (error) {
        console.error('Error in /allocate:', error);
        // Specifically catch the trigger error (45000)
        let errMsg = error.message;
        if (error.sqlState === '45000') {
            // Leave the errMsg exactly as thrown by the SQL TRIGGER SIGNAL
            errMsg = error.message;
        } else if (error.code === 'ER_NO_REFERENCED_ROW_2' || /foreign key constraint fails/i.test(error.message)) {
            errMsg = 'Invalid entity ID. Please ensure the student exists in the database.';
        }
        res.status(400).json({ success: false, error: errMsg });
    } finally {
        if (connection) connection.release();
    }
});

// 3. POST /cancel
app.post('/cancel', async (req, res) => {
    let connection;
    try {
        const { student_id } = req.body;
        connection = await pool.getConnection();

        await connection.query('BEGIN');

        // Update ALLOTMENT status. Trigger 'promote_waitlist' will run AFTER UPDATE.
        const [result] = await connection.execute(
            `UPDATE ALLOTMENT
             SET allotment_status = 'Cancelled'
             WHERE student_id = ? AND allotment_status = 'Allotted'`,
            [student_id]
        );

        if (result.affectedRows === 0) {
            await connection.query('ROLLBACK');
            return res.status(404).json({ success: false, error: 'No active allotment found for student' });
        }

        await connection.query('COMMIT');
        res.json({ success: true, message: 'Allotment cancelled successfully! Trigger logic executed safely within bounds.' });
    } catch (error) {
        if (connection) await connection.query('ROLLBACK');
        console.error('Error in /cancel:', error);
        res.status(500).json({ success: false, error: error.message || 'Internal Server Error' });
    } finally {
        if (connection) connection.release();
    }
});

// 3b. POST /waitlist/remove
app.post('/waitlist/remove', async (req, res) => {
    let connection;
    try {
        const { student_id } = req.body;
        connection = await pool.getConnection();

        // 1. MANUAL BEGIN
        await connection.query('START TRANSACTION');

        // Update WAITLIST status
        const [result] = await connection.execute(
            `UPDATE WAITLIST
             SET status = 'Removed'
             WHERE student_id = ? AND status = 'Waiting'`,
            [student_id]
        );

        if (result.affectedRows === 0) {
            await connection.query('ROLLBACK');
            return res.status(404).json({ success: false, error: 'Student is not currently waiting on any waitlist.' });
        }

        // Also reject pending applications
        await connection.execute(
            `UPDATE APPLICATION
             SET application_status = 'Rejected'
             WHERE student_id = ? AND application_status = 'Pending'`,
            [student_id]
        );
        
        // 2. MANUAL COMMIT
        await connection.query('COMMIT');
        res.json({ success: true, message: 'Student successfully removed (rejected) from the waitlist.' });
    } catch (error) {
        // 3. MANUAL ROLLBACK ON ERROR
        if (connection) await connection.query('ROLLBACK');
        console.error('Error in /waitlist/remove:', error);
        res.status(500).json({ success: false, error: error.message || 'Internal Server Error' });
    } finally {
        if (connection) connection.release();
    }
});

// 4. GET /students
app.get('/students', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT s.student_id, s.name, 
                   (SELECT application_status FROM APPLICATION WHERE student_id = s.student_id ORDER BY application_date DESC, application_id DESC LIMIT 1) as application_status, 
                   (SELECT allotment_status FROM ALLOTMENT WHERE student_id = s.student_id AND allotment_status = 'Allotted' LIMIT 1) as allotment_status,
                   (SELECT status FROM WAITLIST WHERE student_id = s.student_id AND status = 'Waiting' LIMIT 1) as waitlist_status
            FROM STUDENT s
            ORDER BY s.student_id
        `);

        // Map the columns to a single easy-to-read "Overall Status"
        const mappedRows = rows.map(r => {
            let overall = 'Not Applied';
            if (r.allotment_status === 'Allotted') {
                overall = 'Allotted';
            } else if (r.waitlist_status === 'Waiting') {
                overall = 'Waitlisted';
            } else if (r.application_status === 'Rejected') {
                overall = 'Rejected';
            } else if (r.application_status === 'Pending') {
                overall = 'Application Pending';
            } else if (r.application_status === 'Approved') {
                overall = 'Approved (Awaiting Allotment)';
            }
            return {
                ...r,
                overall_status: overall
            };
        });

        res.json({ success: true, data: mappedRows });
    } catch (error) {
        console.error('Error in /students:', error);
        res.status(500).json({ success: false, error: 'Database query failed' });
    }
});

// 5. GET /waitlist
app.get('/waitlist', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT s.student_id, s.name, 
                   (SELECT priority FROM APPLICATION a WHERE a.student_id = s.student_id ORDER BY application_date DESC, application_id DESC LIMIT 1) as priority,
                   w.waitlist_position, w.status as waitlist_status, h.hostel_name
            FROM WAITLIST w
            JOIN STUDENT s ON w.student_id = s.student_id
            JOIN HOSTEL h ON w.hostel_id = h.hostel_id
            WHERE w.status = 'Waiting'
            ORDER BY h.hostel_name, w.waitlist_position ASC
        `);

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error in /waitlist:', error);
        res.status(500).json({ success: false, error: error.message || 'Internal Server Error' });
    }
});

// 6. GET /rooms/available
app.get('/rooms/available', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT r.room_no, r.room_type, r.max_occupancy, h.hostel_name,
                   COUNT(a.allotment_id) as current_occupants,
                   (r.max_occupancy - COUNT(a.allotment_id)) as available_beds
            FROM ROOM r
            JOIN HOSTEL h ON r.hostel_id = h.hostel_id
            LEFT JOIN ALLOTMENT a ON r.room_id = a.room_id AND a.allotment_status = 'Allotted'
            GROUP BY r.room_id, r.room_no, r.room_type, r.max_occupancy, h.hostel_name
            HAVING available_beds > 0
            ORDER BY h.hostel_name, r.room_no
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error in /rooms/available:', error);
        res.status(500).json({ success: false, error: 'Database query failed' });
    }
});

// 7. GET /hostels/stats
app.get('/hostels/stats', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT h.hostel_name, h.category, h.total_capacity,
                   COUNT(a.allotment_id) as occupied_beds,
                   (h.total_capacity - COUNT(a.allotment_id)) as vacant_beds
            FROM HOSTEL h
            LEFT JOIN ROOM r ON h.hostel_id = r.hostel_id
            LEFT JOIN ALLOTMENT a ON r.room_id = a.room_id AND a.allotment_status = 'Allotted'
            GROUP BY h.hostel_id, h.hostel_name, h.category, h.total_capacity
            ORDER BY h.hostel_name
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error in /hostels/stats:', error);
        res.status(500).json({ success: false, error: 'Database query failed' });
    }
});

// 8. GET /allotments
app.get('/allotments', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT s.student_id, s.name, s.gender, s.program,
                   DATE_FORMAT(a.allotment_date, '%Y-%m-%d') as allotment_date,
                   r.room_no, r.room_type,
                   h.hostel_name
            FROM ALLOTMENT a
            JOIN STUDENT s ON a.student_id = s.student_id
            JOIN ROOM r ON a.room_id = r.room_id
            JOIN HOSTEL h ON r.hostel_id = h.hostel_id
            WHERE a.allotment_status = 'Allotted'
            ORDER BY h.hostel_name, r.room_no
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error in /allotments:', error);
        res.status(500).json({ success: false, error: 'Database query failed' });
    }
});



// Start Server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
