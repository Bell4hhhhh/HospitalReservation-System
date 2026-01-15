# 数据模型
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class Department(db.Model):
    """科室表"""
    __tablename__ = 'department'
    
    dept_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    dept_name = db.Column(db.String(50), nullable=False, unique=True)
    location = db.Column(db.String(100))
    phone = db.Column(db.String(20))
    description = db.Column(db.Text)
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    def to_dict(self):
        return {
            'dept_id': self.dept_id,
            'dept_name': self.dept_name,
            'location': self.location,
            'phone': self.phone,
            'description': self.description
        }


class Patient(db.Model):
    """患者表"""
    __tablename__ = 'patient'
    
    patient_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(50), nullable=False)
    gender = db.Column(db.Enum('男', '女', '其他'), nullable=False)
    id_card = db.Column(db.String(18), unique=True)
    phone = db.Column(db.String(20), nullable=False)
    birth_date = db.Column(db.Date)
    address = db.Column(db.String(200))
    insurance_type = db.Column(db.Enum('自费', '城镇职工医保', '城乡居民医保', '其他医保'), default='自费')
    register_time = db.Column(db.DateTime, default=datetime.now)
    
    def to_dict(self):
        return {
            'patient_id': self.patient_id,
            'name': self.name,
            'gender': self.gender,
            'id_card': self.id_card,
            'phone': self.phone,
            'birth_date': self.birth_date.isoformat() if self.birth_date else None,
            'address': self.address,
            'insurance_type': self.insurance_type,
            'register_time': self.register_time.isoformat() if self.register_time else None
        }


class Doctor(db.Model):
    """医生表"""
    __tablename__ = 'doctor'
    
    doctor_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    emp_no = db.Column(db.String(20), nullable=False, unique=True)
    name = db.Column(db.String(50), nullable=False)
    gender = db.Column(db.Enum('男', '女'), nullable=False)
    title = db.Column(db.Enum('主任医师', '副主任医师', '主治医师', '住院医师'), nullable=False)
    dept_id = db.Column(db.Integer, db.ForeignKey('department.dept_id'), nullable=False)
    phone = db.Column(db.String(20))
    specialization = db.Column(db.String(200))
    status = db.Column(db.Enum('在职', '休假', '离职'), default='在职')
    hire_date = db.Column(db.Date)
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    department = db.relationship('Department', backref='doctors')
    
    def to_dict(self):
        return {
            'doctor_id': self.doctor_id,
            'emp_no': self.emp_no,
            'name': self.name,
            'gender': self.gender,
            'title': self.title,
            'dept_id': self.dept_id,
            'dept_name': self.department.dept_name if self.department else None,
            'phone': self.phone,
            'specialization': self.specialization,
            'status': self.status,
            'hire_date': self.hire_date.isoformat() if self.hire_date else None
        }


class Clinic(db.Model):
    """诊室表"""
    __tablename__ = 'clinic'
    
    clinic_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    clinic_no = db.Column(db.String(20), nullable=False, unique=True)
    dept_id = db.Column(db.Integer, db.ForeignKey('department.dept_id'), nullable=False)
    location = db.Column(db.String(100))
    status = db.Column(db.Enum('开放', '关闭', '维护中'), default='开放')
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    department = db.relationship('Department', backref='clinics')
    
    def to_dict(self):
        return {
            'clinic_id': self.clinic_id,
            'clinic_no': self.clinic_no,
            'dept_id': self.dept_id,
            'dept_name': self.department.dept_name if self.department else None,
            'location': self.location,
            'status': self.status
        }


class Schedule(db.Model):
    """排班表"""
    __tablename__ = 'schedule'
    
    schedule_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctor.doctor_id'), nullable=False)
    clinic_id = db.Column(db.Integer, db.ForeignKey('clinic.clinic_id'), nullable=False)
    schedule_date = db.Column(db.Date, nullable=False)
    time_slot = db.Column(db.Enum('上午', '下午', '晚上'), nullable=False)
    max_patients = db.Column(db.Integer, default=30)
    booked_count = db.Column(db.Integer, default=0)
    status = db.Column(db.Enum('正常', '停诊', '已满'), default='正常')
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    doctor = db.relationship('Doctor', backref='schedules')
    clinic = db.relationship('Clinic', backref='schedules')
    
    def to_dict(self):
        return {
            'schedule_id': self.schedule_id,
            'doctor_id': self.doctor_id,
            'doctor_name': self.doctor.name if self.doctor else None,
            'doctor_title': self.doctor.title if self.doctor else None,
            'clinic_id': self.clinic_id,
            'clinic_no': self.clinic.clinic_no if self.clinic else None,
            'dept_name': self.doctor.department.dept_name if self.doctor and self.doctor.department else None,
            'schedule_date': self.schedule_date.isoformat() if self.schedule_date else None,
            'time_slot': self.time_slot,
            'max_patients': self.max_patients,
            'booked_count': self.booked_count,
            'available_count': self.max_patients - self.booked_count,
            'status': self.status
        }


