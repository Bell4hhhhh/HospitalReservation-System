# 管理员相关路由
from flask import Blueprint, request, jsonify
from models import db, Doctor, Employee, Schedule, Payment, Visit, Department, Clinic, Appointment
from datetime import datetime, timedelta
from sqlalchemy import func, and_

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/api/admin/schedules', methods=['GET'])
def get_schedules():
    """获取排班列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    dept_id = request.args.get('dept_id', type=int)
    date_str = request.args.get('date')
    doctor_id = request.args.get('doctor_id', type=int)
    
    query = Schedule.query.join(Doctor).join(Department, Doctor.dept_id == Department.dept_id
    ).join(Clinic, Schedule.clinic_id == Clinic.clinic_id)
    
    if dept_id:
        query = query.filter(Doctor.dept_id == dept_id)
    
    if doctor_id:
        query = query.filter(Schedule.doctor_id == doctor_id)
    
    if date_str:
        try:
            schedule_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            query = query.filter(Schedule.schedule_date == schedule_date)
        except ValueError:
            return jsonify({'success': False, 'message': '日期格式错误'}), 400
    
    pagination = query.order_by(Schedule.schedule_date.desc(), Schedule.time_slot).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    schedules = []
    for schedule in pagination.items:
        schedules.append({
            'schedule_id': schedule.schedule_id,
            'doctor_id': schedule.doctor_id,
            'doctor_name': schedule.doctor.name if schedule.doctor else None,
            'dept_id': schedule.doctor.dept_id if schedule.doctor else None,
            'dept_name': schedule.doctor.department.dept_name if schedule.doctor and schedule.doctor.department else None,
            'clinic_id': schedule.clinic_id,
            'clinic_no': schedule.clinic.clinic_no if schedule.clinic else None,
            'schedule_date': schedule.schedule_date.isoformat() if schedule.schedule_date else None,
            'time_slot': schedule.time_slot,
            'max_patients': schedule.max_patients,
            'booked_count': schedule.booked_count,
            'status': schedule.status,
            'created_time': schedule.created_time.isoformat() if schedule.created_time else None
        })
    
    return jsonify({
        'success': True,
        'data': schedules,
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'total_pages': pagination.pages
    })


@admin_bp.route('/api/admin/schedules', methods=['POST'])
def create_schedule():
    """创建排班"""
    data = request.get_json()
    
    required_fields = ['doctor_id', 'clinic_id', 'schedule_date', 'time_slot']
    for field in required_fields:
        if field not in data:
            return jsonify({'success': False, 'message': f'缺少必填字段: {field}'}), 400
    
    try:
        # 检查是否已存在该排班
        existing = Schedule.query.filter_by(
            doctor_id=data['doctor_id'],
            schedule_date=datetime.strptime(data['schedule_date'], '%Y-%m-%d').date(),
            time_slot=data['time_slot']
        ).first()
        
        if existing:
            return jsonify({'success': False, 'message': '该时段排班已存在'}), 400
        
        schedule = Schedule(
            doctor_id=data['doctor_id'],
            clinic_id=data['clinic_id'],
            schedule_date=datetime.strptime(data['schedule_date'], '%Y-%m-%d').date(),
            time_slot=data['time_slot'],
            max_patients=data.get('max_patients', 30),
            status='正常'
        )
        
        db.session.add(schedule)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '排班创建成功',
            'data': schedule.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'创建失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/schedules/<int:schedule_id>', methods=['PUT'])
def update_schedule(schedule_id):
    """更新排班"""
    schedule = Schedule.query.get(schedule_id)
    if not schedule:
        return jsonify({'success': False, 'message': '排班不存在'}), 404
    
    data = request.get_json()
    
    try:
        # 检查是否修改了医生、日期或时间段，如果修改了需要检查冲突
        if ('doctor_id' in data and data['doctor_id'] != schedule.doctor_id) or \
           ('schedule_date' in data and data['schedule_date'] != str(schedule.schedule_date)) or \
           ('time_slot' in data and data['time_slot'] != schedule.time_slot):
            
            check_doctor_id = data.get('doctor_id', schedule.doctor_id)
            check_date = datetime.strptime(data.get('schedule_date', str(schedule.schedule_date)), '%Y-%m-%d').date()
            check_time_slot = data.get('time_slot', schedule.time_slot)
            
            # 检查是否存在冲突（排除当前排班）
            existing = Schedule.query.filter(
                Schedule.schedule_id != schedule_id,
                Schedule.doctor_id == check_doctor_id,
                Schedule.schedule_date == check_date,
                Schedule.time_slot == check_time_slot
            ).first()
            
            if existing:
                return jsonify({'success': False, 'message': '该时段排班已存在'}), 400
        
        # 更新字段
        if 'doctor_id' in data:
            schedule.doctor_id = data['doctor_id']
        if 'clinic_id' in data:
            schedule.clinic_id = data['clinic_id']
        if 'schedule_date' in data:
            schedule.schedule_date = datetime.strptime(data['schedule_date'], '%Y-%m-%d').date()
        if 'time_slot' in data:
            schedule.time_slot = data['time_slot']
        if 'max_patients' in data:
            schedule.max_patients = data['max_patients']
        if 'status' in data:
            schedule.status = data['status']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': schedule.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'更新失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/schedules/<int:schedule_id>', methods=['DELETE'])
def delete_schedule(schedule_id):
    """删除排班"""
    schedule = Schedule.query.get(schedule_id)
    if not schedule:
        return jsonify({'success': False, 'message': '排班不存在'}), 404
    
    # 检查是否有预约
    if schedule.booked_count > 0:
        return jsonify({'success': False, 'message': '该排班已有预约，无法删除'}), 400
    
    try:
        db.session.delete(schedule)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '删除成功'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'删除失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/statistics/revenue', methods=['GET'])
def get_revenue_statistics():
    """收入统计"""
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    dept_id = request.args.get('dept_id', type=int)
    
    try:
        query = db.session.query(
            func.date(Payment.payment_time).label('payment_date'),
            func.count(Payment.payment_id).label('visit_count'),
            func.sum(Payment.registration_fee).label('total_registration'),
            func.sum(Payment.consultation_fee).label('total_consultation'),
            func.sum(Payment.medicine_fee).label('total_medicine'),
            func.sum(Payment.examination_fee).label('total_examination'),
            func.sum(Payment.total_amount).label('total_revenue'),
            func.sum(Payment.insurance_amount).label('total_insurance'),
            func.sum(Payment.self_pay_amount).label('total_self_pay')
        ).filter(Payment.status == '已支付')
        
        if start_date:
            query = query.filter(Payment.payment_time >= datetime.strptime(start_date, '%Y-%m-%d'))
        if end_date:
            query = query.filter(Payment.payment_time <= datetime.strptime(end_date + ' 23:59:59', '%Y-%m-%d %H:%M:%S'))
        
        if dept_id:
            query = query.join(Visit).join(Doctor).filter(Doctor.dept_id == dept_id)
        
        results = query.group_by(func.date(Payment.payment_time)).order_by(func.date(Payment.payment_time).desc()).all()
        
        data = []
        for row in results:
            data.append({
                'payment_date': row.payment_date.isoformat() if row.payment_date else None,
                'visit_count': row.visit_count or 0,
                'total_registration': float(row.total_registration or 0),
                'total_consultation': float(row.total_consultation or 0),
                'total_medicine': float(row.total_medicine or 0),
                'total_examination': float(row.total_examination or 0),
                'total_revenue': float(row.total_revenue or 0),
                'total_insurance': float(row.total_insurance or 0),
                'total_self_pay': float(row.total_self_pay or 0)
            })
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'查询失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/statistics/department', methods=['GET'])
def get_department_statistics():
    """科室统计"""
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    
    try:
        query = db.session.query(
            Department.dept_name,
            func.count(func.distinct(Visit.visit_id)).label('visit_count'),
            func.count(func.distinct(Visit.patient_id)).label('patient_count'),
            func.coalesce(func.sum(Payment.total_amount), 0).label('total_revenue'),
            func.coalesce(func.avg(Payment.total_amount), 0).label('avg_revenue_per_visit')
        ).outerjoin(Doctor, Department.dept_id == Doctor.dept_id
        ).outerjoin(Visit, Doctor.doctor_id == Visit.doctor_id
        ).outerjoin(Payment, and_(Visit.visit_id == Payment.visit_id, Payment.status == '已支付'))
        
        if start_date:
            query = query.filter(Visit.visit_date >= datetime.strptime(start_date, '%Y-%m-%d').date())
        if end_date:
            query = query.filter(Visit.visit_date <= datetime.strptime(end_date, '%Y-%m-%d').date())
        
        results = query.group_by(Department.dept_id, Department.dept_name).order_by(func.sum(Payment.total_amount).desc()).all()
        
        data = []
        for row in results:
            data.append({
                'dept_name': row.dept_name,
                'visit_count': row.visit_count or 0,
                'patient_count': row.patient_count or 0,
                'total_revenue': float(row.total_revenue or 0),
                'avg_revenue_per_visit': float(row.avg_revenue_per_visit or 0)
            })
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'查询失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/statistics/doctor', methods=['GET'])
def get_doctor_statistics():
    """医生工作量统计"""
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    dept_id = request.args.get('dept_id', type=int)
    
    try:
        query = db.session.query(
            Doctor.doctor_id,
            Doctor.name.label('doctor_name'),
            Doctor.title,
            Department.dept_name,
            func.count(Visit.visit_id).label('visit_count'),
            func.count(func.distinct(Visit.patient_id)).label('patient_count'),
            func.coalesce(func.sum(Payment.total_amount), 0).label('total_revenue')
        ).join(Department, Doctor.dept_id == Department.dept_id
        ).outerjoin(Visit, Doctor.doctor_id == Visit.doctor_id
        ).outerjoin(Payment, and_(Visit.visit_id == Payment.visit_id, Payment.status == '已支付')
        ).filter(Doctor.status == '在职')
        
        if start_date:
            query = query.filter(Visit.visit_date >= datetime.strptime(start_date, '%Y-%m-%d').date())
        if end_date:
            query = query.filter(Visit.visit_date <= datetime.strptime(end_date, '%Y-%m-%d').date())
        if dept_id:
            query = query.filter(Doctor.dept_id == dept_id)
        
        results = query.group_by(Doctor.doctor_id, Doctor.name, Doctor.title, Department.dept_name
        ).order_by(func.count(Visit.visit_id).desc()).all()
        
        data = []
        for row in results:
            data.append({
                'doctor_id': row.doctor_id,
                'doctor_name': row.doctor_name,
                'title': row.title,
                'dept_name': row.dept_name,
                'visit_count': row.visit_count or 0,
                'patient_count': row.patient_count or 0,
                'total_revenue': float(row.total_revenue or 0)
            })
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'查询失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/doctors', methods=['GET'])
def get_doctors():
    """获取医生列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    dept_id = request.args.get('dept_id', type=int)
    search = request.args.get('search', '', type=str)
    
    query = Doctor.query
    
    if dept_id:
        query = query.filter_by(dept_id=dept_id)
    
    # 支持按ID或姓名搜索
    if search:
        if search.isdigit():
            # 如果是纯数字，按ID精确搜索
            query = query.filter(Doctor.doctor_id == int(search))
        else:
            # 否则按姓名模糊搜索
            query = query.filter(Doctor.name.like(f'%{search}%'))
    
    pagination = query.order_by(Doctor.created_time.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'success': True,
        'data': [d.to_dict() for d in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'total_pages': pagination.pages
    })


