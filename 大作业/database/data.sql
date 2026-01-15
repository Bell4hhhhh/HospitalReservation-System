-- 测试数据脚本
USE hospital_clinic;

-- 清空现有数据（按照外键依赖顺序删除）
SET FOREIGN_KEY_CHECKS = 0; -- 临时禁用外键检查

DELETE FROM payment;
DELETE FROM prescription_item;
DELETE FROM prescription;
DELETE FROM visit;
DELETE FROM appointment;
DELETE FROM schedule;
DELETE FROM user_account;
DELETE FROM employee;
DELETE FROM patient;
DELETE FROM clinic;
DELETE FROM doctor;
DELETE FROM department;

-- 重置自增ID
ALTER TABLE payment AUTO_INCREMENT = 1;
ALTER TABLE prescription_item AUTO_INCREMENT = 1;
ALTER TABLE prescription AUTO_INCREMENT = 1;
ALTER TABLE visit AUTO_INCREMENT = 1;
ALTER TABLE appointment AUTO_INCREMENT = 1;
ALTER TABLE schedule AUTO_INCREMENT = 1;
ALTER TABLE user_account AUTO_INCREMENT = 1;
ALTER TABLE employee AUTO_INCREMENT = 1;
ALTER TABLE patient AUTO_INCREMENT = 1;
ALTER TABLE clinic AUTO_INCREMENT = 1;
ALTER TABLE doctor AUTO_INCREMENT = 1;
ALTER TABLE department AUTO_INCREMENT = 1;

SET FOREIGN_KEY_CHECKS = 1; -- 重新启用外键检查

-- 1. 插入科室数据
INSERT INTO department (dept_name, location, phone, description) VALUES
('内科', '1号楼2层', '010-12345601', '治疗各种内科疾病，包括心血管、呼吸系统、消化系统等疾病'),
('外科', '1号楼3层', '010-12345602', '提供各类外科手术服务，包括普外、骨科、泌尿外科等'),
('儿科', '2号楼1层', '010-12345603', '专注儿童健康，提供儿童常见病、多发病的诊疗服务'),
('妇产科', '2号楼2层', '010-12345604', '提供妇科疾病诊疗和产前产后保健服务'),
('口腔科', '3号楼1层', '010-12345605', '口腔疾病诊疗、牙齿美容、种植牙等服务'),
('眼科', '3号楼2层', '010-12345606', '眼科疾病诊疗、视力矫正、眼科手术等'),
('耳鼻喉科', '3号楼3层', '010-12345607', '耳鼻喉科疾病诊疗服务'),
('皮肤科', '4号楼1层', '010-12345608', '各类皮肤病诊疗、医学美容服务'),
('中医科', '4号楼2层', '010-12345609', '中医诊疗、针灸、推拿、中药调理等'),
('急诊科', '急诊楼', '010-12345610', '24小时急诊服务');