class Appointment(db.Model):
    """预约表"""
    __tablename__ = 'appointment'
    
    appointment_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patient.patient_id'), nullable=False)
    schedule_id = db.Column(db.Integer, db.ForeignKey('schedule.schedule_id'), nullable=False)
    appointment_time = db.Column(db.DateTime, default=datetime.now)
    expected_arrival_time = db.Column(db.DateTime)
    status = db.Column(db.Enum('待确认', '已确认', '已取消', '已完成'), default='待确认')
    notes = db.Column(db.Text)
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    patient = db.relationship('Patient', backref='appointments')
    schedule = db.relationship('Schedule', backref='appointments')
    
    def to_dict(self):
        return {
            'appointment_id': self.appointment_id,
            'patient_id': self.patient_id,
            'patient_name': self.patient.name if self.patient else None,
            'patient_phone': self.patient.phone if self.patient else None,
            'schedule_id': self.schedule_id,
            'doctor_name': self.schedule.doctor.name if self.schedule and self.schedule.doctor else None,
            'dept_name': self.schedule.doctor.department.dept_name if self.schedule and self.schedule.doctor and self.schedule.doctor.department else None,
            'clinic_no': self.schedule.clinic.clinic_no if self.schedule and self.schedule.clinic else None,
            'schedule_date': self.schedule.schedule_date.isoformat() if self.schedule and self.schedule.schedule_date else None,
            'time_slot': self.schedule.time_slot if self.schedule else None,
            'appointment_time': self.appointment_time.isoformat() if self.appointment_time else None,
            'expected_arrival_time': self.expected_arrival_time.isoformat() if self.expected_arrival_time else None,
            'status': self.status,
            'notes': self.notes
        }


class Visit(db.Model):
    """就诊记录表"""
    __tablename__ = 'visit'
    
    visit_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patient.patient_id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctor.doctor_id'), nullable=False)
    clinic_id = db.Column(db.Integer, db.ForeignKey('clinic.clinic_id'), nullable=False)
    appointment_id = db.Column(db.Integer, db.ForeignKey('appointment.appointment_id'))
    visit_date = db.Column(db.Date, nullable=False)
    arrival_time = db.Column(db.DateTime)
    start_time = db.Column(db.DateTime)
    end_time = db.Column(db.DateTime)
    chief_complaint = db.Column(db.Text)
    diagnosis = db.Column(db.Text)
    treatment_advice = db.Column(db.Text)
    status = db.Column(db.Enum('等待中', '就诊中', '已完成', '已离院'), default='等待中')
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    patient = db.relationship('Patient', backref='visits')
    doctor = db.relationship('Doctor', backref='visits')
    clinic = db.relationship('Clinic', backref='visits')
    appointment = db.relationship('Appointment', backref='visit', uselist=False)
    
    def to_dict(self):
        return {
            'visit_id': self.visit_id,
            'patient_id': self.patient_id,
            'patient_name': self.patient.name if self.patient else None,
            'patient_phone': self.patient.phone if self.patient else None,
            'patient_gender': self.patient.gender if self.patient else None,
            'doctor_id': self.doctor_id,
            'doctor_name': self.doctor.name if self.doctor else None,
            'doctor_title': self.doctor.title if self.doctor else None,
            'clinic_id': self.clinic_id,
            'clinic_no': self.clinic.clinic_no if self.clinic else None,
            'dept_name': self.doctor.department.dept_name if self.doctor and self.doctor.department else None,
            'appointment_id': self.appointment_id,
            'visit_date': self.visit_date.isoformat() if self.visit_date else None,
            'arrival_time': self.arrival_time.isoformat() if self.arrival_time else None,
            'start_time': self.start_time.isoformat() if self.start_time else None,
            'end_time': self.end_time.isoformat() if self.end_time else None,
            'chief_complaint': self.chief_complaint,
            'diagnosis': self.diagnosis,
            'treatment_advice': self.treatment_advice,
            'status': self.status
        }


class Prescription(db.Model):
    """处方表"""
    __tablename__ = 'prescription'
    
    prescription_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    visit_id = db.Column(db.Integer, db.ForeignKey('visit.visit_id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctor.doctor_id'), nullable=False)
    total_amount = db.Column(db.Numeric(10, 2), default=0.00)
    status = db.Column(db.Enum('未缴费', '已缴费', '已取消'), default='未缴费')
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    visit = db.relationship('Visit', backref='prescriptions')
    doctor = db.relationship('Doctor', backref='prescriptions')
    
    def to_dict(self):
        return {
            'prescription_id': self.prescription_id,
            'visit_id': self.visit_id,
            'doctor_id': self.doctor_id,
            'doctor_name': self.doctor.name if self.doctor else None,
            'total_amount': float(self.total_amount) if self.total_amount else 0.0,
            'status': self.status,
            'created_time': self.created_time.isoformat() if self.created_time else None
        }


