-- =========================
-- DATABASE CREATION
-- =========================

CREATE DATABASE IF NOT EXISTS hostel_management_db;
USE hostel_management_db;

-- =========================
-- STUDENT TABLE
-- =========================

CREATE TABLE STUDENT (
    student_id INT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    program VARCHAR(50),
    year_of_study INT CHECK (year_of_study >= 1),
    gender VARCHAR(10) CHECK (gender IN ('Male', 'Female')),
    address VARCHAR(100),
    distance_from_inst INT CHECK (distance_from_inst >= 0)
);

-- =========================
-- HOSTEL TABLE
-- =========================

CREATE TABLE HOSTEL (
    hostel_id INT PRIMARY KEY,
    hostel_name VARCHAR(50) UNIQUE NOT NULL,
    category VARCHAR(10) CHECK (category IN ('Male', 'Female')),
    total_capacity INT CHECK (total_capacity > 0)
);

-- =========================
-- ROOM TABLE
-- (HOSTEL contains ROOM)
-- =========================

CREATE TABLE ROOM (
    room_id INT PRIMARY KEY,
    room_no VARCHAR(10),
    room_type VARCHAR(20),
    max_occupancy INT CHECK (max_occupancy > 0),
    hostel_id INT NOT NULL,
    FOREIGN KEY (hostel_id) REFERENCES HOSTEL(hostel_id)
);

-- =========================
-- APPLICATION TABLE
-- (STUDENT applies APPLICATION)
-- =========================

CREATE TABLE APPLICATION (
    application_id INT PRIMARY KEY,
    application_date DATE,
    priority INT CHECK (priority >= 1),
    application_status VARCHAR(20)
        CHECK (application_status IN ('Pending', 'Approved', 'Rejected')),
    student_id INT NOT NULL,
    FOREIGN KEY (student_id) REFERENCES STUDENT(student_id)
);

-- =========================
-- ALLOTMENT TABLE
-- (STUDENT gets ALLOTMENT, ROOM assigned_in ALLOTMENT)
-- =========================

CREATE TABLE ALLOTMENT (
    allotment_id INT PRIMARY KEY,
    allotment_date DATE,
    allotment_status VARCHAR(20)
        CHECK (allotment_status IN ('Allotted', 'Cancelled', 'Declined')),
    room_id INT NOT NULL,
    student_id INT NOT NULL,
    FOREIGN KEY (room_id) REFERENCES ROOM(room_id),
    FOREIGN KEY (student_id) REFERENCES STUDENT(student_id)
);

-- =========================
-- WAITLIST TABLE
-- (STUDENT placed_on WAITLIST, HOSTEL has WAITLIST)
-- =========================

CREATE TABLE WAITLIST (
    waitlist_id INT PRIMARY KEY,
    waitlist_position INT CHECK (waitlist_position > 0),
    status VARCHAR(20)
        CHECK (status IN ('Waiting', 'Promoted', 'Removed')),
    hostel_id INT NOT NULL,
    student_id INT NOT NULL,
    FOREIGN KEY (hostel_id) REFERENCES HOSTEL(hostel_id),
    FOREIGN KEY (student_id) REFERENCES STUDENT(student_id)
);
