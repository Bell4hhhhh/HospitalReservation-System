-- 触发器和存储过程
USE hospital_clinic;

-- ==================== 删除已存在的触发器和存储过程 ====================
DROP TRIGGER IF EXISTS trg_after_appointment_insert;
DROP TRIGGER IF EXISTS trg_after_appointment_update;
DROP TRIGGER IF EXISTS trg_after_prescription_item_insert;
DROP TRIGGER IF EXISTS trg_after_prescription_item_update;
DROP TRIGGER IF EXISTS trg_after_prescription_item_delete;
DROP TRIGGER IF EXISTS trg_after_payment_insert;
DROP TRIGGER IF EXISTS trg_after_payment_update;
DROP TRIGGER IF EXISTS trg_after_visit_insert;

DROP PROCEDURE IF EXISTS sp_create_appointment;
DROP PROCEDURE IF EXISTS sp_checkin_with_appointment;
DROP PROCEDURE IF EXISTS sp_direct_registration;
DROP PROCEDURE IF EXISTS sp_create_payment;
DROP PROCEDURE IF EXISTS sp_daily_revenue_report;
DROP PROCEDURE IF EXISTS sp_department_statistics;
DROP PROCEDURE IF EXISTS sp_doctor_workload;

-- ==================== 触发器 ====================

-- 1. 预约成功后，自动更新排班的已预约数
DELIMITER //
CREATE TRIGGER trg_after_appointment_insert
AFTER INSERT ON appointment
FOR EACH ROW
BEGIN
    IF NEW.status = '已确认' OR NEW.status = '待确认' THEN
        UPDATE schedule 
        SET booked_count = booked_count + 1
        WHERE schedule_id = NEW.schedule_id;
        
        -- 如果达到最大预约数，更新排班状态为已满
        UPDATE schedule 
        SET status = '已满'
        WHERE schedule_id = NEW.schedule_id 
        AND booked_count >= max_patients;
    END IF;
END//
DELIMITER ;

-- 2. 预约取消时，更新排班的已预约数
DELIMITER //
CREATE TRIGGER trg_after_appointment_update
AFTER UPDATE ON appointment
FOR EACH ROW
BEGIN
    -- 如果预约从有效状态变为取消状态
    IF (OLD.status IN ('待确认', '已确认')) AND (NEW.status = '已取消') THEN
        -- 更新排班的已预约数和状态
        UPDATE schedule 
        SET booked_count = GREATEST(booked_count - 1, 0),
            status = CASE 
                WHEN GREATEST(booked_count - 1, 0) < max_patients THEN '正常'
                ELSE status
            END
        WHERE schedule_id = NEW.schedule_id;
    END IF;
    
    -- 如果预约从取消状态恢复为有效状态
    IF (OLD.status = '已取消') AND (NEW.status IN ('待确认', '已确认')) THEN
        UPDATE schedule 
        SET booked_count = booked_count + 1,
            status = CASE 
                WHEN booked_count + 1 >= max_patients THEN '已满'
                ELSE status
            END
        WHERE schedule_id = NEW.schedule_id;
    END IF;
END//
DELIMITER ;

-- 3. 处方明细插入时，自动计算金额并更新处方总金额
DELIMITER //
CREATE TRIGGER trg_after_prescription_item_insert
AFTER INSERT ON prescription_item
FOR EACH ROW
BEGIN
    UPDATE prescription 
    SET total_amount = total_amount + NEW.amount
    WHERE prescription_id = NEW.prescription_id;
END//
DELIMITER ;

-- 4. 处方明细更新时，调整处方总金额
DELIMITER //
CREATE TRIGGER trg_after_prescription_item_update
AFTER UPDATE ON prescription_item
FOR EACH ROW
BEGIN
    UPDATE prescription 
    SET total_amount = total_amount - OLD.amount + NEW.amount
    WHERE prescription_id = NEW.prescription_id;
END//
DELIMITER ;

-- 5. 处方明细删除时，调整处方总金额
DELIMITER //
CREATE TRIGGER trg_after_prescription_item_delete
AFTER DELETE ON prescription_item
FOR EACH ROW
BEGIN
    UPDATE prescription 
    SET total_amount = total_amount - OLD.amount
    WHERE prescription_id = OLD.prescription_id;
END//
DELIMITER ;