@admin_bp.route('/api/admin/doctors/<int:doctor_id>', methods=['PUT'])
def update_doctor(doctor_id):
    """更新医生信息"""
    doctor = Doctor.query.get(doctor_id)
    if not doctor:
        return jsonify({'success': False, 'message': '医生不存在'}), 404
    
    data = request.get_json()
    
    try:
        if 'name' in data:
            doctor.name = data['name']
        if 'phone' in data:
            doctor.phone = data['phone']
        if 'title' in data:
            doctor.title = data['title']
        if 'specialization' in data:
            doctor.specialization = data['specialization']
        if 'status' in data:
            doctor.status = data['status']
        if 'dept_id' in data:
            doctor.dept_id = data['dept_id']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': doctor.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'更新失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/employees', methods=['GET'])
def get_employees():
    """获取员工列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    position = request.args.get('position')
    
    query = Employee.query
    
    if position:
        query = query.filter_by(position=position)
    
    pagination = query.order_by(Employee.created_time.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'success': True,
        'data': [e.to_dict() for e in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'total_pages': pagination.pages
    })


@admin_bp.route('/api/admin/employees/<int:employee_id>', methods=['PUT'])
def update_employee(employee_id):
    """更新员工信息"""
    employee = Employee.query.get(employee_id)
    if not employee:
        return jsonify({'success': False, 'message': '员工不存在'}), 404
    
    data = request.get_json()
    
    try:
        if 'phone' in data:
            employee.phone = data['phone']
        if 'position' in data:
            employee.position = data['position']
        if 'dept_id' in data:
            employee.dept_id = data['dept_id']
        if 'status' in data:
            employee.status = data['status']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': employee.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'更新失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/dashboard', methods=['GET'])
def get_dashboard_data():
    """获取仪表盘数据"""
    try:
        today = datetime.now().date()
        
        # 今日就诊人次
        today_visits = Visit.query.filter(Visit.visit_date == today).count()
        
        # 今日收入
        today_start = datetime.combine(today, datetime.min.time())
        today_end = datetime.combine(today, datetime.max.time())
        today_revenue = db.session.query(func.sum(Payment.total_amount)).filter(
            Payment.payment_time.between(today_start, today_end),
            Payment.status == '已支付'
        ).scalar() or 0
        
        # 待就诊人数
        waiting_count = Visit.query.filter(
            Visit.visit_date == today,
            Visit.status.in_(['等待中', '就诊中'])
        ).count()
        
        # 今日预约数（统计今日所有有效预约，不包括已取消）
        today_appointments = Appointment.query.join(Schedule).filter(
            Schedule.schedule_date == today,
            Appointment.status != '已取消'
        ).count()
        
        # 在职医生数
        active_doctors = Doctor.query.filter_by(status='在职').count()
        
        # 在职员工数
        active_employees = Employee.query.filter_by(status='在职').count()
        
        # 近7天就诊趋势
        week_ago = today - timedelta(days=6)
        visit_trend = db.session.query(
            Visit.visit_date,
            func.count(Visit.visit_id).label('count')
        ).filter(
            Visit.visit_date.between(week_ago, today)
        ).group_by(Visit.visit_date).order_by(Visit.visit_date).all()
        
        # 科室就诊分布（今日）
        dept_distribution = db.session.query(
            Department.dept_name,
            func.count(Visit.visit_id).label('count')
        ).join(Doctor, Department.dept_id == Doctor.dept_id
        ).join(Visit, Doctor.doctor_id == Visit.doctor_id
        ).filter(Visit.visit_date == today
        ).group_by(Department.dept_id, Department.dept_name
        ).order_by(func.count(Visit.visit_id).desc()).all()
        
        return jsonify({
            'success': True,
            'data': {
                'today_visits': today_visits,
                'today_revenue': float(today_revenue),
                'waiting_count': waiting_count,
                'today_appointments': today_appointments,
                'active_doctors': active_doctors,
                'active_employees': active_employees,
                'visit_trend': [{'date': row.visit_date.isoformat(), 'count': row.count} for row in visit_trend],
                'dept_distribution': [{'dept_name': row.dept_name, 'count': row.count} for row in dept_distribution]
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'查询失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/clinics', methods=['GET'])
def get_clinics():
    """获取诊室列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 100, type=int)
    dept_id = request.args.get('dept_id', type=int)
    
    query = Clinic.query
    
    if dept_id:
        query = query.filter_by(dept_id=dept_id)
    
    pagination = query.order_by(Clinic.clinic_no).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'success': True,
        'data': [c.to_dict() for c in pagination.items],
        'total': pagination.total,
        'page': page,
        'per_page': per_page,
        'total_pages': pagination.pages
    })