-- 2. 插入医生数据
INSERT INTO doctor (emp_no, name, gender, title, dept_id, phone, specialization, status, hire_date) VALUES
-- 内科医生
('D001', '张伟', '男', '主任医师', 1, '13800001001', '心血管疾病、高血压、冠心病', '在职', '2010-03-15'),
('D002', '李娜', '女', '副主任医师', 1, '13800001002', '呼吸系统疾病、哮喘、慢阻肺', '在职', '2012-07-20'),
('D003', '王芳', '女', '主治医师', 1, '13800001003', '消化系统疾病、胃炎、肝病', '在职', '2015-09-10'),
-- 外科医生
('D004', '刘强', '男', '主任医师', 2, '13800002001', '普外科手术、胆囊、阑尾手术', '在职', '2008-05-01'),
('D005', '陈明', '男', '副主任医师', 2, '13800002002', '骨科、关节置换、骨折治疗', '在职', '2013-11-15'),
-- 儿科医生
('D006', '赵敏', '女', '主任医师', 3, '13800003001', '儿童呼吸道疾病、小儿发热', '在职', '2011-02-20'),
('D007', '孙丽', '女', '主治医师', 3, '13800003002', '儿童消化系统疾病、小儿腹泻', '在职', '2016-04-12'),
-- 妇产科医生
('D008', '周静', '女', '主任医师', 4, '13800004001', '妇科肿瘤、不孕不育、产科', '在职', '2009-08-25'),
('D009', '吴梅', '女', '副主任医师', 4, '13800004002', '妇科内分泌、月经不调', '在职', '2014-12-03'),
-- 口腔科医生
('D010', '郑浩', '男', '副主任医师', 5, '13800005001', '口腔修复、种植牙、牙齿美容', '在职', '2013-06-18'),
-- 眼科医生
('D011', '钱晓明', '男', '主任医师', 6, '13800006001', '白内障、青光眼、眼底病', '在职', '2010-10-20'),
-- 耳鼻喉科医生
('D012', '冯伟', '男', '主治医师', 7, '13800007001', '鼻炎、咽喉炎、中耳炎', '在职', '2015-03-08'),
-- 皮肤科医生
('D013', '蒋丽', '女', '副主任医师', 8, '13800008001', '湿疹、痤疮、皮肤过敏', '在职', '2012-09-14'),
-- 中医科医生
('D014', '韩立', '男', '主任医师', 9, '13800009001', '中医内科、针灸、中药调理', '在职', '2008-01-10'),
-- 急诊科医生
('D015', '曹军', '男', '主治医师', 10, '13800010001', '急危重症抢救、急性中毒', '在职', '2014-07-22');

-- 3. 插入诊室数据
INSERT INTO clinic (clinic_no, dept_id, location, status) VALUES
-- 内科诊室
('101', 1, '1号楼2层101室', '开放'),
('102', 1, '1号楼2层102室', '开放'),
('103', 1, '1号楼2层103室', '开放'),
-- 外科诊室
('201', 2, '1号楼3层201室', '开放'),
('202', 2, '1号楼3层202室', '开放'),
-- 儿科诊室
('301', 3, '2号楼1层301室', '开放'),
('302', 3, '2号楼1层302室', '开放'),
-- 妇产科诊室
('401', 4, '2号楼2层401室', '开放'),
('402', 4, '2号楼2层402室', '开放'),
-- 口腔科诊室
('501', 5, '3号楼1层501室', '开放'),
-- 眼科诊室
('601', 6, '3号楼2层601室', '开放'),
-- 耳鼻喉科诊室
('701', 7, '3号楼3层701室', '开放'),
-- 皮肤科诊室
('801', 8, '4号楼1层801室', '开放'),
-- 中医科诊室
('901', 9, '4号楼2层901室', '开放'),
-- 急诊诊室
('E01', 10, '急诊楼1层E01室', '开放');

-- 4. 插入排班数据（未来7天）
-- 先删除可能存在的排班数据
DELETE FROM schedule WHERE schedule_date >= CURDATE();

INSERT INTO schedule (doctor_id, clinic_id, schedule_date, time_slot, max_patients, booked_count, status) 
SELECT 
    d.doctor_id,
    (SELECT c.clinic_id FROM clinic c WHERE c.dept_id = d.dept_id AND c.status = '开放' LIMIT 1) as clinic_id,
    DATE_ADD(CURDATE(), INTERVAL day_offset DAY) AS schedule_date,
    slot.time_slot,
    CASE 
        WHEN slot.time_slot = '上午' THEN 30
        WHEN slot.time_slot = '下午' THEN 25
        ELSE 20
    END AS max_patients,
    0 AS booked_count,
    '正常' AS status