-- 6. 支付记录插入时，如果状态为已支付，自动更新就诊状态为已离院
DELIMITER //
CREATE TRIGGER trg_after_payment_insert
AFTER INSERT ON payment
FOR EACH ROW
BEGIN
    IF NEW.status = '已支付' THEN
        -- 更新就诊状态为已离院
        UPDATE visit 
        SET status = '已离院',
            end_time = COALESCE(end_time, NOW())
        WHERE visit_id = NEW.visit_id;
        
        -- 更新该就诊的所有处方状态为已缴费
        UPDATE prescription
        SET status = '已缴费'
        WHERE visit_id = NEW.visit_id AND status = '未缴费';
    END IF;
END//
DELIMITER ;

-- 7. 支付记录更新时，如果状态变为已支付，自动更新就诊状态为已离院
DELIMITER //
CREATE TRIGGER trg_after_payment_update
AFTER UPDATE ON payment
FOR EACH ROW
BEGIN
    IF NEW.status = '已支付' AND OLD.status != '已支付' THEN
        -- 更新就诊状态为已离院
        UPDATE visit 
        SET status = '已离院',
            end_time = COALESCE(end_time, NOW())
        WHERE visit_id = NEW.visit_id;
        
        -- 更新该就诊的所有处方状态为已缴费
        UPDATE prescription
        SET status = '已缴费'
        WHERE visit_id = NEW.visit_id AND status = '未缴费';
    END IF;
END//
DELIMITER ;

-- 8. 就诊记录插入时，如果关联了预约ID，自动更新预约状态为已完成
DELIMITER //
CREATE TRIGGER trg_after_visit_insert
AFTER INSERT ON visit
FOR EACH ROW
BEGIN
    IF NEW.appointment_id IS NOT NULL THEN
        -- 更新预约状态为已完成（仅当状态为已确认时）
        UPDATE appointment 
        SET status = '已完成'
        WHERE appointment_id = NEW.appointment_id 
        AND status = '已确认';
    END IF;
END//
DELIMITER ;

-- ==================== 存储过程 ====================

-- 1. 患者预约挂号
DELIMITER //
CREATE PROCEDURE sp_create_appointment(
    IN p_patient_id INT,
    IN p_schedule_id INT,
    IN p_expected_arrival_time DATETIME,
    IN p_notes TEXT,
    OUT p_result INT,
    OUT p_message VARCHAR(200)
)
BEGIN
    DECLARE v_max_patients INT;
    DECLARE v_booked_count INT;
    DECLARE v_schedule_status VARCHAR(20);
    
    -- 错误处理
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET p_result = -1;
        SET p_message = '预约失败，系统错误';
        ROLLBACK;
    END;
    
    START TRANSACTION;
    
    -- 检查排班是否存在且状态正常
    SELECT max_patients, booked_count, status 
    INTO v_max_patients, v_booked_count, v_schedule_status
    FROM schedule 
    WHERE schedule_id = p_schedule_id
    FOR UPDATE;
    
    IF v_schedule_status IS NULL THEN
        SET p_result = 0;
        SET p_message = '排班不存在';
        ROLLBACK;
    ELSEIF v_schedule_status != '正常' THEN
        SET p_result = 0;
        SET p_message = '该时段不可预约';
        ROLLBACK;
    ELSEIF v_booked_count >= v_max_patients THEN
        SET p_result = 0;
        SET p_message = '预约已满';
        ROLLBACK;
    ELSE
        -- 创建预约
        INSERT INTO appointment (patient_id, schedule_id, expected_arrival_time, notes, status)
        VALUES (p_patient_id, p_schedule_id, p_expected_arrival_time, p_notes, '已确认');
        
        SET p_result = 1;
        SET p_message = '预约成功';
        COMMIT;
    END IF;
END//
DELIMITER ;

