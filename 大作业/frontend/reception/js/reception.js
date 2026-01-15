// 前台端功能实现
let currentPatient = null;
let currentAppointment = null;
let currentVisit = null;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    initDatePickers();
    bindEvents();
    loadDepartments();
    loadTodayVisits();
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
                
                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                
                pages.forEach(p => p.classList.remove('active'));
                document.getElementById(`${targetPage}-page`).classList.add('active');
                
                // 切换到相应页面时加载数据
                if (targetPage === 'visits') {
                    loadTodayVisits();
                } else if (targetPage === 'appointments') {
                    loadTodayAppointments();
                }
            }
        });
    });
}

// 初始化日期选择器
function initDatePickers() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('filter-date').value = today;
    document.getElementById('apt-filter-date').value = today;
}

// 绑定事件
function bindEvents() {
    // 患者登记相关
    document.getElementById('btn-search-patient').addEventListener('click', searchPatient);
    document.getElementById('btn-load-appointment').addEventListener('click', loadAppointment);
    document.getElementById('btn-register').addEventListener('click', registerVisit);
    document.getElementById('btn-reset').addEventListener('click', resetRegisterForm);
    
    // 科室选择
    document.getElementById('dept-select').addEventListener('change', function() {
        loadDoctors(this.value);
        loadClinics(this.value);
    });
    
    // 就诊列表相关
    document.getElementById('btn-filter-visits').addEventListener('click', filterVisits);
    
    // 预约管理相关
    document.getElementById('btn-filter-appointments').addEventListener('click', filterAppointments);
    
    // 收费相关
    document.getElementById('btn-load-visit').addEventListener('click', loadVisitForPayment);
    document.getElementById('btn-submit-payment').addEventListener('click', submitPayment);
    
    // 费用计算
    const feeInputs = ['registration-fee', 'consultation-fee', 'medicine-fee', 'examination-fee'];
    feeInputs.forEach(id => {
        document.getElementById(id).addEventListener('input', calculateFees);
    });
}

// 搜索患者
async function searchPatient() {
    const keyword = document.getElementById('search-patient').value.trim();
    if (!keyword) {
        showMessage('请输入患者姓名或电话', 'error');
        return;
    }
    
    try {
        const response = await apiRequest(`/patients?search=${keyword}`);
        if (response.data && response.data.length > 0) {
            currentPatient = response.data[0];
            displayPatientInfo(currentPatient);
            document.getElementById('manual-register').style.display = 'block';
        } else {
            showMessage('未找到患者信息', 'error');
            currentPatient = null;
        }
    } catch (error) {
        showMessage('查询失败：' + error.message, 'error');
    }
}

// 显示患者信息
function displayPatientInfo(patient) {
    document.getElementById('info-name').textContent = patient.name;
    document.getElementById('info-gender').textContent = patient.gender;
    document.getElementById('info-phone').textContent = patient.phone;
    document.getElementById('info-insurance').textContent = patient.insurance_type;
    document.getElementById('patient-info').style.display = 'block';
}

// 加载预约信息
async function loadAppointment() {
    const appointmentId = document.getElementById('appointment-id').value;
    if (!appointmentId) {
        showMessage('请输入预约ID', 'error');
        return;
    }
    
    try {
        // 这里需要根据预约ID获取预约详情
        // 暂时使用搜索患者的方式
        const response = await apiRequest(`/reception/appointments?page=1&per_page=100`);
        const appointment = response.data.find(a => a.appointment_id == appointmentId);
        
        if (appointment) {
            currentAppointment = appointment;
            document.getElementById('appointment-details').innerHTML = `
                患者：${appointment.patient_name}<br>
                医生：${appointment.doctor_name}<br>
                科室：${appointment.dept_name}<br>
                时间：${formatDate(appointment.schedule_date)} ${appointment.time_slot}<br>
                诊室：${appointment.clinic_no}
            `;
            document.getElementById('appointment-info').style.display = 'block';
            document.getElementById('manual-register').style.display = 'none';
        } else {
            showMessage('未找到预约信息', 'error');
        }
    } catch (error) {
        showMessage('加载预约失败：' + error.message, 'error');
    }
}