FROM doctor d
CROSS JOIN (SELECT 0 AS day_offset UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) days
CROSS JOIN (SELECT '上午' AS time_slot UNION SELECT '下午' UNION SELECT '晚上') slot
WHERE d.status = '在职' 
AND EXISTS (SELECT 1 FROM clinic c WHERE c.dept_id = d.dept_id AND c.status = '开放')
AND (
    (DAYOFWEEK(DATE_ADD(CURDATE(), INTERVAL day_offset DAY)) BETWEEN 2 AND 6) -- 周一到周五全天
    OR (DAYOFWEEK(DATE_ADD(CURDATE(), INTERVAL day_offset DAY)) = 7 AND slot.time_slot IN ('上午', '下午')) -- 周六半天
);

-- 5. 插入患者数据
INSERT INTO patient (name, gender, id_card, phone, birth_date, address, insurance_type, register_time) VALUES
('张三', '男', '110101199001011234', '13900001111', '1990-01-01', '北京市朝阳区XX街道XX号', '城镇职工医保', '2024-01-15 09:30:00'),
('李四', '女', '110101199202022345', '13900002222', '1992-02-02', '北京市海淀区YY街道YY号', '城乡居民医保', '2024-01-20 10:15:00'),
('王五', '男', '110101198803033456', '13900003333', '1988-03-03', '北京市东城区ZZ街道ZZ号', '城镇职工医保', '2024-02-01 14:20:00'),
('赵六', '女', '110101199504044567', '13900004444', '1995-04-04', '北京市西城区AA街道AA号', '自费', '2024-02-10 11:00:00'),
('孙七', '男', '110101198705055678', '13900005555', '1987-05-05', '北京市丰台区BB街道BB号', '城镇职工医保', '2024-03-01 08:45:00'),
('周八', '女', '110101199906066789', '13900006666', '1999-06-06', '北京市石景山区CC街道CC号', '城乡居民医保', '2024-03-15 16:30:00'),
('吴九', '男', '110101199107077890', '13900007777', '1991-07-07', '北京市通州区DD街道DD号', '其他医保', '2024-04-01 09:00:00'),
('郑十', '女', '110101199308088901', '13900008888', '1993-08-08', '北京市大兴区EE街道EE号', '城镇职工医保', '2024-04-10 13:15:00'),
('钱十一', '男', '110101198509099012', '13900009999', '1985-09-09', '北京市房山区FF街道FF号', '自费', '2024-05-01 10:30:00'),
('陈十二', '女', '110101199710101123', '13900010000', '1997-10-10', '北京市昌平区GG街道GG号', '城乡居民医保', '2024-05-15 15:00:00'),
('刘小明', '男', '110101201501011234', '13900011111', '2015-01-01', '北京市朝阳区HH街道HH号', '城乡居民医保', '2024-06-01 09:15:00'),
('李小红', '女', '110101201602022345', '13900012222', '2016-02-02', '北京市海淀区II街道II号', '城乡居民医保', '2024-06-10 14:30:00'),
('王大力', '男', '110101198203033456', '13900013333', '1982-03-03', '北京市东城区JJ街道JJ号', '城镇职工医保', '2024-07-01 08:00:00'),
('张美丽', '女', '110101199004044567', '13900014444', '1990-04-04', '北京市西城区KK街道KK号', '城镇职工医保', '2024-07-15 11:20:00'),
('赵强', '男', '110101197805055678', '13900015555', '1978-05-05', '北京市丰台区LL街道LL号', '其他医保', '2024-08-01 10:00:00');

-- 6. 插入预约数据（部分患者预约未来几天的门诊）
INSERT INTO appointment (patient_id, schedule_id, expected_arrival_time, status, notes) 
SELECT 
    1 AS patient_id,
    s.schedule_id,
    CONCAT(s.schedule_date, ' ', 
        CASE s.time_slot 
            WHEN '上午' THEN '09:00:00'
            WHEN '下午' THEN '14:00:00'
            ELSE '18:00:00'
        END) AS expected_arrival_time,
    '已确认' AS status,
    '头痛、发热' AS notes
FROM schedule s
WHERE s.schedule_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY)
AND s.time_slot = '上午'
LIMIT 1;