@admin_bp.route('/api/admin/clinics', methods=['POST'])
def create_clinic():
    """创建诊室"""
    data = request.get_json()
    
    required_fields = ['clinic_no', 'dept_id']
    for field in required_fields:
        if field not in data:
            return jsonify({'success': False, 'message': f'缺少必填字段: {field}'}), 400
    
    try:
        # 检查诊室编号是否已存在
        existing = Clinic.query.filter_by(clinic_no=data['clinic_no']).first()
        if existing:
            return jsonify({'success': False, 'message': '诊室编号已存在'}), 400
        
        clinic = Clinic(
            clinic_no=data['clinic_no'],
            dept_id=data['dept_id'],
            location=data.get('location', ''),
            status=data.get('status', '开放')
        )
        
        db.session.add(clinic)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '诊室创建成功',
            'data': clinic.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'创建失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/clinics/<int:clinic_id>', methods=['PUT'])
def update_clinic(clinic_id):
    """更新诊室信息"""
    clinic = Clinic.query.get(clinic_id)
    if not clinic:
        return jsonify({'success': False, 'message': '诊室不存在'}), 404
    
    data = request.get_json()
    
    try:
        if 'clinic_no' in data and data['clinic_no'] != clinic.clinic_no:
            # 检查新编号是否已存在
            existing = Clinic.query.filter_by(clinic_no=data['clinic_no']).first()
            if existing:
                return jsonify({'success': False, 'message': '诊室编号已存在'}), 400
            clinic.clinic_no = data['clinic_no']
        
        if 'dept_id' in data:
            clinic.dept_id = data['dept_id']
        if 'location' in data:
            clinic.location = data['location']
        if 'status' in data:
            clinic.status = data['status']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': clinic.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'更新失败: {str(e)}'}), 500


@admin_bp.route('/api/admin/clinics/<int:clinic_id>', methods=['DELETE'])
def delete_clinic(clinic_id):
    """删除诊室"""
    clinic = Clinic.query.get(clinic_id)
    if not clinic:
        return jsonify({'success': False, 'message': '诊室不存在'}), 404
    
    # 检查是否有关联的排班
    active_schedules = Schedule.query.filter_by(clinic_id=clinic_id).filter(
        Schedule.status == '正常'
    ).count()
    
    if active_schedules > 0:
        return jsonify({'success': False, 'message': '该诊室有正在使用的排班，无法删除'}), 400
    
    try:
        db.session.delete(clinic)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '删除成功'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'删除失败: {str(e)}'}), 500
