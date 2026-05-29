-- =========================
-- USE DATABASE
-- =========================

USE hostel_management_db;

-- =========================
-- INDEXES ON FOREIGN KEYS
-- =========================

-- ROOM ↔ HOSTEL
CREATE INDEX idx_room_hostel
ON ROOM(hostel_id);

-- APPLICATION ↔ STUDENT
CREATE INDEX idx_application_student
ON APPLICATION(student_id);

-- ALLOTMENT ↔ STUDENT
CREATE INDEX idx_allotment_student
ON ALLOTMENT(student_id);

-- ALLOTMENT ↔ ROOM
CREATE INDEX idx_allotment_room
ON ALLOTMENT(room_id);

-- WAITLIST ↔ STUDENT
CREATE INDEX idx_waitlist_student
ON WAITLIST(student_id);

-- WAITLIST ↔ HOSTEL
CREATE INDEX idx_waitlist_hostel
ON WAITLIST(hostel_id);


-- Filter applications by status
CREATE INDEX idx_application_status
ON APPLICATION(application_status);

-- Filter allotments by status (active / cancelled)
CREATE INDEX idx_allotment_status
ON ALLOTMENT(allotment_status);

-- Hostel-wise reporting
CREATE INDEX idx_hostel_category
ON HOSTEL(category);

-- Search students by name (Common for admin lookups)
CREATE INDEX idx_student_name 
ON STUDENT(name);

-- Filter applications by status (High-frequency query)
CREATE INDEX idx_application_status 
ON APPLICATION(application_status);

-- Filter allotments by status
CREATE INDEX idx_allotment_status 
ON ALLOTMENT(allotment_status);

-- Fast lookup for waitlist priority
CREATE INDEX idx_waitlist_pos 
ON WAITLIST(waitlist_position);