-- 2. 患者到院登记（基于预约）
DELIMITER //
CREATE PROCEDURE sp_checkin_with_appointment(
    IN p_appointment_id INT,
    OUT p_visit_id INT,
    OUT p_result INT,
    OUT p_message VARCHAR(200)
)
BEGIN
    DECLARE v_patient_id INT;
    DECLARE v_schedule_id INT;
    DECLARE v_doctor_id INT;
    DECLARE v_clinic_id INT;
    DECLARE v_appointment_status VARCHAR(20);
    
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET p_result = -1;
        SET p_message = '登记失败，系统错误';
        ROLLBACK;
    END;
    
    START TRANSACTION;
    
    -- 获取预约信息
    SELECT patient_id, schedule_id, status 
    INTO v_patient_id, v_schedule_id, v_appointment_status
    FROM appointment 
    WHERE appointment_id = p_appointment_id;
    
    IF v_appointment_status IS NULL THEN
        SET p_result = 0;
        SET p_message = '预约不存在';
        ROLLBACK;
    ELSEIF v_appointment_status != '已确认' THEN
        SET p_result = 0;
        SET p_message = '预约状态不正确';
        ROLLBACK;
    ELSE
        -- 获取医生和诊室信息
        SELECT doctor_id, clinic_id 
        INTO v_doctor_id, v_clinic_id
        FROM schedule 
        WHERE schedule_id = v_schedule_id;
        
        -- 创建就诊记录
        INSERT INTO visit (patient_id, doctor_id, clinic_id, appointment_id, visit_date, arrival_time, status)
        VALUES (v_patient_id, v_doctor_id, v_clinic_id, p_appointment_id, CURDATE(), NOW(), '等待中');
        
        SET p_visit_id = LAST_INSERT_ID();
        
        -- 更新预约状态
        UPDATE appointment 
        SET status = '已完成'
        WHERE appointment_id = p_appointment_id;
        
        SET p_result = 1;
        SET p_message = '登记成功';
        COMMIT;
    END IF;
END//
DELIMITER ;

-- 3. 直接挂号（无预约）
DELIMITER //
CREATE PROCEDURE sp_direct_registration(
    IN p_patient_id INT,
    IN p_doctor_id INT,
    IN p_clinic_id INT,
    OUT p_visit_id INT,
    OUT p_result INT,
    OUT p_message VARCHAR(200)
)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET p_result = -1;
        SET p_message = '挂号失败，系统错误';
        ROLLBACK;
    END;
    
    START TRANSACTION;
    
    -- 检查医生和诊室是否有效
    IF NOT EXISTS (SELECT 1 FROM doctor WHERE doctor_id = p_doctor_id AND status = '在职') THEN
        SET p_result = 0;
        SET p_message = '医生不存在或不在职';
        ROLLBACK;
    ELSEIF NOT EXISTS (SELECT 1 FROM clinic WHERE clinic_id = p_clinic_id AND status = '开放') THEN
        SET p_result = 0;
        SET p_message = '诊室不可用';
        ROLLBACK;
    ELSE
        -- 创建就诊记录
        INSERT INTO visit (patient_id, doctor_id, clinic_id, visit_date, arrival_time, status)
        VALUES (p_patient_id, p_doctor_id, p_clinic_id, CURDATE(), NOW(), '等待中');
        
        SET p_visit_id = LAST_INSERT_ID();
        SET p_result = 1;
        SET p_message = '挂号成功';
        COMMIT;
    END IF;
END//
DELIMITER ;

-- 4. 创建收费记录
DELIMITER //
CREATE PROCEDURE sp_create_payment(
    IN p_visit_id INT,
    IN p_registration_fee DECIMAL(10,2),
    IN p_consultation_fee DECIMAL(10,2),
    IN p_medicine_fee DECIMAL(10,2),
    IN p_examination_fee DECIMAL(10,2),
    IN p_payment_method VARCHAR(20),
    IN p_cashier_id INT,
    OUT p_payment_id INT,
    OUT p_result INT,
    OUT p_message VARCHAR(200)
)
BEGIN
    DECLARE v_patient_id INT;
    DECLARE v_insurance_type VARCHAR(50);
    DECLARE v_total_amount DECIMAL(10,2);
    DECLARE v_insurance_amount DECIMAL(10,2);
    DECLARE v_self_pay_amount DECIMAL(10,2);
    DECLARE v_insurance_rate DECIMAL(3,2);
    
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET p_result = -1;
        SET p_message = '收费失败，系统错误';
        ROLLBACK;
    END;
    
    START TRANSACTION;
    
    -- 获取患者信息
    SELECT p.patient_id, p.insurance_type 
    INTO v_patient_id, v_insurance_type
    FROM visit v
    JOIN patient p ON v.patient_id = p.patient_id
    WHERE v.visit_id = p_visit_id;
    
    -- 计算总金额
    SET v_total_amount = p_registration_fee + p_consultation_fee + p_medicine_fee + p_examination_fee;
    
    -- 根据医保类型计算医保支付比例
    SET v_insurance_rate = CASE v_insurance_type
        WHEN '城镇职工医保' THEN 0.80
        WHEN '城乡居民医保' THEN 0.60
        WHEN '其他医保' THEN 0.50
        ELSE 0.00
    END;
    
    -- 计算医保支付金额（挂号费不报销）
    SET v_insurance_amount = (p_consultation_fee + p_medicine_fee + p_examination_fee) * v_insurance_rate;
    SET v_self_pay_amount = v_total_amount - v_insurance_amount;
    
    -- 插入收费记录
    INSERT INTO payment (
        visit_id, patient_id, registration_fee, consultation_fee, 
        medicine_fee, examination_fee, total_amount, insurance_amount, 
        self_pay_amount, payment_method, cashier_id, status, payment_time
    ) VALUES (
        p_visit_id, v_patient_id, p_registration_fee, p_consultation_fee,
        p_medicine_fee, p_examination_fee, v_total_amount, v_insurance_amount,
        v_self_pay_amount, p_payment_method, p_cashier_id, '已支付', NOW()
    );
    
    SET p_payment_id = LAST_INSERT_ID();
    SET p_result = 1;
    SET p_message = CONCAT('收费成功，应收金额：', v_self_pay_amount, '元');
    COMMIT;