// 加载科室列表
async function loadDepartments() {
    try {
        const response = await apiRequest('/departments');
        const select = document.getElementById('dept-select');
        select.innerHTML = '<option value="">请选择科室</option>';
        response.data.forEach(dept => {
            select.innerHTML += `<option value="${dept.dept_id}">${dept.dept_name}</option>`;
        });
    } catch (error) {
        showMessage('加载科室失败：' + error.message, 'error');
    }
}

// 加载医生列表
async function loadDoctors(deptId) {
    try {
        const response = await apiRequest(`/reception/doctors?dept_id=${deptId}`);
        const select = document.getElementById('doctor-select');
        select.innerHTML = '<option value="">请选择医生</option>';
        response.data.forEach(doctor => {
            select.innerHTML += `<option value="${doctor.doctor_id}">${doctor.name} - ${doctor.title}</option>`;
        });
    } catch (error) {
        showMessage('加载医生失败：' + error.message, 'error');
    }
}

// 加载诊室列表
async function loadClinics(deptId) {
    try {
        const response = await apiRequest(`/reception/clinics?dept_id=${deptId}`);
        const select = document.getElementById('clinic-select');
        select.innerHTML = '<option value="">请选择诊室</option>';
        response.data.forEach(clinic => {
            select.innerHTML += `<option value="${clinic.clinic_id}">${clinic.clinic_no} - ${clinic.location}</option>`;
        });
    } catch (error) {
        showMessage('加载诊室失败：' + error.message, 'error');
    }
}

// 登记就诊
async function registerVisit() {
    if (!currentPatient) {
        showMessage('请先查找患者', 'error');
        return;
    }
    
    let visitData;
    
    if (currentAppointment) {
        // 基于预约登记
        visitData = {
            appointment_id: currentAppointment.appointment_id
        };
    } else {
        // 直接挂号
        const doctorId = document.getElementById('doctor-select').value;
        const clinicId = document.getElementById('clinic-select').value;
        
        if (!doctorId || !clinicId) {
            showMessage('请选择医生和诊室', 'error');
            return;
        }
        
        visitData = {
            patient_id: currentPatient.patient_id,
            doctor_id: parseInt(doctorId),
            clinic_id: parseInt(clinicId)
        };
    }
    
    try {
        const response = await apiRequest('/reception/register', {
            method: 'POST',
            body: JSON.stringify(visitData)
        });
        
        showMessage('登记成功！就诊ID：' + response.data.visit_id, 'success');
        resetRegisterForm();
        loadTodayVisits();
    } catch (error) {
        showMessage('登记失败：' + error.message, 'error');
    }
}

// 重置登记表单
function resetRegisterForm() {
    document.getElementById('search-patient').value = '';
    document.getElementById('appointment-id').value = '';
    document.getElementById('patient-info').style.display = 'none';
    document.getElementById('appointment-info').style.display = 'none';
    document.getElementById('manual-register').style.display = 'none';
    currentPatient = null;
    currentAppointment = null;
}

// 加载今日就诊列表
async function loadTodayVisits() {
    try {
        const response = await apiRequest('/reception/visits?page=1&per_page=100');
        displayVisitsList(response.data);
    } catch (error) {
        showMessage('加载就诊列表失败：' + error.message, 'error');
    }
}

// 筛选就诊列表
async function filterVisits() {
    const date = document.getElementById('filter-date').value;
    const status = document.getElementById('filter-status').value;
    const search = document.getElementById('filter-search').value;
    
    let url = '/reception/visits?page=1&per_page=100';
    if (date) url += `&date=${date}`;
    if (status) url += `&status=${status}`;
    if (search) url += `&search=${search}`;
    
    try {
        const response = await apiRequest(url);
        displayVisitsList(response.data);
    } catch (error) {
        showMessage('查询失败：' + error.message, 'error');
    }
}

