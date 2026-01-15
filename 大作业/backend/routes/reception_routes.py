# 前台相关路由
from flask import Blueprint, request, jsonify
from models import db, Patient, Visit, Appointment, Schedule, Doctor, Clinic, Payment, Employee, Prescription
from datetime import datetime, timedelta
from sqlalchemy import or_, and_

reception_bp = Blueprint('reception', __name__)

@reception_bp.route('/api/reception/register', methods=['POST'])
def register_visit():
    """到院登记（直接挂号或基于预约）"""
    data = request.get_json()
    
    try:
        # 如果有预约ID，基于预约登记
        if data.get('appointment_id'):
            appointment = Appointment.query.get(data['appointment_id'])
            if not appointment:
                return jsonify({'success': False, 'message': '预约不存在'}), 404
            
            if appointment.status != '已确认':
                return jsonify({'success': False, 'message': '预约状态不正确'}), 400
            
            # 获取排班信息
            schedule = appointment.schedule
            
            visit = Visit(
                patient_id=appointment.patient_id,
                doctor_id=schedule.doctor_id,
                clinic_id=schedule.clinic_id,
                appointment_id=appointment.appointment_id,
                visit_date=datetime.now().date(),
                arrival_time=datetime.now(),
                status='等待中'
            )
            
            # 更新预约状态
            appointment.status = '已完成'
            
        else:
            # 直接挂号
            required_fields = ['patient_id', 'doctor_id', 'clinic_id']
            for field in required_fields:
                if field not in data:
                    return jsonify({'success': False, 'message': f'缺少必填字段: {field}'}), 400
            
            visit = Visit(
                patient_id=data['patient_id'],
                doctor_id=data['doctor_id'],
                clinic_id=data['clinic_id'],
                visit_date=datetime.now().date(),
                arrival_time=datetime.now(),
                status='等待中'
            )
        
        db.session.add(visit)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '登记成功',
            'data': visit.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'登记失败: {str(e)}'}), 500