INSERT INTO appointment (patient_id, schedule_id, expected_arrival_time, status, notes) 
SELECT 
    3 AS patient_id,
    s.schedule_id,
    CONCAT(s.schedule_date, ' ', '14:30:00') AS expected_arrival_time,
    '已确认' AS status,
    '腰痛复查' AS notes
FROM schedule s
JOIN doctor d ON s.doctor_id = d.doctor_id
WHERE s.schedule_date = DATE_ADD(CURDATE(), INTERVAL 2 DAY)
AND s.time_slot = '下午'
AND d.dept_id = 2
LIMIT 1;

INSERT INTO appointment (patient_id, schedule_id, expected_arrival_time, status, notes) 
SELECT 
    5 AS patient_id,
    s.schedule_id,
    CONCAT(s.schedule_date, ' ', '09:30:00') AS expected_arrival_time,
    '待确认' AS status,
    '体检报告咨询' AS notes
FROM schedule s
WHERE s.schedule_date = DATE_ADD(CURDATE(), INTERVAL 3 DAY)
AND s.time_slot = '上午'
LIMIT 1;

-- 7. 插入历史就诊记录（最近30天的就诊数据）
INSERT INTO visit (patient_id, doctor_id, clinic_id, visit_date, arrival_time, start_time, end_time, chief_complaint, diagnosis, treatment_advice, status)
VALUES
(1, 1, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY), CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 09:15:00'), 
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 09:30:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 10:00:00'),
 '胸闷、气短', '冠心病、高血压', '服用阿司匹林、降压药，注意休息，低盐饮食', '已离院'),
 
(2, 3, 3, DATE_SUB(CURDATE(), INTERVAL 4 DAY), CONCAT(DATE_SUB(CURDATE(), INTERVAL 4 DAY), ' 10:20:00'),
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 4 DAY), ' 10:35:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 4 DAY), ' 11:00:00'),
 '腹痛、恶心', '急性胃炎', '服用奥美拉唑、胃复安，清淡饮食', '已离院'),
 
(3, 5, 4, DATE_SUB(CURDATE(), INTERVAL 3 DAY), CONCAT(DATE_SUB(CURDATE(), INTERVAL 3 DAY), ' 14:00:00'),
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 3 DAY), ' 14:15:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 3 DAY), ' 14:45:00'),
 '腰痛、活动受限', '腰椎间盘突出', '理疗、服用止痛药，避免久坐', '已离院'),
 
(11, 6, 6, DATE_SUB(CURDATE(), INTERVAL 2 DAY), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 09:00:00'),
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 09:10:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 09:30:00'),
 '发热、咳嗽', '上呼吸道感染', '服用退热药、抗生素，多喝水', '已离院'),
 
(12, 7, 7, DATE_SUB(CURDATE(), INTERVAL 2 DAY), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 15:30:00'),
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 15:40:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 16:00:00'),
 '腹泻、呕吐', '急性肠胃炎', '口服补液盐、蒙脱石散，饮食清淡', '已离院'),
 
(4, 10, 10, DATE_SUB(CURDATE(), INTERVAL 1 DAY), CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 10:00:00'),
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 10:15:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 10:45:00'),
 '牙痛', '龋齿', '需要补牙治疗', '已离院'),
 
(6, 13, 13, DATE_SUB(CURDATE(), INTERVAL 1 DAY), CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 16:00:00'),
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 16:10:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 16:30:00'),
 '皮肤瘙痒、红疹', '过敏性皮炎', '服用抗过敏药，外用药膏', '已离院');

