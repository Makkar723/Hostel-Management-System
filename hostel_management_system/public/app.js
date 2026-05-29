const API_URL = 'http://localhost:3000';

// Utility for showing messages
function showMessage(msg, isError = false) {
    const msgBox = document.getElementById('message-box');
    msgBox.textContent = msg;
    msgBox.className = `message ${isError ? 'error' : 'success'}`;

    // Hide after 5 seconds
    setTimeout(() => {
        msgBox.classList.add('hidden');
    }, 5000);
}

// Ensure error extraction handles the server's error response structure
async function handleResponse(res) {
    let data;
    try {
        data = await res.json();
    } catch (e) {
        throw new Error('Invalid JSON response from server.');
    }

    if (!res.ok || (data && data.success === false)) {
        throw new Error(data.error || 'Operation failed');
    }
    return data;
}

// 1. Apply Form Handler
document.getElementById('apply-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const student_id = document.getElementById('apply-student-id').value;
    const priority = document.getElementById('apply-priority').value;

    try {
        const res = await fetch(`${API_URL}/apply`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id, priority })
        });
        const data = await handleResponse(res);
        showMessage(data.message || 'Application submitted successfully!');
        e.target.reset();

        // Refresh data if view is open
        document.getElementById('btn-fetch-students').click();
    } catch (err) {
        showMessage(err.message, true);
    }
});

// 2. Allocate Form Handler
document.getElementById('allocate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const student_id = document.getElementById('allocate-student-id').value;
    const room_no = document.getElementById('allocate-room-no').value;

    const payload = { student_id };
    if (room_no) payload.room_no = room_no;

    try {
        const res = await fetch(`${API_URL}/allocate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await handleResponse(res);
        showMessage(data.message || 'Room allocated successfully!');
        e.target.reset();

        // Refresh data
        document.getElementById('btn-fetch-students').click();
    } catch (err) {
        // Will correctly show whatever trigger fired
        showMessage(err.message, true);
    }
});

// 3. Cancel Form Handler
document.getElementById('cancel-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const student_id = document.getElementById('cancel-student-id').value;

    try {
        const res = await fetch(`${API_URL}/cancel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id })
        });
        const data = await handleResponse(res);
        showMessage(data.message || 'Allotment cancelled successfully! Waitlist has been checked for promotion.');
        e.target.reset();

        // Refresh data
        document.getElementById('btn-fetch-students').click();
        document.getElementById('btn-fetch-waitlist').click();
    } catch (err) {
        showMessage(err.message, true);
    }
});

// 3b. Reject Waitlist Form Handler
document.getElementById('reject-waitlist-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const student_id = document.getElementById('reject-student-id').value;

    try {
        const res = await fetch(`${API_URL}/waitlist/remove`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id })
        });
        const data = await handleResponse(res);
        showMessage(data.message || 'Student removed from waitlist!');
        e.target.reset();
        
        // Refresh data
        document.getElementById('btn-fetch-students').click();
        document.getElementById('btn-fetch-waitlist').click();
    } catch (err) {
        showMessage(err.message, true);
    }
});

// View Data Utilities
const tableContainer = document.getElementById('table-container');
const tableTitle = document.getElementById('table-title');
const tableHead = document.getElementById('table-head');
const tableBody = document.getElementById('table-body');

function renderTable(title, headers, rows) {
    tableTitle.textContent = title;
    tableContainer.classList.remove('hidden');

    // Header
    tableHead.innerHTML = `<tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>`;

    // Body
    tableBody.innerHTML = rows.length === 0 ?
        `<tr><td colspan="${headers.length}" style="text-align:center">No data found</td></tr>` :
        rows.map(row => `<tr>${headers.map(h => `<td>${row[h] || '-'}</td>`).join('')}</tr>`).join('');
}

// 4. Fetch Students Status
document.getElementById('btn-fetch-students').addEventListener('click', async () => {
    try {
        const res = await fetch(`${API_URL}/students`);
        const data = await handleResponse(res);

        const rows = data.data.map(r => ({
            'Student ID': r.student_id,
            'Name': r.name,
            'App Status': r.application_status || '-',
            'Overall Status': r.overall_status
        }));

        renderTable('All Students & Status', ['Student ID', 'Name', 'App Status', 'Overall Status'], rows);
    } catch (err) {
        showMessage(err.message, true);
    }
});

// 5. Fetch Waitlist
document.getElementById('btn-fetch-waitlist').addEventListener('click', async () => {
    try {
        const res = await fetch(`${API_URL}/waitlist`);
        const data = await handleResponse(res);

        const rows = data.data.map(r => ({
            'Student ID': r.student_id,
            'Name': r.name,
            'Hostel': r.hostel_name,
            'Priority': r.priority || '-',
            'Pos': r.waitlist_position,
            'Status': r.waitlist_status
        }));

        renderTable('Waitlist', ['Student ID', 'Name', 'Hostel', 'Priority', 'Pos', 'Status'], rows);
    } catch (err) {
        showMessage(err.message, true);
    }
});

// 6. Fetch Available Rooms
document.getElementById('btn-fetch-rooms').addEventListener('click', async () => {
    try {
        const res = await fetch(`${API_URL}/rooms/available`);
        const data = await handleResponse(res);

        const rows = data.data.map(r => ({
            'Hostel': r.hostel_name,
            'Room No': r.room_no,
            'Type': r.room_type,
            'Max Cap': r.max_occupancy,
            'Occupants': r.current_occupants,
            'Available': r.available_beds
        }));

        renderTable('Available Rooms', ['Hostel', 'Room No', 'Type', 'Max Cap', 'Occupants', 'Available'], rows);
    } catch (err) {
        showMessage(err.message, true);
    }
});

// 7. Fetch Hostel Stats
document.getElementById('btn-fetch-stats').addEventListener('click', async () => {
    try {
        const res = await fetch(`${API_URL}/hostels/stats`);
        const data = await handleResponse(res);

        const rows = data.data.map(r => ({
            'Hostel': r.hostel_name,
            'Category': r.category,
            'Total Cap': r.total_capacity,
            'Occupied': r.occupied_beds,
            'Vacant': r.vacant_beds
        }));

        renderTable('Hostel Occupancy Stats', ['Hostel', 'Category', 'Total Cap', 'Occupied', 'Vacant'], rows);
    } catch (err) {
        showMessage(err.message, true);
    }
});

// 8. Fetch Allotments
document.getElementById('btn-fetch-allotments').addEventListener('click', async () => {
    try {
        const res = await fetch(`${API_URL}/allotments`);
        const data = await handleResponse(res);

        const rows = data.data.map(r => ({
            'Student ID': r.student_id,
            'Name': r.name,
            'Program': r.program,
            'Gender': r.gender,
            'Hostel': r.hostel_name,
            'Room No': r.room_no,
            'Room Type': r.room_type,
            'Date': r.allotment_date
        }));

        renderTable('Current Allotments', ['Student ID', 'Name', 'Program', 'Gender', 'Hostel', 'Room No', 'Room Type', 'Date'], rows);
    } catch (err) {
        showMessage(err.message, true);
    }
});

// Default fetch on load
window.addEventListener('DOMContentLoaded', () => {
    // Optionally pre-load data
    // document.getElementById('btn-fetch-students').click();
});