class PrescriptionItem(db.Model):
    """处方明细表"""
    __tablename__ = 'prescription_item'
    
    item_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    prescription_id = db.Column(db.Integer, db.ForeignKey('prescription.prescription_id'), nullable=False)
    medicine_name = db.Column(db.String(100), nullable=False)
    specification = db.Column(db.String(50))
    quantity = db.Column(db.Integer, nullable=False)
    unit_price = db.Column(db.Numeric(10, 2), nullable=False)
    amount = db.Column(db.Numeric(10, 2), nullable=False)
    dosage = db.Column(db.String(200))
    
    prescription = db.relationship('Prescription', backref='items')
    
    def to_dict(self):
        return {
            'item_id': self.item_id,
            'prescription_id': self.prescription_id,
            'medicine_name': self.medicine_name,
            'specification': self.specification,
            'quantity': self.quantity,
            'unit_price': float(self.unit_price) if self.unit_price else 0.0,
            'amount': float(self.amount) if self.amount else 0.0,
            'dosage': self.dosage
        }


class Employee(db.Model):
    """员工表"""
    __tablename__ = 'employee'
    
    employee_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    emp_no = db.Column(db.String(20), nullable=False, unique=True)
    name = db.Column(db.String(50), nullable=False)
    gender = db.Column(db.Enum('男', '女'), nullable=False)
    position = db.Column(db.Enum('医生', '护士', '前台', '管理员', '药剂师', '其他'), nullable=False)
    dept_id = db.Column(db.Integer, db.ForeignKey('department.dept_id'))
    phone = db.Column(db.String(20))
    hire_date = db.Column(db.Date)
    status = db.Column(db.Enum('在职', '休假', '离职'), default='在职')
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    department = db.relationship('Department', backref='employees')
    
    def to_dict(self):
        return {
            'employee_id': self.employee_id,
            'emp_no': self.emp_no,
            'name': self.name,
            'gender': self.gender,
            'position': self.position,
            'dept_id': self.dept_id,
            'dept_name': self.department.dept_name if self.department else None,
            'phone': self.phone,
            'hire_date': self.hire_date.isoformat() if self.hire_date else None,
            'status': self.status
        }


class Payment(db.Model):
    """收费记录表"""
    __tablename__ = 'payment'
    
    payment_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    visit_id = db.Column(db.Integer, db.ForeignKey('visit.visit_id'), nullable=False)
    patient_id = db.Column(db.Integer, db.ForeignKey('patient.patient_id'), nullable=False)
    registration_fee = db.Column(db.Numeric(10, 2), default=0.00)
    consultation_fee = db.Column(db.Numeric(10, 2), default=0.00)
    medicine_fee = db.Column(db.Numeric(10, 2), default=0.00)
    examination_fee = db.Column(db.Numeric(10, 2), default=0.00)
    total_amount = db.Column(db.Numeric(10, 2), nullable=False)
    insurance_amount = db.Column(db.Numeric(10, 2), default=0.00)
    self_pay_amount = db.Column(db.Numeric(10, 2), nullable=False)
    payment_method = db.Column(db.Enum('现金', '支付宝', '微信', '银行卡', '医保卡'), nullable=False)
    cashier_id = db.Column(db.Integer, db.ForeignKey('employee.employee_id'))
    status = db.Column(db.Enum('待支付', '已支付', '已退费'), default='待支付')
    payment_time = db.Column(db.DateTime, default=datetime.now)
    
    visit = db.relationship('Visit', backref='payments')
    patient = db.relationship('Patient', backref='payments')
    cashier = db.relationship('Employee', backref='handled_payments')
    
    def to_dict(self):
        return {
            'payment_id': self.payment_id,
            'visit_id': self.visit_id,
            'patient_id': self.patient_id,
            'patient_name': self.patient.name if self.patient else None,
            'registration_fee': float(self.registration_fee) if self.registration_fee else 0.0,
            'consultation_fee': float(self.consultation_fee) if self.consultation_fee else 0.0,
            'medicine_fee': float(self.medicine_fee) if self.medicine_fee else 0.0,
            'examination_fee': float(self.examination_fee) if self.examination_fee else 0.0,
            'total_amount': float(self.total_amount) if self.total_amount else 0.0,
            'insurance_amount': float(self.insurance_amount) if self.insurance_amount else 0.0,
            'self_pay_amount': float(self.self_pay_amount) if self.self_pay_amount else 0.0,
            'payment_method': self.payment_method,
            'cashier_id': self.cashier_id,
            'cashier_name': self.cashier.name if self.cashier else None,
            'status': self.status,
            'payment_time': self.payment_time.isoformat() if self.payment_time else None
        }


class UserAccount(db.Model):
    """用户账户表"""
    __tablename__ = 'user_account'
    
    user_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    username = db.Column(db.String(50), nullable=False, unique=True)
    password = db.Column(db.String(255), nullable=False)
    user_type = db.Column(db.Enum('患者', '前台', '医生', '管理员'), nullable=False)
    related_id = db.Column(db.Integer)
    status = db.Column(db.Enum('正常', '禁用'), default='正常')
    last_login = db.Column(db.DateTime)
    created_time = db.Column(db.DateTime, default=datetime.now)
    
    def to_dict(self):
        return {
            'user_id': self.user_id,
            'username': self.username,
            'user_type': self.user_type,
            'related_id': self.related_id,
            'status': self.status,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }

