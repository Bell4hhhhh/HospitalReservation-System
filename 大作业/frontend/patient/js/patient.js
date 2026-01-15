// 患者端功能实现
let currentPatientId = null;
let selectedScheduleId = null;
let selectedDeptId = null;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    loadDepartments();
    initDatePicker();
    bindEvents();
});

// 初始化导航
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page-content');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            if (!this.getAttribute('href').includes('index.html')) {
                e.preventDefault();
                const targetPage = this.getAttribute('data-page');
                
                // 更新导航状态
                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                
                // 切换页面
                pages.forEach(p => p.classList.remove('active'));
                document.getElementById(`${targetPage}-page`).classList.add('active');
            }
        });
    });
}

// 初始化日期选择器
function initDatePicker() {
    const dateInput = document.getElementById('visit-date');
    const today = new Date();
    const maxDate = new Date();
    maxDate.setDate(today.getDate() + 7);
    
    dateInput.min = today.toISOString().split('T')[0];
    dateInput.max = maxDate.toISOString().split('T')[0];
    dateInput.value = today.toISOString().split('T')[0];
}

// 绑定事件
function bindEvents() {
    // 预约提交
    document.getElementById('submit-appointment').addEventListener('click', submitAppointment);
    
    // 时间段和日期变化时重新加载排班
    document.getElementById('visit-date').addEventListener('change', loadSchedules);
    document.getElementById('time-slot').addEventListener('change', loadSchedules);
    
    // 统一查询我的记录
    document.getElementById('search-records').addEventListener('click', searchAllRecords);
    
    // 保存个人信息
    document.getElementById('save-profile').addEventListener('click', saveProfile);
}

// 加载科室列表
async function loadDepartments() {
    try {
        const response = await apiRequest('/departments');
        const departments = response.data;
        
        const deptList = document.getElementById('department-list');
        deptList.innerHTML = '';
        
        departments.forEach(dept => {
            const deptCard = document.createElement('div');
            deptCard.className = 'dept-card';
            deptCard.innerHTML = `
                <div class="dept-icon">
                    <i class="fas fa-stethoscope"></i>
                </div>
                <h4>${dept.dept_name}</h4>
                <p>${dept.description || '专业医疗服务'}</p>
                <p class="dept-location"><i class="fas fa-map-marker-alt"></i> ${dept.location || '请咨询前台'}</p>
            `;
            
            deptCard.addEventListener('click', function() {
                // 移除其他选中状态
                document.querySelectorAll('.dept-card').forEach(c => c.classList.remove('selected'));
                this.classList.add('selected');
                selectedDeptId = dept.dept_id;
                loadSchedules();
            });
            
            deptList.appendChild(deptCard);
        });
    } catch (error) {
        showMessage('加载科室列表失败：' + error.message, 'error');
    }
}

// 加载排班信息
async function loadSchedules() {
    if (!selectedDeptId) {
        document.getElementById('schedule-list').innerHTML = '<p class="text-muted">请先选择科室</p>';
        return;
    }
    
    const date = document.getElementById('visit-date').value;
    const timeSlot = document.getElementById('time-slot').value;
    
    if (!date) {
        document.getElementById('schedule-list').innerHTML = '<p class="text-muted">请选择就诊日期</p>';
        return;
    }
    
    try {
        let url = `/schedules?dept_id=${selectedDeptId}&date=${date}`;
        const response = await apiRequest(url);
        const schedules = response.data.filter(s => !timeSlot || s.time_slot === timeSlot);
        
        const scheduleList = document.getElementById('schedule-list');
        scheduleList.innerHTML = '';
        
        if (schedules.length === 0) {
            scheduleList.innerHTML = '<p class="text-muted">暂无可预约的排班</p>';
            return;
        }
        
        schedules.forEach(schedule => {
            const scheduleCard = document.createElement('div');
            scheduleCard.className = 'schedule-card';
            
            const available = schedule.max_patients - schedule.booked_count;
            const isAvailable = available > 0 && schedule.status === '正常';
            
            scheduleCard.innerHTML = `
                <div class="doctor-info">
                    <h4>${schedule.doctor_name}</h4>
                    <span class="badge badge-info">${schedule.doctor_title}</span>
                </div>
                <div class="schedule-info">
                    <p><i class="fas fa-clock"></i> ${schedule.time_slot}</p>
                    <p><i class="fas fa-door-open"></i> ${schedule.clinic_no}</p>
                    <p><i class="fas fa-users"></i> 余号：${available}/${schedule.max_patients}</p>
                </div>
                <button class="btn btn-sm ${isAvailable ? 'btn-primary' : 'btn-secondary'}" 
                        ${!isAvailable ? 'disabled' : ''}>
                    ${isAvailable ? '选择' : '已满'}
                </button>
            `;
            
            if (isAvailable) {
                scheduleCard.querySelector('button').addEventListener('click', function() {
                    document.querySelectorAll('.schedule-card').forEach(c => c.classList.remove('selected'));
                    scheduleCard.classList.add('selected');
                    selectedScheduleId = schedule.schedule_id;
                });
            }
            
            scheduleList.appendChild(scheduleCard);
        });
    } catch (error) {
        showMessage('加载排班信息失败：' + error.message, 'error');
    }
}

// 提交预约
async function submitAppointment() {
    // 验证患者信息
    const name = document.getElementById('patient-name').value.trim();
    const phone = document.getElementById('patient-phone').value.trim();
    
    if (!name || !phone) {
        showMessage('请填写姓名和联系电话', 'error');
        return;
    }
    
    if (!selectedScheduleId) {
        showMessage('请选择医生和时间段', 'error');
        return;
    }
    
    const date = document.getElementById('visit-date').value;
    const timeSlot = document.getElementById('time-slot').value;
    const notes = document.getElementById('symptoms').value.trim();
    
    try {
        // 先查找或创建患者
        let patient;
        try {
            const searchResponse = await apiRequest(`/patients?search=${phone}`);
            if (searchResponse.data && searchResponse.data.length > 0) {
                patient = searchResponse.data[0];
                currentPatientId = patient.patient_id;
            }
        } catch (e) {
            // 患者不存在，创建新患者
        }
        
        if (!currentPatientId) {
            const createResponse = await apiRequest('/patients', {
                method: 'POST',
                body: JSON.stringify({
                    name: name,
                    phone: phone,
                    gender: '男', // 默认值
                    insurance_type: '自费'
                })
            });
            currentPatientId = createResponse.data.patient_id;
        }
        
        // 计算预计到达时间
        const timeMap = { '上午': '09:00:00', '下午': '14:00:00', '晚上': '18:00:00' };
        const expectedArrivalTime = `${date} ${timeMap[timeSlot] || '09:00:00'}`;
        
        // 创建预约
        const appointmentData = {
            patient_id: currentPatientId,
            schedule_id: selectedScheduleId,
            expected_arrival_time: expectedArrivalTime,
            notes: notes || null
        };
        
        const response = await apiRequest('/appointments', {
            method: 'POST',
            body: JSON.stringify(appointmentData)
        });
        
        const appointment = response.data;
        
        showMessage('预约成功！', 'success');
        
        // 显示预约信息表格
        displayAppointmentResult(appointment);
        
        // 清空表单
        document.getElementById('symptoms').value = '';
        document.querySelectorAll('.schedule-card').forEach(c => c.classList.remove('selected'));
        selectedScheduleId = null;
        
        // 刷新排班信息
        loadSchedules();
        
    } catch (error) {
        showMessage('预约失败：' + error.message, 'error');
    }
}

// 显示预约结果表格
function displayAppointmentResult(appointment) {
    const resultDiv = document.getElementById('appointment-result');
    const resultBody = document.getElementById('appointment-result-body');
    
    // 获取患者姓名（从表单或返回数据）
    const patientName = appointment.patient_name || document.getElementById('patient-name').value.trim() || '-';
    
    // 格式化日期
    const scheduleDate = appointment.schedule_date ? formatDate(appointment.schedule_date) : '-';
    
    // 获取状态样式类
    const statusClass = getStatusClass(appointment.status);
    
    resultBody.innerHTML = `
        <tr>
            <td><strong>${appointment.appointment_id || '-'}</strong></td>
            <td>${patientName}</td>
            <td>${appointment.dept_name || '-'}</td>
            <td>${appointment.doctor_name || '-'}</td>
            <td>${scheduleDate}</td>
            <td>${appointment.time_slot || '-'}</td>
            <td>${appointment.clinic_no || '-'}</td>
            <td><span class="badge ${statusClass}">${appointment.status || '已确认'}</span></td>
        </tr>
    `;
    
    // 显示结果区域
    resultDiv.style.display = 'block';
    
    // 滚动到结果区域
    resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// 统一查询所有记录（预约+就诊）
async function searchAllRecords() {
    const name = document.getElementById('search-name').value.trim();
    const phone = document.getElementById('search-phone-unified').value.trim();
    
    // 必须同时输入姓名和手机号
    if (!name || !phone) {
        showMessage('请同时输入姓名和手机号以验证身份', 'error');
        return;
    }
    
    try {
        // 使用专门的身份验证API，确保姓名和手机号精确匹配
        const verifyResponse = await apiRequest('/patients/verify', {
            method: 'POST',
            body: JSON.stringify({
                name: name,
                phone: phone
            })
        });
        
        const patient = verifyResponse.data;
        currentPatientId = patient.patient_id;
        
        // 显示患者信息
        document.getElementById('patient-info-card').style.display = 'block';
        document.getElementById('patient-name-display').textContent = patient.name;
        document.getElementById('patient-gender-display').textContent = patient.gender;
        document.getElementById('patient-phone-display').textContent = patient.phone;
        document.getElementById('patient-insurance-display').textContent = patient.insurance_type;
        
        // 同时加载预约和就诊记录（只加载该患者的记录）
        await loadAppointmentsUnified(patient.patient_id);
        await loadVisitsUnified(patient.patient_id);
        
        showMessage('身份验证成功，欢迎 ' + patient.name, 'success');
    } catch (error) {
        showMessage(error.message || '查询失败，请检查姓名和手机号是否正确', 'error');
    }
}

// 加载预约记录（统一版本）
async function loadAppointmentsUnified(patientId) {
    try {
        const appointmentResponse = await apiRequest(`/appointments/${patientId}`);
        const appointments = appointmentResponse.data;
        
        const appointmentsList = document.getElementById('appointments-list-unified');
        appointmentsList.innerHTML = '';
        
        if (appointments.length === 0) {
            appointmentsList.innerHTML = '<p class="text-muted">暂无预约记录</p>';
            return;
        }
        
        appointments.forEach(apt => {
            const aptCard = document.createElement('div');
            aptCard.className = 'card mb-3';
            aptCard.innerHTML = `
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-8">
                            <h5 class="card-title">
                                预约ID: ${apt.appointment_id} | ${apt.dept_name} - ${apt.doctor_name}
                                <span class="badge ${getStatusClass(apt.status)}">${apt.status}</span>
                            </h5>
                            <p class="card-text">
                                <i class="fas fa-calendar"></i> ${formatDate(apt.schedule_date)} ${apt.time_slot}<br>
                                <i class="fas fa-door-open"></i> ${apt.clinic_no}<br>
                                <i class="fas fa-clock"></i> 预约时间：${formatDateTime(apt.appointment_time)}<br>
                                ${apt.notes ? `<i class="fas fa-sticky-note"></i> 备注：${apt.notes}` : ''}
                            </p>
                        </div>
                        <div class="col-md-4 text-right">
                            ${apt.status === '已确认' || apt.status === '待确认' ? 
                                `<button class="btn btn-danger btn-sm" onclick="cancelAppointment(${apt.appointment_id})">
                                    <i class="fas fa-times"></i> 取消预约
                                </button>` : ''}
                        </div>
                    </div>
                </div>
            `;
            appointmentsList.appendChild(aptCard);
        });
    } catch (error) {
        console.error('加载预约记录失败：', error);
    }
}

// 取消预约
async function cancelAppointment(appointmentId) {
    if (!confirm('确定要取消这个预约吗？')) {
        return;
    }
    
    try {
        await apiRequest(`/appointments/${appointmentId}/cancel`, {
            method: 'PUT'
        });
        showMessage('预约已取消', 'success');
        // 重新加载预约记录
        if (currentPatientId) {
            await loadAppointmentsUnified(currentPatientId);
        }
    } catch (error) {
        showMessage('取消失败：' + error.message, 'error');
    }
}

// 加载就诊记录（统一版本）
async function loadVisitsUnified(patientId) {
    try {
        const visitResponse = await apiRequest(`/visits/${patientId}`);
        const visits = visitResponse.data;
        
        const visitsList = document.getElementById('visits-list-unified');
        visitsList.innerHTML = '';
        
        if (visits.length === 0) {
            visitsList.innerHTML = '<p class="text-muted">暂无就诊记录</p>';
            return;
        }
        
        visits.forEach(visit => {
            const visitCard = document.createElement('div');
            visitCard.className = 'card mb-3';
            visitCard.innerHTML = `
                <div class="card-body">
                    <div class="visit-header">
                        <h5 class="card-title">
                            <span style="color: #007bff;">就诊ID: ${visit.visit_id}</span> | 
                            ${visit.dept_name} - ${visit.doctor_name} ${visit.doctor_title || ''}
                            <span class="badge ${getStatusClass(visit.status)}">${visit.status}</span>
                        </h5>
                    </div>
                    <div class="visit-details">
                        <div class="detail-row">
                            <i class="fas fa-calendar"></i> <strong>就诊日期：</strong>${formatDateTime(visit.arrival_time || visit.visit_date)}
                        </div>
                        <div class="detail-row">
                            <i class="fas fa-door-open"></i> <strong>诊室：</strong>${visit.clinic_no || '未分配'}
                        </div>
                        ${visit.chief_complaint ? `
                        <div class="detail-row">
                            <i class="fas fa-notes-medical"></i> <strong>主诉：</strong>${visit.chief_complaint}
                        </div>` : ''}
                        ${visit.diagnosis ? `
                        <div class="detail-row diagnosis-box">
                            <i class="fas fa-diagnoses"></i> <strong>诊断结果：</strong>${visit.diagnosis}
                        </div>` : ''}
                        ${visit.treatment_advice ? `
                        <div class="detail-row treatment-box">
                            <i class="fas fa-prescription"></i> <strong>治疗建议：</strong>${visit.treatment_advice}
                        </div>` : ''}
                        ${visit.total_fee ? `
                        <div class="detail-row fee-box">
                            <i class="fas fa-money-bill-wave"></i> <strong>费用：</strong>¥${parseFloat(visit.total_fee).toFixed(2)}
                            ${visit.payment_status ? `<span class="badge ${visit.payment_status === '已缴费' ? 'badge-success' : 'badge-warning'}">${visit.payment_status}</span>` : ''}
                        </div>` : ''}
                    </div>
                    ${visit.status === '已完成' || visit.status === '已离院' ? `
                    <div class="visit-actions">
                        <button class="btn btn-sm btn-info" onclick="viewVisitDetail(${visit.visit_id})">
                            <i class="fas fa-eye"></i> 查看详情
                        </button>
                        <button class="btn btn-sm btn-success" onclick="viewPrescriptions(${visit.visit_id})">
                            <i class="fas fa-pills"></i> 查看处方
                        </button>
                    </div>` : ''}
                </div>
            `;
            visitsList.appendChild(visitCard);
        });
    } catch (error) {
        console.error('加载就诊记录失败：', error);
    }
}

// 标签页切换
function switchTab(tab) {
    const tabs = document.querySelectorAll('.tab-btn');
    const contents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(t => t.classList.remove('active'));
    contents.forEach(c => c.style.display = 'none');
    
    if (tab === 'appointments') {
        tabs[0].classList.add('active');
        document.getElementById('appointments-list-unified').style.display = 'block';
    } else if (tab === 'visits') {
        tabs[1].classList.add('active');
        document.getElementById('visits-list-unified').style.display = 'block';
    }
}

// 保存个人信息
async function saveProfile() {
    const name = document.getElementById('profile-name').value.trim();
    const gender = document.getElementById('profile-gender').value;
    const phone = document.getElementById('profile-phone').value.trim();
    
    if (!name || !gender || !phone) {
        showMessage('请填写必填信息', 'error');
        return;
    }
    
    const profileData = {
        name: name,
        gender: gender,
        phone: phone,
        id_card: document.getElementById('profile-idcard').value.trim() || null,
        birth_date: document.getElementById('profile-birthdate').value || null,
        address: document.getElementById('profile-address').value.trim() || null,
        insurance_type: document.getElementById('profile-insurance').value
    };
    
    try {
        if (currentPatientId) {
            // 更新现有患者
            await apiRequest(`/patients/${currentPatientId}`, {
                method: 'PUT',
                body: JSON.stringify(profileData)
            });
            showMessage('信息更新成功', 'success');
        } else {
            // 创建新患者
            const response = await apiRequest('/patients', {
                method: 'POST',
                body: JSON.stringify(profileData)
            });
            currentPatientId = response.data.patient_id;
            showMessage('注册成功', 'success');
        }
    } catch (error) {
        showMessage('保存失败：' + error.message, 'error');
    }
}

// 查看就诊详情
async function viewVisitDetail(visitId) {
    try {
        const response = await apiRequest('/reception/visits?per_page=100');
        const visit = response.data.find(v => v.visit_id === visitId);
        
        if (!visit) {
            showMessage('未找到就诊详情', 'error');
            return;
        }
        
        let detailHtml = `
            <div style="background: white; padding: 20px; border-radius: 8px; max-width: 600px; margin: 20px auto;">
                <h3 style="color: #007bff; margin-bottom: 20px; text-align: center;">
                    <i class="fas fa-file-medical"></i> 就诊详情
                </h3>
                <div style="line-height: 2;">
                    <p><strong>就诊ID：</strong>${visit.visit_id}</p>
                    <p><strong>患者姓名：</strong>${visit.patient_name}</p>
                    <p><strong>就诊科室：</strong>${visit.dept_name}</p>
                    <p><strong>接诊医生：</strong>${visit.doctor_name} ${visit.doctor_title || ''}</p>
                    <p><strong>诊室：</strong>${visit.clinic_no}</p>
                    <p><strong>就诊时间：</strong>${formatDateTime(visit.arrival_time)}</p>
                    <p><strong>状态：</strong><span class="badge ${getStatusClass(visit.status)}">${visit.status}</span></p>
                    ${visit.chief_complaint ? `<p><strong>主诉：</strong>${visit.chief_complaint}</p>` : ''}
                    ${visit.diagnosis ? `
                    <div style="background: #e6f7ff; padding: 15px; border-radius: 5px; margin: 10px 0;">
                        <p style="margin: 0;"><strong>诊断结果：</strong></p>
                        <p style="margin: 5px 0 0 0;">${visit.diagnosis}</p>
                    </div>` : ''}
                    ${visit.treatment_advice ? `
                    <div style="background: #f6ffed; padding: 15px; border-radius: 5px; margin: 10px 0;">
                        <p style="margin: 0;"><strong>治疗建议：</strong></p>
                        <p style="margin: 5px 0 0 0;">${visit.treatment_advice}</p>
                    </div>` : ''}
                    ${visit.total_fee ? `
                    <p style="font-size: 18px; color: #fa8c16;"><strong>费用：</strong>¥${parseFloat(visit.total_fee).toFixed(2)}</p>
                    <p><strong>缴费状态：</strong><span class="badge ${visit.payment_status === '已缴费' ? 'badge-success' : 'badge-warning'}">${visit.payment_status || '未缴费'}</span></p>
                    ` : ''}
                </div>
                <div style="text-align: center; margin-top: 20px;">
                    <button class="btn btn-primary" onclick="closeVisitDetail()">
                        <i class="fas fa-times"></i> 关闭
                    </button>
                </div>
            </div>
        `;
        
        // 创建模态框显示详情
        let modal = document.createElement('div');
        modal.id = 'visit-detail-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            overflow-y: auto;
        `;
        modal.innerHTML = detailHtml;
        document.body.appendChild(modal);
        
        // 点击背景关闭
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeVisitDetail();
            }
        });
    } catch (error) {
        showMessage('加载详情失败：' + error.message, 'error');
    }
}

// 关闭就诊详情
function closeVisitDetail() {
    const modal = document.getElementById('visit-detail-modal');
    if (modal) {
        modal.remove();
    }
}

// 查看处方和药品清单
async function viewPrescriptions(visitId) {
    try {
        const response = await apiRequest(`/visits/${visitId}/prescriptions`);
        const prescriptions = response.data;
        
        if (prescriptions.length === 0) {
            showMessage('该就诊没有处方记录', 'info');
            return;
        }
        
        let prescriptionHtml = `
            <div style="background: white; padding: 20px; border-radius: 8px; max-width: 800px; margin: 20px auto; max-height: 80vh; overflow-y: auto;">
                <h3 style="color: #007bff; margin-bottom: 20px; text-align: center;">
                    <i class="fas fa-pills"></i> 处方和药品清单
                </h3>
        `;
        
        prescriptions.forEach((prescription, index) => {
            prescriptionHtml += `
                <div style="border: 1px solid #dee2e6; border-radius: 5px; padding: 15px; margin-bottom: 15px; background: #f8f9fa;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                        <h5 style="margin: 0; color: #495057;">
                            <i class="fas fa-file-prescription"></i> 处方 ${index + 1}
                        </h5>
                        <span class="badge ${prescription.status === '已缴费' ? 'badge-success' : 'badge-warning'}" style="font-size: 14px;">
                            ${prescription.status}
                        </span>
                    </div>
                    <div style="margin-bottom: 10px;">
                        <strong>开方医生：</strong>${prescription.doctor_name} ${prescription.doctor_title || ''}
                        <br>
                        <strong>开方时间：</strong>${formatDateTime(prescription.created_time)}
                    </div>
                    
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                        <thead style="background: #e9ecef;">
                            <tr>
                                <th style="padding: 8px; border: 1px solid #dee2e6; text-align: left;">药品名称</th>
                                <th style="padding: 8px; border: 1px solid #dee2e6; text-align: left;">规格</th>
                                <th style="padding: 8px; border: 1px solid #dee2e6; text-align: center;">数量</th>
                                <th style="padding: 8px; border: 1px solid #dee2e6; text-align: right;">单价</th>
                                <th style="padding: 8px; border: 1px solid #dee2e6; text-align: right;">金额</th>
                                <th style="padding: 8px; border: 1px solid #dee2e6; text-align: left;">用法用量</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            prescription.items.forEach(item => {
                prescriptionHtml += `
                    <tr>
                        <td style="padding: 8px; border: 1px solid #dee2e6;">${item.medicine_name}</td>
                        <td style="padding: 8px; border: 1px solid #dee2e6;">${item.specification || '-'}</td>
                        <td style="padding: 8px; border: 1px solid #dee2e6; text-align: center;">${item.quantity}</td>
                        <td style="padding: 8px; border: 1px solid #dee2e6; text-align: right;">¥${item.unit_price.toFixed(2)}</td>
                        <td style="padding: 8px; border: 1px solid #dee2e6; text-align: right;">¥${item.amount.toFixed(2)}</td>
                        <td style="padding: 8px; border: 1px solid #dee2e6;">${item.dosage || '-'}</td>
                    </tr>
                `;
            });
            
            prescriptionHtml += `
                        </tbody>
                        <tfoot style="background: #f8f9fa; font-weight: bold;">
                            <tr>
                                <td colspan="4" style="padding: 8px; border: 1px solid #dee2e6; text-align: right;">处方总金额：</td>
                                <td colspan="2" style="padding: 8px; border: 1px solid #dee2e6; text-align: right; color: #dc3545; font-size: 16px;">
                                    ¥${prescription.total_amount.toFixed(2)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            `;
        });
        
        prescriptionHtml += `
                <div style="text-align: center; margin-top: 20px;">
                    <button class="btn btn-primary" onclick="closePrescriptionModal()">
                        <i class="fas fa-times"></i> 关闭
                    </button>
                </div>
            </div>
        `;
        
        // 创建模态框显示处方
        let modal = document.createElement('div');
        modal.id = 'prescription-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            overflow-y: auto;
        `;
        modal.innerHTML = prescriptionHtml;
        document.body.appendChild(modal);
        
        // 点击背景关闭
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closePrescriptionModal();
            }
        });
    } catch (error) {
        showMessage('加载处方失败：' + error.message, 'error');
    }
}

// 关闭处方模态框
function closePrescriptionModal() {
    const modal = document.getElementById('prescription-modal');
    if (modal) {
        modal.remove();
    }
}