// 显示就诊列表
function displayVisitsList(visits) {
    const container = document.getElementById('visits-list');
    
    if (visits.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无就诊记录</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>就诊ID</th>
                    <th>患者</th>
                    <th>医生</th>
                    <th>科室</th>
                    <th>诊室</th>
                    <th>到达时间</th>
                    <th>状态</th>
                    <th>操作</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    visits.forEach(visit => {
        table += `
            <tr>
                <td>${visit.visit_id}</td>
                <td>${visit.patient_name}</td>
                <td>${visit.doctor_name}</td>
                <td>${visit.dept_name}</td>
                <td>${visit.clinic_no}</td>
                <td>${formatDateTime(visit.arrival_time)}</td>
                <td><span class="badge ${getStatusClass(visit.status)}">${visit.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-info" onclick="viewVisitDetail(${visit.visit_id})">
                            <i class="fas fa-eye"></i> 详情
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 查看就诊详情
function viewVisitDetail(visitId) {
    showMessage('查看就诊详情功能待实现', 'info');
}

// 加载今日预约
async function loadTodayAppointments() {
    try {
        const response = await apiRequest('/reception/appointments?page=1&per_page=100');
        displayAppointmentsList(response.data);
    } catch (error) {
        showMessage('加载预约列表失败：' + error.message, 'error');
    }
}

// 筛选预约列表
async function filterAppointments() {
    const date = document.getElementById('apt-filter-date').value;
    const status = document.getElementById('apt-filter-status').value;
    
    let url = '/reception/appointments?page=1&per_page=100';
    if (date) url += `&date=${date}`;
    if (status) url += `&status=${status}`;
    
    try {
        const response = await apiRequest(url);
        displayAppointmentsList(response.data);
    } catch (error) {
        showMessage('查询失败：' + error.message, 'error');
    }
}

// 显示预约列表
function displayAppointmentsList(appointments) {
    const container = document.getElementById('appointments-list');
    
    if (appointments.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无预约记录</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>预约ID</th>
                    <th>患者</th>
                    <th>联系电话</th>
                    <th>医生</th>
                    <th>科室</th>
                    <th>日期</th>
                    <th>时间段</th>
                    <th>状态</th>
                    <th>操作</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    appointments.forEach(apt => {
        table += `
            <tr>
                <td>${apt.appointment_id}</td>
                <td>${apt.patient_name}</td>
                <td>${apt.patient_phone}</td>
                <td>${apt.doctor_name}</td>
                <td>${apt.dept_name}</td>
                <td>${formatDate(apt.schedule_date)}</td>
                <td>${apt.time_slot}</td>
                <td><span class="badge ${getStatusClass(apt.status)}">${apt.status}</span></td>
                <td>
                    <div class="action-buttons">
                        ${apt.status === '已确认' ? 
                            `<button class="btn btn-sm btn-success" onclick="processAppointment(${apt.appointment_id})">
                                <i class="fas fa-check"></i> 办理
                            </button>` : ''}
                    </div>
                </td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 处理预约（跳转到登记页面）
function processAppointment(appointmentId) {
    document.getElementById('appointment-id').value = appointmentId;
    document.querySelector('[data-page="register"]').click();
    loadAppointment();
}

// 加载就诊信息用于收费
async function loadVisitForPayment() {
    const visitId = document.getElementById('visit-id').value;
    if (!visitId) {
        showMessage('请输入就诊ID', 'error');
        return;
    }
    
    try {
        const response = await apiRequest(`/reception/visits?page=1&per_page=100`);
        const visit = response.data.find(v => v.visit_id == visitId);
        
        if (!visit) {
            showMessage('未找到就诊记录', 'error');
            return;
        }
        
        currentVisit = visit;
        document.getElementById('visit-patient-name').textContent = visit.patient_name;
        document.getElementById('visit-doctor-name').textContent = visit.doctor_name;
        document.getElementById('visit-dept-name').textContent = visit.dept_name;
        document.getElementById('visit-info').style.display = 'block';
        document.getElementById('fee-section').style.display = 'block';
        document.getElementById('payment-actions').style.display = 'block';
        
        // 自动加载处方费用
        await loadPrescriptionFees(visitId);
        
        calculateFees();
    } catch (error) {
        showMessage('加载失败：' + error.message, 'error');
    }
}

// 加载处方费用
async function loadPrescriptionFees(visitId) {
    try {
        const response = await apiRequest(`/doctor/prescriptions?visit_id=${visitId}`);
        if (response.data && response.data.length > 0) {
            // 计算所有处方的总金额
            const totalPrescriptionFee = response.data.reduce((sum, presc) => sum + presc.total_amount, 0);
            document.getElementById('medicine-fee').value = totalPrescriptionFee.toFixed(2);
            showMessage('已自动加载处方费用: ¥' + totalPrescriptionFee.toFixed(2), 'success');
        } else {
            document.getElementById('medicine-fee').value = '0.00';
        }
    } catch (error) {
        console.warn('加载处方费用失败：', error.message);
        // 不显示错误，允许手动输入
        document.getElementById('medicine-fee').value = '0.00';
    }
}

// 计算费用
function calculateFees() {
    const registrationFee = parseFloat(document.getElementById('registration-fee').value) || 0;
    const consultationFee = parseFloat(document.getElementById('consultation-fee').value) || 0;
    const medicineFee = parseFloat(document.getElementById('medicine-fee').value) || 0;
    const examinationFee = parseFloat(document.getElementById('examination-fee').value) || 0;
    
    const totalAmount = registrationFee + consultationFee + medicineFee + examinationFee;
    
    // 获取患者医保类型
    let insuranceRate = 0;
    if (currentVisit && currentVisit.patient_insurance) {
        const rateMap = {
            '城镇职工医保': 0.80,
            '城乡居民医保': 0.60,
            '其他医保': 0.50
        };
        insuranceRate = rateMap[currentVisit.patient_insurance] || 0;
    }
    
    // 挂号费不报销
    const insuranceAmount = (consultationFee + medicineFee + examinationFee) * insuranceRate;
    const selfPayAmount = totalAmount - insuranceAmount;
    
    document.getElementById('total-amount').textContent = totalAmount.toFixed(2);
    document.getElementById('insurance-amount').textContent = insuranceAmount.toFixed(2);
    document.getElementById('self-pay-amount').textContent = selfPayAmount.toFixed(2);
}

// 提交收费
async function submitPayment() {
    if (!currentVisit) {
        showMessage('请先加载就诊信息', 'error');
        return;
    }
    
    const paymentMethod = document.getElementById('payment-method').value;
    const cashierId = parseInt(document.getElementById('cashier-id').value);
    
    if (!cashierId) {
        showMessage('请输入收费员ID', 'error');
        return;
    }
    
    const paymentData = {
        visit_id: currentVisit.visit_id,
        registration_fee: parseFloat(document.getElementById('registration-fee').value),
        consultation_fee: parseFloat(document.getElementById('consultation-fee').value),
        medicine_fee: parseFloat(document.getElementById('medicine-fee').value),
        examination_fee: parseFloat(document.getElementById('examination-fee').value),
        payment_method: paymentMethod,
        cashier_id: cashierId
    };
    
    try {
        const response = await apiRequest('/reception/payment', {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
        
        showMessage(response.message, 'success');
        
        // 重置表单
        document.getElementById('visit-id').value = '';
        document.getElementById('visit-info').style.display = 'none';
        document.getElementById('fee-section').style.display = 'none';
        document.getElementById('payment-actions').style.display = 'none';
        currentVisit = null;
    } catch (error) {
        showMessage('收费失败：' + error.message, 'error');
    }
}

