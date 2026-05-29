USE hostel_management_db;

-- =========================
-- 1. INSERT HOSTELS
-- =========================

INSERT INTO HOSTEL (hostel_id, hostel_name, category, total_capacity) VALUES
(1, 'H1', 'Male', 200),
(2, 'H2', 'Male', 180),
(3, 'Girls Hostel', 'Female', 150);

-- =========================
-- 2. INSERT ROOMS
-- =========================

INSERT INTO ROOM (room_id, room_no, room_type, max_occupancy, hostel_id) VALUES
(101, 'A101', 'Double', 2, 1),
(102, 'A102', 'Single', 1, 1),
(201, 'B201', 'Triple', 3, 2),
(202, 'B202', 'Double', 2, 2),
(301, 'C301', 'Double', 2, 3),
(302, 'C302', 'Single', 1, 3);

-- =========================
-- 3. INSERT STUDENTS
-- =========================

INSERT INTO STUDENT (student_id, name, program, year_of_study, gender, address, distance_from_inst) VALUES
(1, 'Rahul Sharma', 'BTech', 2, 'Male', 'Delhi', 20),
(2, 'Amit Verma', 'MTech', 1, 'Male', 'Noida', 35),
(3, 'Kunal Mehta', 'BTech', 3, 'Male', 'Gurgaon', 45),
(4, 'Neha Gupta', 'BTech', 2, 'Female', 'Jaipur', 280),
(5, 'Priya Singh', 'MTech', 1, 'Female', 'Agra', 200),
(6, 'Ananya Jain', 'PhD', 2, 'Female', 'Chandigarh', 260);

-- =========================
-- 4. INSERT APPLICATIONS
-- =========================

INSERT INTO APPLICATION (application_id, application_date, priority, application_status, student_id) VALUES
(1001, '2026-01-10', 1, 'Approved', 1),
(1002, '2026-01-11', 2, 'Approved', 2),
(1003, '2026-01-12', 3, 'Pending', 3),
(1004, '2026-01-13', 1, 'Approved', 4),
(1005, '2026-01-14', 2, 'Rejected', 5),
(1006, '2026-01-15', 1, 'Pending', 6);

-- =========================
-- 5. INSERT ALLOTMENTS
-- (only approved + gender-valid)
-- =========================

INSERT INTO ALLOTMENT (allotment_id, allotment_date, allotment_status, room_id, student_id) VALUES
(5001, '2026-01-20', 'Allotted', 101, 1),  -- Male, H1
(5002, '2026-01-20', 'Allotted', 102, 2),  -- Male, H1
(5003, '2026-01-21', 'Allotted', 301, 4);  -- Female, Girls Hostel

-- =========================
-- 6. INSERT WAITLIST
-- =========================

INSERT INTO WAITLIST (waitlist_id, waitlist_position, status, hostel_id, student_id) VALUES
(7001, 1, 'Waiting', 2, 3),   -- Male waitlisted in H2
(7002, 1, 'Waiting', 3, 5),   -- Female waitlisted in Girls Hostel
(7003, 2, 'Waiting', 3, 6);   -- Female waitlisted in Girls Hostel
