-- 社区医院门诊管理系统数据库设计
-- 创建数据库
DROP DATABASE IF EXISTS hospital_clinic;
CREATE DATABASE hospital_clinic DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hospital_clinic;

-- 1. 科室表
CREATE TABLE department (
    dept_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '科室ID',
    dept_name VARCHAR(50) NOT NULL UNIQUE COMMENT '科室名称',
    location VARCHAR(100) COMMENT '科室位置',
    phone VARCHAR(20) COMMENT '科室电话',
    description TEXT COMMENT '科室简介',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_dept_name (dept_name)
) COMMENT='科室信息表';

-- 2. 患者表
CREATE TABLE patient (
    patient_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '患者ID',
    name VARCHAR(50) NOT NULL COMMENT '姓名',
    gender ENUM('男', '女', '其他') NOT NULL COMMENT '性别',
    id_card VARCHAR(18) UNIQUE COMMENT '身份证号',
    phone VARCHAR(20) NOT NULL COMMENT '联系电话',
    birth_date DATE COMMENT '出生日期',
    address VARCHAR(200) COMMENT '家庭住址',
    insurance_type ENUM('自费', '城镇职工医保', '城乡居民医保', '其他医保') DEFAULT '自费' COMMENT '医保类型',
    register_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
    INDEX idx_phone (phone),
    INDEX idx_id_card (id_card),
    INDEX idx_name (name)
) COMMENT='患者信息表';

-- 3. 医生表
CREATE TABLE doctor (
    doctor_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '医生ID',
    emp_no VARCHAR(20) NOT NULL UNIQUE COMMENT '工号',
    name VARCHAR(50) NOT NULL COMMENT '姓名',
    gender ENUM('男', '女') NOT NULL COMMENT '性别',
    title ENUM('主任医师', '副主任医师', '主治医师', '住院医师') NOT NULL COMMENT '职称',
    dept_id INT NOT NULL COMMENT '所属科室ID',
    phone VARCHAR(20) COMMENT '联系电话',
    specialization VARCHAR(200) COMMENT '擅长领域',
    status ENUM('在职', '休假', '离职') DEFAULT '在职' COMMENT '工作状态',
    hire_date DATE COMMENT '入职日期',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (dept_id) REFERENCES department(dept_id),
    INDEX idx_emp_no (emp_no),
    INDEX idx_dept_id (dept_id),
    INDEX idx_name (name)
) COMMENT='医生信息表';

-- 4. 诊室表
CREATE TABLE clinic (
    clinic_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '诊室ID',
    clinic_no VARCHAR(20) NOT NULL UNIQUE COMMENT '诊室编号',
    dept_id INT NOT NULL COMMENT '所属科室ID',
    location VARCHAR(100) COMMENT '诊室位置',
    status ENUM('开放', '关闭', '维护中') DEFAULT '开放' COMMENT '诊室状态',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (dept_id) REFERENCES department(dept_id),
    INDEX idx_clinic_no (clinic_no),
    INDEX idx_dept_id (dept_id)
) COMMENT='诊室信息表';

-- 5. 排班表
CREATE TABLE schedule (
    schedule_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '排班ID',
    doctor_id INT NOT NULL COMMENT '医生ID',
    clinic_id INT NOT NULL COMMENT '诊室ID',
    schedule_date DATE NOT NULL COMMENT '排班日期',
    time_slot ENUM('上午', '下午', '晚上') NOT NULL COMMENT '时间段',
    max_patients INT DEFAULT 30 COMMENT '最大接诊数',
    booked_count INT DEFAULT 0 COMMENT '已预约数',
    status ENUM('正常', '停诊', '已满') DEFAULT '正常' COMMENT '排班状态',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id),
    FOREIGN KEY (clinic_id) REFERENCES clinic(clinic_id),
    UNIQUE KEY uk_schedule (doctor_id, schedule_date, time_slot),
    INDEX idx_date (schedule_date),
    INDEX idx_doctor (doctor_id),
    INDEX idx_clinic (clinic_id)
) COMMENT='医生排班表';

-- 6. 预约表
CREATE TABLE appointment (
    appointment_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '预约ID',
    patient_id INT NOT NULL COMMENT '患者ID',
    schedule_id INT NOT NULL COMMENT '排班ID',
    appointment_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '预约时间',
    expected_arrival_time DATETIME COMMENT '预计到达时间',
    status ENUM('待确认', '已确认', '已取消', '已完成') DEFAULT '待确认' COMMENT '预约状态',
    notes TEXT COMMENT '备注',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (patient_id) REFERENCES patient(patient_id),
    FOREIGN KEY (schedule_id) REFERENCES schedule(schedule_id),
    INDEX idx_patient (patient_id),
    INDEX idx_schedule (schedule_id),
    INDEX idx_status (status),
    INDEX idx_appointment_time (appointment_time)
) COMMENT='预约挂号表';

