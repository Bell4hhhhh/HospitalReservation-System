# 医生端路由
from flask import Blueprint, request, jsonify
from models import db, Doctor, Visit, Prescription, PrescriptionItem, Schedule
from datetime import datetime, date
from sqlalchemy import and_

doctor_bp = Blueprint('doctor', __name__, url_prefix='/api/doctor')

# 获取医生信息
@doctor_bp.route('/profile/<int:doctor_id>', methods=['GET'])
def get_doctor_profile(doctor_id):
    """获取医生详细信息"""
    try:
        doctor = Doctor.query.get(doctor_id)
        if not doctor:
            return jsonify({'success': False, 'message': '医生不存在'}), 404
        
        return jsonify({
            'success': True,
            'data': {
                'doctor_id': doctor.doctor_id,
                'name': doctor.name,
                'gender': doctor.gender,
                'title': doctor.title,
                'dept_id': doctor.dept_id,
                'dept_name': doctor.department.dept_name if doctor.department else None,
                'phone': doctor.phone,
                'status': doctor.status
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 获取医生的患者列表
@doctor_bp.route('/<int:doctor_id>/patients', methods=['GET'])
def get_doctor_patients(doctor_id):
    """获取医生的患者列表"""
    try:
        visit_date = request.args.get('date', date.today().isoformat())
        status = request.args.get('status')
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        
        query = Visit.query.filter(
            Visit.doctor_id == doctor_id,
            db.func.date(Visit.arrival_time) == visit_date
        )
        
        if status:
            query = query.filter(Visit.status == status)
        
        query = query.order_by(Visit.arrival_time.asc())
        
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        visits = []
        for visit in pagination.items:
            visits.append({
                'visit_id': visit.visit_id,
                'patient_name': visit.patient.name if visit.patient else '未知',
                'patient_gender': visit.patient.gender if visit.patient else '未知',
                'patient_phone': visit.patient.phone if visit.patient else '未知',
                'patient_birth_date': visit.patient.birth_date.isoformat() if visit.patient and visit.patient.birth_date else None,
                'patient_insurance': visit.patient.insurance_type if visit.patient else None,
                'dept_name': visit.department.dept_name if visit.department else None,
                'doctor_name': visit.doctor.name if visit.doctor else None,
                'clinic_no': visit.clinic.clinic_no if visit.clinic else None,
                'arrival_time': visit.arrival_time.isoformat() if visit.arrival_time else None,
                'status': visit.status,
                'chief_complaint': visit.chief_complaint,
                'diagnosis': visit.diagnosis,
                'treatment_advice': visit.treatment_advice
            })
        
        return jsonify({
            'success': True,
            'data': visits,
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': pagination.total,
                'pages': pagination.pages
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 更新诊疗记录
@doctor_bp.route('/visits/<int:visit_id>', methods=['PUT'])
def update_visit_diagnosis(visit_id):
    """更新就诊诊疗信息"""
    try:
        visit = Visit.query.get(visit_id)
        if not visit:
            return jsonify({'success': False, 'message': '就诊记录不存在'}), 404
        
        data = request.get_json()
        
        if 'status' in data:
            visit.status = data['status']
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
            'data': {
                'visit_id': visit.visit_id,
                'status': visit.status
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

# 创建处方
@doctor_bp.route('/prescriptions', methods=['POST'])
def create_prescription():
    """创建处方"""
    try:
        data = request.get_json()
        
        visit_id = data.get('visit_id')
        doctor_id = data.get('doctor_id')
        items = data.get('items', [])
        
        # 🔥 添加详细的调试日志
        print("=" * 50)
        print("接收到处方创建请求")
        print(f"就诊ID: {visit_id}")
        print(f"医生ID: {doctor_id}")
        print(f"药品明细数量: {len(items)}")
        for i, item in enumerate(items, 1):
            print(f"  药品{i}: {item.get('name')} | 数量:{item.get('quantity')} | 单价:{item.get('unit_price')} | 金额:{item.get('amount')}")
        
        if not visit_id or not doctor_id or not items:
            return jsonify({'success': False, 'message': '缺少必要参数'}), 400
        
        # 检查就诊记录
        visit = Visit.query.get(visit_id)
        if not visit:
            return jsonify({'success': False, 'message': '就诊记录不存在'}), 404
        
        # 🔥 注意：不在这里计算总金额，让数据库触发器自动计算
        # 因为 trg_after_prescription_item_insert 触发器会在插入明细时自动累加
        print(f"前端发送的药品明细数量: {len(items)}")
        frontend_total = sum(item.get('amount', 0) for item in items)
        print(f"前端计算的总金额: {frontend_total}")
        print("=" * 50)
        
        # 创建处方（total_amount初始为0，由触发器自动计算）
        prescription = Prescription(
            visit_id=visit_id,
            doctor_id=doctor_id,
            total_amount=0,  # 🔥 改为0，让触发器计算
            status='未缴费'
        )
        
        db.session.add(prescription)
        db.session.flush()  # 获取处方ID
        
        # 创建处方明细
        for item in items:
            presc_item = PrescriptionItem(
                prescription_id=prescription.prescription_id,
                medicine_name=item.get('name'),
                specification=item.get('specification'),
                quantity=item.get('quantity', 1),
                unit_price=item.get('unit_price', 0),
                amount=item.get('amount', 0),
                dosage=item.get('dosage')
            )
            db.session.add(presc_item)
        
        db.session.commit()
        
        # 🔥 刷新对象以获取触发器更新后的total_amount
        db.session.refresh(prescription)
        
        print(f"触发器计算后的总金额: {prescription.total_amount}")
        print(f"前端计算: {frontend_total}, 触发器计算: {prescription.total_amount}, 是否一致: {abs(float(prescription.total_amount) - frontend_total) < 0.01}")
        
        return jsonify({
            'success': True,
            'message': '处方创建成功',
            'data': {
                'prescription_id': prescription.prescription_id,
                'total_amount': float(prescription.total_amount)
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

# 获取处方列表
@doctor_bp.route('/prescriptions', methods=['GET'])
def get_prescriptions():
    """获取处方列表"""
    try:
        doctor_id = request.args.get('doctor_id')
        visit_id = request.args.get('visit_id')
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        
        query = Prescription.query
        
        if doctor_id:
            query = query.filter(Prescription.doctor_id == doctor_id)
        if visit_id:
            query = query.filter(Prescription.visit_id == visit_id)
        
        query = query.order_by(Prescription.created_time.desc())
        
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        
        prescriptions = []
        for presc in pagination.items:
            prescriptions.append({
                'prescription_id': presc.prescription_id,
                'visit_id': presc.visit_id,
                'doctor_id': presc.doctor_id,
                'doctor_name': presc.doctor.name if presc.doctor else None,
                'patient_name': presc.visit.patient.name if presc.visit and presc.visit.patient else None,
                'total_amount': float(presc.total_amount) if presc.total_amount else 0,
                'created_time': presc.created_time.isoformat() if presc.created_time else None,
                'status': presc.status
            })
        
        return jsonify({
            'success': True,
            'data': prescriptions,
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': pagination.total,
                'pages': pagination.pages
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 获取处方详情
@doctor_bp.route('/prescriptions/<int:prescription_id>', methods=['GET'])
def get_prescription_detail(prescription_id):
    """获取处方详细信息"""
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
                'unit_price': float(item.unit_price) if item.unit_price else 0,
                'amount': float(item.amount) if item.amount else 0,
                'dosage': item.dosage
            })
        
        return jsonify({
            'success': True,
            'data': {
                'prescription_id': prescription.prescription_id,
                'visit_id': prescription.visit_id,
                'doctor_id': prescription.doctor_id,
                'doctor_name': prescription.doctor.name if prescription.doctor else None,
                'patient_name': prescription.visit.patient.name if prescription.visit and prescription.visit.patient else None,
                'total_amount': float(prescription.total_amount) if prescription.total_amount else 0,
                'created_time': prescription.created_time.isoformat() if prescription.created_time else None,
                'status': prescription.status,
                'items': items
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# 获取医生排班
@doctor_bp.route('/<int:doctor_id>/schedules', methods=['GET'])
def get_doctor_schedules(doctor_id):
    """获取医生排班"""
    try:
        start_date = request.args.get('start_date', date.today().isoformat())
        end_date = request.args.get('end_date')
        
        query = Schedule.query.filter(Schedule.doctor_id == doctor_id)
        
        if start_date:
            query = query.filter(Schedule.schedule_date >= start_date)
        if end_date:
            query = query.filter(Schedule.schedule_date <= end_date)
        
        query = query.order_by(Schedule.schedule_date, Schedule.time_slot)
        
        schedules = []
        for schedule in query.all():
            schedules.append({
                'schedule_id': schedule.schedule_id,
                'doctor_id': schedule.doctor_id,
                'doctor_name': schedule.doctor.name if schedule.doctor else None,
                'clinic_id': schedule.clinic_id,
                'clinic_no': schedule.clinic.clinic_no if schedule.clinic else None,
                'schedule_date': schedule.schedule_date.isoformat() if schedule.schedule_date else None,
                'time_slot': schedule.time_slot,
                'max_patients': schedule.max_patients,
                'booked_count': schedule.booked_count,
                'status': schedule.status
            })
        
        return jsonify({
            'success': True,
            'data': schedules
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