-- 8. 插入处方数据
INSERT INTO prescription (visit_id, doctor_id, total_amount, status, created_time)
VALUES
(1, 1, 0, '已缴费', CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 10:00:00')),
(2, 3, 0, '已缴费', CONCAT(DATE_SUB(CURDATE(), INTERVAL 4 DAY), ' 11:00:00')),
(3, 5, 0, '已缴费', CONCAT(DATE_SUB(CURDATE(), INTERVAL 3 DAY), ' 14:45:00')),
(4, 6, 0, '已缴费', CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 09:30:00')),
(5, 7, 0, '已缴费', CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 16:00:00')),
(6, 10, 0, '已缴费', CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 10:45:00')),
(7, 13, 0, '已缴费', CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 16:30:00'));

-- 9. 插入处方明细数据
INSERT INTO prescription_item (prescription_id, medicine_name, specification, quantity, unit_price, amount, dosage)
VALUES
-- 处方1的药品
(1, '阿司匹林肠溶片', '100mg*30片/盒', 2, 15.50, 31.00, '每次1片，每日1次，餐后服用'),
(1, '硝苯地平缓释片', '30mg*20片/盒', 1, 28.00, 28.00, '每次1片，每日2次，早晚服用'),
-- 处方2的药品
(2, '奥美拉唑肠溶胶囊', '20mg*14粒/盒', 2, 18.50, 37.00, '每次1粒，每日2次，饭前30分钟服用'),
(2, '胃复安片', '5mg*100片/瓶', 1, 8.00, 8.00, '每次1片，每日3次，饭前服用'),
-- 处方3的药品
(3, '布洛芬缓释胶囊', '0.3g*20粒/盒', 2, 12.00, 24.00, '每次1粒，每日2次，疼痛时服用'),
(3, '甲钴胺片', '0.5mg*20片/盒', 3, 25.00, 75.00, '每次1片，每日3次，餐后服用'),
-- 处方4的药品
(4, '小儿退热栓', '100mg*5粒/盒', 1, 15.00, 15.00, '发热时使用，每次1粒'),
(4, '阿莫西林颗粒', '0.125g*12袋/盒', 2, 18.00, 36.00, '每次1袋，每日3次，温水冲服'),
-- 处方5的药品
(5, '蒙脱石散', '3g*10袋/盒', 1, 22.00, 22.00, '每次1袋，每日3次，温水冲服'),
(5, '口服补液盐', '5.125g*10袋/盒', 2, 12.00, 24.00, '每次1袋，每日多次，冲水饮用'),
-- 处方6的药品（口腔科主要是治疗费，药品较少）
(6, '人工牙本质', '1g/支', 1, 45.00, 45.00, '诊疗使用'),
-- 处方7的药品
(7, '氯雷他定片', '10mg*12片/盒', 2, 16.00, 32.00, '每次1片，每日1次'),
(7, '糠酸莫米松乳膏', '10g/支', 1, 35.00, 35.00, '外用，每日2次，涂于患处');

-- 10. 插入员工数据
INSERT INTO employee (emp_no, name, gender, position, dept_id, phone, hire_date, status)
VALUES
('E001', '护士-林芳', '女', '护士', 1, '13700001001', '2015-06-01', '在职'),
('E002', '护士-何丽', '女', '护士', 2, '13700002001', '2016-03-15', '在职'),
('E003', '护士-杨静', '女', '护士', 3, '13700003001', '2017-09-20', '在职'),
('E004', '前台-马强', '男', '前台', NULL, '13700004001', '2018-01-10', '在职'),
('E005', '前台-许梅', '女', '前台', NULL, '13700005001', '2018-05-25', '在职'),
('E006', '前台-宋敏', '女', '前台', NULL, '13700006001', '2019-02-14', '在职'),
('E007', '管理员-高峰', '男', '管理员', NULL, '13700007001', '2012-04-01', '在职'),
('E008', '管理员-邓丽', '女', '管理员', NULL, '13700008001', '2013-08-15', '在职'),
('E009', '药剂师-唐伟', '男', '药剂师', NULL, '13700009001', '2014-11-20', '在职'),
('E010', '药剂师-袁红', '女', '药剂师', NULL, '13700010001', '2016-07-08', '在职');

-- 11. 插入收费记录数据
INSERT INTO payment (visit_id, patient_id, registration_fee, consultation_fee, medicine_fee, examination_fee, 
                     total_amount, insurance_amount, self_pay_amount, payment_method, cashier_id, status, payment_time)
VALUES
(1, 1, 10.00, 30.00, 59.00, 50.00, 149.00, 111.20, 37.80, '医保卡', 4, '已支付', 
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 10:15:00')),
 
(2, 2, 10.00, 30.00, 45.00, 30.00, 115.00, 63.00, 52.00, '微信', 5, '已支付',
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 4 DAY), ' 11:20:00')),
 
(3, 3, 10.00, 30.00, 99.00, 80.00, 219.00, 167.20, 51.80, '支付宝', 4, '已支付',
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 3 DAY), ' 15:00:00')),
 
(4, 11, 5.00, 20.00, 51.00, 20.00, 96.00, 54.60, 41.40, '现金', 6, '已支付',
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 09:45:00')),
 
(5, 12, 5.00, 20.00, 46.00, 15.00, 86.00, 48.60, 37.40, '微信', 5, '已支付',
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 16:15:00')),
 
(6, 4, 10.00, 50.00, 45.00, 100.00, 205.00, 0.00, 205.00, '支付宝', 6, '已支付',
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 11:00:00')),
 
(7, 6, 10.00, 30.00, 67.00, 0.00, 107.00, 58.20, 48.80, '银行卡', 4, '已支付',
 CONCAT(DATE_SUB(CURDATE(), INTERVAL 1 DAY), ' 16:45:00'));

-- 12. 插入用户账户数据（用于系统登录）
INSERT INTO user_account (username, password, user_type, related_id, status)
VALUES
-- 管理员账户（密码：admin123，实际应加密存储）
('admin', 'e10adc3949ba59abbe56e057f20f883e', '管理员', 7, '正常'),
('admin2', 'e10adc3949ba59abbe56e057f20f883e', '管理员', 8, '正常'),
-- 前台账户（密码：reception123）
('reception1', '098f6bcd4621d373cade4e832627b4f6', '前台', 4, '正常'),
('reception2', '098f6bcd4621d373cade4e832627b4f6', '前台', 5, '正常'),
('reception3', '098f6bcd4621d373cade4e832627b4f6', '前台', 6, '正常'),
-- 医生账户（密码：doctor123）
('doctor_zhangwei', 'fcea920f7412b5da7be0cf42b8c93759', '医生', 1, '正常'),
('doctor_lina', 'fcea920f7412b5da7be0cf42b8c93759', '医生', 2, '正常'),
-- 患者账户（密码：patient123）
('patient_zhangsan', '2e7e5c8f8c5f0d8d8d8d8d8d8d8d8d8d', '患者', 1, '正常'),
('patient_lisi', '2e7e5c8f8c5f0d8d8d8d8d8d8d8d8d8d', '患者', 2, '正常');

-- 查询验证数据
SELECT '科室数据：' AS Info;
SELECT dept_id, dept_name, location FROM department;

SELECT '医生数据：' AS Info;
SELECT doctor_id, name, title, dept_id FROM doctor LIMIT 5;

SELECT '患者数据：' AS Info;
SELECT patient_id, name, gender, phone, insurance_type FROM patient LIMIT 5;

SELECT '排班数据（今天）：' AS Info;
SELECT s.schedule_id, d.name AS doctor_name, c.clinic_no, s.schedule_date, s.time_slot, s.max_patients, s.booked_count
FROM schedule s
JOIN doctor d ON s.doctor_id = d.doctor_id
JOIN clinic c ON s.clinic_id = c.clinic_id
WHERE s.schedule_date = CURDATE()
LIMIT 10;

SELECT '就诊记录统计：' AS Info;
SELECT status, COUNT(*) AS count FROM visit GROUP BY status;

SELECT '收费统计：' AS Info;
SELECT SUM(total_amount) AS total_revenue, SUM(insurance_amount) AS total_insurance, 
       SUM(self_pay_amount) AS total_self_pay
FROM payment WHERE status = '已支付';