END//
DELIMITER ;

-- 5. 按日期统计门诊收入
DELIMITER //
CREATE PROCEDURE sp_daily_revenue_report(
    IN p_start_date DATE,
    IN p_end_date DATE
)
BEGIN
    SELECT 
        DATE(payment_time) AS payment_date,
        COUNT(*) AS visit_count,
        SUM(registration_fee) AS total_registration,
        SUM(consultation_fee) AS total_consultation,
        SUM(medicine_fee) AS total_medicine,
        SUM(examination_fee) AS total_examination,
        SUM(total_amount) AS total_revenue,
        SUM(insurance_amount) AS total_insurance,
        SUM(self_pay_amount) AS total_self_pay
    FROM payment
    WHERE status = '已支付'
    AND DATE(payment_time) BETWEEN p_start_date AND p_end_date
    GROUP BY DATE(payment_time)
    ORDER BY payment_date DESC;
END//
DELIMITER ;

-- 6. 按科室统计门诊量和收入
DELIMITER //
CREATE PROCEDURE sp_department_statistics(
    IN p_start_date DATE,
    IN p_end_date DATE
)
BEGIN
    SELECT 
        dept.dept_name,
        COUNT(DISTINCT v.visit_id) AS visit_count,
        COUNT(DISTINCT v.patient_id) AS patient_count,
        COALESCE(SUM(p.total_amount), 0) AS total_revenue,
        COALESCE(AVG(p.total_amount), 0) AS avg_revenue_per_visit
    FROM department dept
    LEFT JOIN doctor doc ON dept.dept_id = doc.dept_id
    LEFT JOIN visit v ON doc.doctor_id = v.doctor_id 
        AND v.visit_date BETWEEN p_start_date AND p_end_date
    LEFT JOIN payment p ON v.visit_id = p.visit_id AND p.status = '已支付'
    GROUP BY dept.dept_id, dept.dept_name
    ORDER BY total_revenue DESC;
END//
DELIMITER ;

-- 7. 按医生统计工作量
DELIMITER //
CREATE PROCEDURE sp_doctor_workload(
    IN p_start_date DATE,
    IN p_end_date DATE
)
BEGIN
    SELECT 
        doc.doctor_id,
        doc.name AS doctor_name,
        doc.title,
        dept.dept_name,
        COUNT(v.visit_id) AS visit_count,
        COUNT(DISTINCT v.patient_id) AS patient_count,
        COALESCE(SUM(p.total_amount), 0) AS total_revenue
    FROM doctor doc
    LEFT JOIN department dept ON doc.dept_id = dept.dept_id
    LEFT JOIN visit v ON doc.doctor_id = v.doctor_id 
        AND v.visit_date BETWEEN p_start_date AND p_end_date
    LEFT JOIN payment p ON v.visit_id = p.visit_id AND p.status = '已支付'
    WHERE doc.status = '在职'
    GROUP BY doc.doctor_id, doc.name, doc.title, dept.dept_name
    ORDER BY visit_count DESC;
END//
DELIMITER ;