-- 7. 就诊记录表
CREATE TABLE visit (
    visit_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '就诊ID',
    patient_id INT NOT NULL COMMENT '患者ID',
    doctor_id INT NOT NULL COMMENT '医生ID',
    clinic_id INT NOT NULL COMMENT '诊室ID',
    appointment_id INT COMMENT '预约ID（可选）',
    visit_date DATE NOT NULL COMMENT '就诊日期',
    arrival_time DATETIME COMMENT '到达时间',
    start_time DATETIME COMMENT '就诊开始时间',
    end_time DATETIME COMMENT '就诊结束时间',
    chief_complaint TEXT COMMENT '主诉',
    diagnosis TEXT COMMENT '诊断结果',
    treatment_advice TEXT COMMENT '医嘱',
    status ENUM('等待中', '就诊中', '已完成', '已离院') DEFAULT '等待中' COMMENT '就诊状态',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (patient_id) REFERENCES patient(patient_id),
    FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id),
    FOREIGN KEY (clinic_id) REFERENCES clinic(clinic_id),
    FOREIGN KEY (appointment_id) REFERENCES appointment(appointment_id),
    INDEX idx_patient (patient_id),
    INDEX idx_doctor (doctor_id),
    INDEX idx_clinic (clinic_id),
    INDEX idx_visit_date (visit_date),
    INDEX idx_status (status)
) COMMENT='就诊记录表';

-- 8. 处方表
CREATE TABLE prescription (
    prescription_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '处方ID',
    visit_id INT NOT NULL COMMENT '就诊ID',
    doctor_id INT NOT NULL COMMENT '医生ID',
    total_amount DECIMAL(10, 2) DEFAULT 0.00 COMMENT '总金额',
    status ENUM('未缴费', '已缴费', '已取消') DEFAULT '未缴费' COMMENT '处方状态',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '开具时间',
    FOREIGN KEY (visit_id) REFERENCES visit(visit_id),
    FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id),
    INDEX idx_visit (visit_id),
    INDEX idx_status (status)
) COMMENT='处方表';

-- 9. 处方明细表
CREATE TABLE prescription_item (
    item_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '明细ID',
    prescription_id INT NOT NULL COMMENT '处方ID',
    medicine_name VARCHAR(100) NOT NULL COMMENT '药品名称',
    specification VARCHAR(50) COMMENT '规格',
    quantity INT NOT NULL COMMENT '数量',
    unit_price DECIMAL(10, 2) NOT NULL COMMENT '单价',
    amount DECIMAL(10, 2) NOT NULL COMMENT '金额',
    dosage VARCHAR(200) COMMENT '用法用量',
    FOREIGN KEY (prescription_id) REFERENCES prescription(prescription_id) ON DELETE CASCADE,
    INDEX idx_prescription (prescription_id)
) COMMENT='处方明细表';

-- 10. 员工表
CREATE TABLE employee (
    employee_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '员工ID',
    emp_no VARCHAR(20) NOT NULL UNIQUE COMMENT '工号',
    name VARCHAR(50) NOT NULL COMMENT '姓名',
    gender ENUM('男', '女') NOT NULL COMMENT '性别',
    position ENUM('医生', '护士', '前台', '管理员', '药剂师', '其他') NOT NULL COMMENT '岗位',
    dept_id INT COMMENT '所属科室ID',
    phone VARCHAR(20) COMMENT '联系电话',
    hire_date DATE COMMENT '入职时间',
    status ENUM('在职', '休假', '离职') DEFAULT '在职' COMMENT '工作状态',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (dept_id) REFERENCES department(dept_id),
    INDEX idx_emp_no (emp_no),
    INDEX idx_position (position),
    INDEX idx_dept_id (dept_id)
) COMMENT='员工信息表';

-- 11. 收费记录表
CREATE TABLE payment (
    payment_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '收费ID',
    visit_id INT NOT NULL COMMENT '就诊ID',
    patient_id INT NOT NULL COMMENT '患者ID',
    registration_fee DECIMAL(10, 2) DEFAULT 0.00 COMMENT '挂号费',
    consultation_fee DECIMAL(10, 2) DEFAULT 0.00 COMMENT '诊疗费',
    medicine_fee DECIMAL(10, 2) DEFAULT 0.00 COMMENT '药品费',
    examination_fee DECIMAL(10, 2) DEFAULT 0.00 COMMENT '检查费',
    total_amount DECIMAL(10, 2) NOT NULL COMMENT '总金额',
    insurance_amount DECIMAL(10, 2) DEFAULT 0.00 COMMENT '医保支付',
    self_pay_amount DECIMAL(10, 2) NOT NULL COMMENT '自费金额',
    payment_method ENUM('现金', '支付宝', '微信', '银行卡', '医保卡') NOT NULL COMMENT '支付方式',
    cashier_id INT COMMENT '收费员ID',
    status ENUM('待支付', '已支付', '已退费') DEFAULT '待支付' COMMENT '支付状态',
    payment_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '收费时间',
    FOREIGN KEY (visit_id) REFERENCES visit(visit_id),
    FOREIGN KEY (patient_id) REFERENCES patient(patient_id),
    FOREIGN KEY (cashier_id) REFERENCES employee(employee_id),
    INDEX idx_visit (visit_id),
    INDEX idx_patient (patient_id),
    INDEX idx_payment_time (payment_time),
    INDEX idx_status (status)
) COMMENT='收费记录表';

-- 12. 用户账户表（用于登录）
CREATE TABLE user_account (
    user_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
    password VARCHAR(255) NOT NULL COMMENT '密码（加密存储）',
    user_type ENUM('患者', '前台', '医生', '管理员') NOT NULL COMMENT '用户类型',
    related_id INT COMMENT '关联ID（患者ID/员工ID/医生ID）',
    status ENUM('正常', '禁用') DEFAULT '正常' COMMENT '账户状态',
    last_login DATETIME COMMENT '最后登录时间',
    created_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_username (username),
    INDEX idx_user_type (user_type)
) COMMENT='用户账户表';