@reception_bp.route('/api/reception/visits', methods=['GET'])
def get_visits():
    """查看就诊列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')
    date_str = request.args.get('date')
    search = request.args.get('search', '')
    
    query = Visit.query
    
    # 状态筛选
    if status:
        query = query.filter(Visit.status == status)
    
    # 日期筛选
    if date_str:
        try:
            visit_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            query = query.filter(Visit.visit_date == visit_date)
        except ValueError:
            return jsonify({'success': False, 'message': '日期格式错误'}), 400
    else:
        # 默认查询今天的
        query = query.filter(Visit.visit_date == datetime.now().date())
    
    # 搜索功能
    if search:
        query = query.join(Patient).filter(
            or_(
                Patient.name.like(f'%{search}%'),
                Patient.phone.like(f'%{search}%')
            )
        )
    
    pagination = query.order_by(Visit.arrival_time.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'success': True,
        'data': [v.to_dict() for v in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'total_pages': pagination.pages
    })


@reception_bp.route('/api/reception/visits/<int:visit_id>', methods=['PUT'])
def update_visit(visit_id):
    """更新就诊状态"""
    visit = Visit.query.get(visit_id)
    if not visit:
        return jsonify({'success': False, 'message': '就诊记录不存在'}), 404
    
    data = request.get_json()
    
    try:
        if 'status' in data:
            visit.status = data['status']
            
            if data['status'] == '就诊中' and not visit.start_time:
                visit.start_time = datetime.now()
            elif data['status'] == '已完成' and not visit.end_time:
                visit.end_time = datetime.now()
        
        if 'chief_complaint' in data:
            visit.chief_complaint = data['chief_complaint']
        if 'diagnosis' in data:
            visit.diagnosis = data['diagnosis']
        if 'treatment_advice' in data:
            visit.treatment_advice = data['treatment_advice']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': visit.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'更新失败: {str(e)}'}), 500


@reception_bp.route('/api/reception/payment', methods=['POST'])
def create_payment():
    """创建收费记录"""
    data = request.get_json()
    
    required_fields = ['visit_id', 'payment_method', 'cashier_id']
    for field in required_fields:
        if field not in data:
            return jsonify({'success': False, 'message': f'缺少必填字段: {field}'}), 400
    
    try:
        visit = Visit.query.get(data['visit_id'])
        if not visit:
            return jsonify({'success': False, 'message': '就诊记录不存在'}), 404
        
        # 检查是否已经支付
        existing_payment = Payment.query.filter_by(
            visit_id=data['visit_id'], 
            status='已支付'
        ).first()
        if existing_payment:
            return jsonify({'success': False, 'message': '该就诊已支付'}), 400
        
        patient = visit.patient
        
        # 获取费用
        registration_fee = data.get('registration_fee', 10.00)
        consultation_fee = data.get('consultation_fee', 30.00)
        medicine_fee = data.get('medicine_fee', 0.00)
        examination_fee = data.get('examination_fee', 0.00)
        
        # 计算总金额
        total_amount = registration_fee + consultation_fee + medicine_fee + examination_fee
        
        # 计算医保支付比例
        insurance_rate = {
            '城镇职工医保': 0.80,
            '城乡居民医保': 0.60,
            '其他医保': 0.50,
            '自费': 0.00
        }.get(patient.insurance_type, 0.00)
        
        # 计算医保支付金额（挂号费不报销）
        insurance_amount = (consultation_fee + medicine_fee + examination_fee) * insurance_rate
        self_pay_amount = total_amount - insurance_amount
        
        payment = Payment(
            visit_id=data['visit_id'],
            patient_id=visit.patient_id,
            registration_fee=registration_fee,
            consultation_fee=consultation_fee,
            medicine_fee=medicine_fee,
            examination_fee=examination_fee,
            total_amount=total_amount,
            insurance_amount=insurance_amount,
            self_pay_amount=self_pay_amount,
            payment_method=data['payment_method'],
            cashier_id=data['cashier_id'],
            status='已支付',
            payment_time=datetime.now()
        )
        
        db.session.add(payment)
        
        # 更新该就诊的所有处方状态为"已缴费"
        Prescription.query.filter_by(visit_id=data['visit_id']).update({'status': '已缴费'})
        
        # 更新就诊状态为"已离院"（触发器也会自动更新，这里双重保险）
        visit.status = '已离院'
        if not visit.end_time:
            visit.end_time = datetime.now()
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'收费成功，应收金额：{self_pay_amount:.2f}元',
            'data': payment.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'收费失败: {str(e)}'}), 500


@reception_bp.route('/api/reception/appointments', methods=['GET'])
def get_appointments():
    """查看预约列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')
    date_str = request.args.get('date')
    
    query = Appointment.query.join(Schedule)
    
    # 状态筛选（如果不指定状态，显示所有状态的预约）
    if status:
        query = query.filter(Appointment.status == status)
    
    # 日期筛选
    if date_str:
        try:
            schedule_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            query = query.filter(Schedule.schedule_date == schedule_date)
        except ValueError:
            return jsonify({'success': False, 'message': '日期格式错误'}), 400
    else:
        # 默认查询今天和未来7天的预约
        today = datetime.now().date()
        future_date = today + timedelta(days=7)
        query = query.filter(Schedule.schedule_date >= today).filter(Schedule.schedule_date <= future_date)
    
    # 按预约ID降序排列，确保显示所有预约
    pagination = query.order_by(Appointment.appointment_id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'success': True,
        'data': [a.to_dict() for a in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'total_pages': pagination.pages
    })


@reception_bp.route('/api/reception/doctors', methods=['GET'])
def get_doctors():
    """获取医生列表（用于挂号）"""
    dept_id = request.args.get('dept_id', type=int)
    
    query = Doctor.query.filter_by(status='在职')
    
    if dept_id:
        query = query.filter_by(dept_id=dept_id)
    
    doctors = query.all()
    
    return jsonify({
        'success': True,
        'data': [d.to_dict() for d in doctors]
    })


@reception_bp.route('/api/reception/clinics', methods=['GET'])
def get_clinics():
    """获取诊室列表"""
    dept_id = request.args.get('dept_id', type=int)
    
    query = Clinic.query.filter_by(status='开放')
    
    if dept_id:
        query = query.filter_by(dept_id=dept_id)
    
    clinics = query.all()
    
    return jsonify({
        'success': True,
        'data': [c.to_dict() for c in clinics]
    })

