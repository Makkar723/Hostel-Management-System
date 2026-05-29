-- =========================
-- TRIGGERS
-- =========================

USE hostel_management_db;

DELIMITER //

DROP TRIGGER IF EXISTS validate_allotment_rules//
CREATE TRIGGER validate_allotment_rules
BEFORE INSERT ON ALLOTMENT
FOR EACH ROW
BEGIN
    DECLARE current_count INT;
    DECLARE room_max_occupancy INT;
    DECLARE target_hostel_category VARCHAR(10);
    DECLARE target_student_gender VARCHAR(10);
    DECLARE active_allotments INT;
    DECLARE room_exists INT;

    -- 1. Check if room exists
    SELECT COUNT(*) INTO room_exists FROM ROOM WHERE room_id = NEW.room_id;
    IF room_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room does not exist';
    END IF;

    -- 2. Prevent multiple active allotments for the same student
    SELECT COUNT(*) INTO active_allotments FROM ALLOTMENT 
    WHERE student_id = NEW.student_id AND allotment_status = 'Allotted';
    
    IF active_allotments > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student already has an active room allotment';
    END IF;

    -- 3. Check Gender vs Hostel Category
    SELECT gender INTO target_student_gender FROM STUDENT WHERE student_id = NEW.student_id;
    
    SELECT h.category INTO target_hostel_category 
    FROM HOSTEL h 
    JOIN ROOM r ON h.hostel_id = r.hostel_id 
    WHERE r.room_id = NEW.room_id;

    IF target_student_gender != target_hostel_category THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Gender mismatch: Cannot assign student to this hostel category';
    END IF;

    -- 4. Check room capacity
    SELECT COUNT(*) INTO current_count FROM ALLOTMENT 
    WHERE room_id = NEW.room_id AND allotment_status = 'Allotted';
      
    SELECT max_occupancy INTO room_max_occupancy FROM ROOM WHERE room_id = NEW.room_id;

    IF current_count >= room_max_occupancy THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room is full';
    END IF;
END//

DELIMITER ;

DELIMITER //

DROP TRIGGER IF EXISTS promote_student_on_allotment//
CREATE TRIGGER promote_student_on_allotment
AFTER INSERT ON ALLOTMENT
FOR EACH ROW
BEGIN
    -- Only execute when status is Allotted
    IF NEW.allotment_status = 'Allotted' THEN
        -- Update Application status to Approved
        UPDATE APPLICATION
        SET application_status = 'Approved'
        WHERE student_id = NEW.student_id;
        
        -- Promote from waitlist if actively waiting
        UPDATE WAITLIST
        SET status = 'Promoted'
        WHERE student_id = NEW.student_id AND status = 'Waiting';
    END IF;
END//

DELIMITER ;
