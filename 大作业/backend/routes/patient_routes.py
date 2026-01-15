# 患者相关路由
from flask import Blueprint, request, jsonify
from models import db, Patient, Appointment, Schedule, Visit, Department, Doctor, Clinic, Prescription, PrescriptionItem
from datetime import datetime, timedelta
from sqlalchemy import or_

patient_bp = Blueprint('patient', __name__)

@patient_bp.route('/api/patients/verify', methods=['POST'])
def verify_patient():
    """患者身份验证（必须姓名和手机号都匹配）"""
    data = request.get_json()
    
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    
    if not name or not phone:
        return jsonify({'success': False, 'message': '请提供姓名和手机号'}), 400
    
    # 精确匹配姓名和手机号
    patient = Patient.query.filter_by(name=name, phone=phone).first()
    
    if not patient:
        return jsonify({'success': False, 'message': '姓名和手机号不匹配，请确认您的身份信息'}), 404
    
    return jsonify({
        'success': True,
        'message': '身份验证成功',
        'data': patient.to_dict()
    })


@patient_bp.route('/api/patients', methods=['GET'])
def get_patients():
    """获取患者列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    search = request.args.get('search', '')
    
    query = Patient.query
    
    # 搜索功能
    if search:
        query = query.filter(
            or_(
                Patient.name.like(f'%{search}%'),
                Patient.phone.like(f'%{search}%'),
                Patient.id_card.like(f'%{search}%')
            )
        )
    
    pagination = query.order_by(Patient.register_time.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'success': True,
        'data': [p.to_dict() for p in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'total_pages': pagination.pages
    })


@patient_bp.route('/api/patients/<int:patient_id>', methods=['GET'])
def get_patient(patient_id):
    """获取患者详细信息"""
    patient = Patient.query.get(patient_id)
    if not patient:
        return jsonify({'success': False, 'message': '患者不存在'}), 404
    
    return jsonify({
        'success': True,
        'data': patient.to_dict()
    })


@patient_bp.route('/api/patients', methods=['POST'])
def create_patient():
    """创建患者（注册）"""
    data = request.get_json()
    
    # 验证必填字段
    required_fields = ['name', 'gender', 'phone']
    for field in required_fields:
        if field not in data:
            return jsonify({'success': False, 'message': f'缺少必填字段: {field}'}), 400
    
    # 检查身份证号是否已存在
    if data.get('id_card'):
        existing = Patient.query.filter_by(id_card=data['id_card']).first()
        if existing:
            return jsonify({'success': False, 'message': '身份证号已注册'}), 400
    
    try:
        patient = Patient(
            name=data['name'],
            gender=data['gender'],
            id_card=data.get('id_card'),
            phone=data['phone'],
            birth_date=datetime.strptime(data['birth_date'], '%Y-%m-%d').date() if data.get('birth_date') else None,
            address=data.get('address'),
            insurance_type=data.get('insurance_type', '自费')
        )
        
        db.session.add(patient)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '注册成功',
            'data': patient.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'注册失败: {str(e)}'}), 500


@patient_bp.route('/api/patients/<int:patient_id>', methods=['PUT'])
def update_patient(patient_id):
    """更新患者信息"""
    patient = Patient.query.get(patient_id)
    if not patient:
        return jsonify({'success': False, 'message': '患者不存在'}), 404
    
    data = request.get_json()
    
    try:
        if 'name' in data:
            patient.name = data['name']
        if 'gender' in data:
            patient.gender = data['gender']
        if 'phone' in data:
            patient.phone = data['phone']
        if 'address' in data:
            patient.address = data['address']
        if 'birth_date' in data and data['birth_date']:
            patient.birth_date = datetime.strptime(data['birth_date'], '%Y-%m-%d').date()
        if 'insurance_type' in data:
            patient.insurance_type = data['insurance_type']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': patient.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'更新失败: {str(e)}'}), 500


@patient_bp.route('/api/departments', methods=['GET'])
def get_departments():
    """获取科室列表"""
    departments = Department.query.all()
    return jsonify({
        'success': True,
        'data': [dept.to_dict() for dept in departments]
    })


@patient_bp.route('/api/schedules', methods=['GET'])
def get_schedules():
    """获取排班信息"""
    dept_id = request.args.get('dept_id', type=int)
    date_str = request.args.get('date')
    
    query = Schedule.query
    
    if dept_id:
        query = query.join(Doctor).filter(Doctor.dept_id == dept_id)
    
    if date_str:
        try:
            schedule_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            query = query.filter(Schedule.schedule_date == schedule_date)
        except ValueError:
            return jsonify({'success': False, 'message': '日期格式错误'}), 400
    else:
        # 默认查询未来7天的排班
        today = datetime.now().date()
        future = today + timedelta(days=7)
        query = query.filter(Schedule.schedule_date.between(today, future))
    
    query = query.filter(Schedule.status == '正常')
    schedules = query.order_by(Schedule.schedule_date, Schedule.time_slot).all()
    
    return jsonify({
        'success': True,
        'data': [s.to_dict() for s in schedules]
    })


@patient_bp.route('/api/appointments', methods=['POST'])
def create_appointment():
    """创建预约"""
    data = request.get_json()
    
    required_fields = ['patient_id', 'schedule_id']
    for field in required_fields:
        if field not in data:
            return jsonify({'success': False, 'message': f'缺少必填字段: {field}'}), 400
    
    try:
        # 检查排班是否可预约
        schedule = Schedule.query.get(data['schedule_id'])
        if not schedule:
            return jsonify({'success': False, 'message': '排班不存在'}), 404
        
        if schedule.status != '正常':
            return jsonify({'success': False, 'message': '该时段不可预约'}), 400
        
        if schedule.booked_count >= schedule.max_patients:
            return jsonify({'success': False, 'message': '预约已满'}), 400
        
        # 创建预约
        appointment = Appointment(
            patient_id=data['patient_id'],
            schedule_id=data['schedule_id'],
            expected_arrival_time=datetime.strptime(data['expected_arrival_time'], '%Y-%m-%d %H:%M:%S') 
                if data.get('expected_arrival_time') else None,
            notes=data.get('notes'),
            status='已确认'
        )
        
        db.session.add(appointment)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '预约成功',
            'data': appointment.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'预约失败: {str(e)}'}), 500


@patient_bp.route('/api/appointments/<int:patient_id>', methods=['GET'])
def get_patient_appointments(patient_id):
    """获取患者的预约记录"""
    status = request.args.get('status')
    
    query = Appointment.query.filter_by(patient_id=patient_id)
    
    if status:
        query = query.filter_by(status=status)
    
    appointments = query.order_by(Appointment.appointment_time.desc()).all()
    
    return jsonify({
        'success': True,
        'data': [a.to_dict() for a in appointments]
    })


@patient_bp.route('/api/appointments/<int:appointment_id>/cancel', methods=['PUT'])
def cancel_appointment(appointment_id):
    """取消预约"""
    appointment = Appointment.query.get(appointment_id)
    if not appointment:
        return jsonify({'success': False, 'message': '预约不存在'}), 404
    
    if appointment.status == '已取消':
        return jsonify({'success': False, 'message': '预约已取消'}), 400
    
    if appointment.status == '已完成':
        return jsonify({'success': False, 'message': '预约已完成，无法取消'}), 400
    
    try:
        appointment.status = '已取消'
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '取消成功'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'取消失败: {str(e)}'}), 500


@patient_bp.route('/api/visits/<int:patient_id>', methods=['GET'])
def get_patient_visits(patient_id):
    """获取患者就诊记录"""
    visits = Visit.query.filter_by(patient_id=patient_id).order_by(Visit.visit_date.desc()).all()
    
    return jsonify({
        'success': True,
        'data': [v.to_dict() for v in visits]
    })


@patient_bp.route('/api/visits/<int:visit_id>/prescriptions', methods=['GET'])
def get_visit_prescriptions(visit_id):
    """获取就诊的处方和药品清单"""
    try:
        visit = Visit.query.get(visit_id)
        if not visit:
            return jsonify({'success': False, 'message': '就诊记录不存在'}), 404
        
        prescriptions = Prescription.query.filter_by(visit_id=visit_id).all()
        
        result = []
        for prescription in prescriptions:
            items = []
            for item in prescription.items:
                items.append({
                    'item_id': item.item_id,
                    'medicine_name': item.medicine_name,
                    'specification': item.specification,
                    'quantity': item.quantity,
                    'unit_price': float(item.unit_price) if item.unit_price else 0.0,
                    'amount': float(item.amount) if item.amount else 0.0,
                    'dosage': item.dosage
                })
            
            result.append({
                'prescription_id': prescription.prescription_id,
                'doctor_name': prescription.doctor.name if prescription.doctor else None,
                'doctor_title': prescription.doctor.title if prescription.doctor else None,
                'total_amount': float(prescription.total_amount) if prescription.total_amount else 0.0,
                'status': prescription.status,
                'created_time': prescription.created_time.isoformat() if prescription.created_time else None,
                'items': items
            })
        
        return jsonify({
            'success': True,
            'data': result
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'查询失败: {str(e)}'}), 500


@patient_bp.route('/api/prescriptions/<int:prescription_id>', methods=['GET'])
def get_prescription_detail(prescription_id):
    """获取处方详细信息（包含药品清单）"""
    try:
        prescription = Prescription.query.get(prescription_id)
        if not prescription:
            return jsonify({'success': False, 'message': '处方不存在'}), 404
        
        items = []
        for item in prescription.items:
            items.append({
                'item_id': item.item_id,
                'medicine_name': item.medicine_name,
                'specification': item.specification,
                'quantity': item.quantity,
                'unit_price': float(item.unit_price) if item.unit_price else 0.0,
                'amount': float(item.amount) if item.amount else 0.0,
                'dosage': item.dosage
            })
        
        return jsonify({
            'success': True,
            'data': {
                'prescription_id': prescription.prescription_id,
                'visit_id': prescription.visit_id,
                'doctor_name': prescription.doctor.name if prescription.doctor else None,
                'doctor_title': prescription.doctor.title if prescription.doctor else None,
                'patient_name': prescription.visit.patient.name if prescription.visit and prescription.visit.patient else None,
                'visit_date': prescription.visit.visit_date.isoformat() if prescription.visit and prescription.visit.visit_date else None,
                'total_amount': float(prescription.total_amount) if prescription.total_amount else 0.0,
                'status': prescription.status,
                'created_time': prescription.created_time.isoformat() if prescription.created_time else None,
                'items': items
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'查询失败: {str(e)}'}), 500

