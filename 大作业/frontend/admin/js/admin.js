// 管理端功能实现

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    initStatsTabs();
    initDatePickers();
    bindEvents();
    loadDashboardData();
    loadDepartmentsForFilters();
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
                if (targetPage === 'schedules') {
                    loadSchedules();
                } else if (targetPage === 'doctors') {
                    loadDoctors();
                } else if (targetPage === 'clinics') {
                    loadClinics();
                } else if (targetPage === 'employees') {
                    loadEmployees();
                }
            }
        });
    });
}

// 初始化统计标签页
function initStatsTabs() {
    const tabs = document.querySelectorAll('.stats-tab');
    const contents = document.querySelectorAll('.stats-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            contents.forEach(c => c.classList.remove('active'));
            document.getElementById(`${targetTab}-stats`).classList.add('active');
        });
    });
}

// 初始化日期选择器
function initDatePickers() {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    document.getElementById('schedule-date-filter').value = today;
    document.getElementById('stats-start-date').value = weekAgo.toISOString().split('T')[0];
    document.getElementById('stats-end-date').value = today;
    
    // 模态框日期
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('modal-schedule-date').value = tomorrow.toISOString().split('T')[0];
}

// 绑定事件
function bindEvents() {
    // 排班管理
    document.getElementById('btn-filter-schedules').addEventListener('click', loadSchedules);
    
    // 统计报表
    document.getElementById('btn-load-stats').addEventListener('click', loadStatistics);
    
    // 医生管理
    document.getElementById('btn-filter-doctors').addEventListener('click', loadDoctors);
    
    // 诊室管理
    document.getElementById('btn-filter-clinics').addEventListener('click', loadClinics);
    
    // 员工管理
    document.getElementById('btn-filter-employees').addEventListener('click', loadEmployees);
}

// 加载看板数据
async function loadDashboardData() {
    try {
        const response = await apiRequest('/admin/dashboard');
        const data = response.data;
        
        // 更新统计卡片
        document.getElementById('today-visits').textContent = data.today_visits;
        document.getElementById('today-revenue').textContent = '¥' + data.today_revenue.toFixed(2);
        document.getElementById('waiting-count').textContent = data.waiting_count;
        document.getElementById('today-appointments').textContent = data.today_appointments;
        
        // 绘制趋势图
        drawTrendChart(data.visit_trend);
        
        // 绘制科室分布图
        drawDeptChart(data.dept_distribution);
        
    } catch (error) {
        showMessage('加载看板数据失败：' + error.message, 'error');
    }
}

// 绘制趋势图（简化版）
function drawTrendChart(data) {
    const canvas = document.getElementById('trendCanvas');
    const ctx = canvas.getContext('2d');
    
    // 设置画布大小
    canvas.width = canvas.offsetWidth;
    canvas.height = 300;
    
    if (data.length === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('暂无数据', canvas.width / 2, canvas.height / 2);
        return;
    }
    
    const padding = 40;
    const width = canvas.width - padding * 2;
    const height = canvas.height - padding * 2;
    
    // 计算最大值
    const maxCount = Math.max(...data.map(d => d.count), 1);
    
    // 绘制坐标轴
    ctx.strokeStyle = '#ccc';
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, canvas.height - padding);
    ctx.stroke();
    
    // 绘制折线
    ctx.strokeStyle = '#007bff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    data.forEach((point, index) => {
        const x = padding + (width / (data.length - 1)) * index;
        const y = canvas.height - padding - (height * point.count / maxCount);
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
        
        // 绘制数据点
        ctx.fillStyle = '#007bff';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    });
    
    ctx.stroke();
    
    // 绘制标签
    ctx.fillStyle = '#666';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    data.forEach((point, index) => {
        const x = padding + (width / (data.length - 1)) * index;
        const date = new Date(point.date);
        ctx.fillText(
            (date.getMonth() + 1) + '/' + date.getDate(),
            x,
            canvas.height - padding + 20
        );
    });
}

// 绘制科室分布图（简化版）
function drawDeptChart(data) {
    const canvas = document.getElementById('deptCanvas');
    const ctx = canvas.getContext('2d');
    
    canvas.width = canvas.offsetWidth;
    canvas.height = 300;
    
    if (data.length === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('暂无数据', canvas.width / 2, canvas.height / 2);
        return;
    }
    
    const maxCount = Math.max(...data.map(d => d.count), 1);
    const barWidth = 40;
    const gap = 20;
    const padding = 40;
    const height = canvas.height - padding * 2;
    
    const colors = ['#2196f3', '#4caf50', '#ff9800', '#9c27b0', '#f44336', '#00bcd4'];
    
    // 绘制柱状图
    data.forEach((dept, index) => {
        const x = padding + (barWidth + gap) * index;
        const barHeight = (height * dept.count / maxCount);
        const y = canvas.height - padding - barHeight;
        
        // 绘制柱子
        ctx.fillStyle = colors[index % colors.length];
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // 绘制数值
        ctx.fillStyle = '#333';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(dept.count, x + barWidth / 2, y - 5);
        
        // 绘制科室名称
        ctx.fillStyle = '#666';
        ctx.font = '12px Arial';
        ctx.save();
        ctx.translate(x + barWidth / 2, canvas.height - padding + 15);
        ctx.rotate(-Math.PI / 4);
        ctx.textAlign = 'right';
        ctx.fillText(dept.dept_name, 0, 0);
        ctx.restore();
    });
}

// 加载科室列表（用于筛选）
async function loadDepartmentsForFilters() {
    try {
        const response = await apiRequest('/departments');
        const departments = response.data;
        
        // 填充各个科室下拉框
        const selects = [
            'schedule-dept-filter',
            'doctor-dept-filter',
            'clinic-dept-filter',
            'modal-doctor-id' // 先加载所有医生
        ];
        
        selects.forEach(selectId => {
            const select = document.getElementById(selectId);
            if (select && selectId !== 'modal-doctor-id') {
                departments.forEach(dept => {
                    select.innerHTML += `<option value="${dept.dept_id}">${dept.dept_name}</option>`;
                });
            }
        });
        
        // 加载所有医生和诊室
        loadAllDoctorsForModal();
        loadAllClinicsForModal();
        
    } catch (error) {
        showMessage('加载科室失败：' + error.message, 'error');
    }
}

// 加载所有医生（用于模态框）
async function loadAllDoctorsForModal() {
    try {
        const response = await apiRequest('/admin/doctors?per_page=1000');
        const select = document.getElementById('modal-doctor-id');
        select.innerHTML = '<option value="">请选择医生</option>';
        response.data.forEach(doctor => {
            select.innerHTML += `<option value="${doctor.doctor_id}">${doctor.name} - ${doctor.title} (${doctor.dept_name})</option>`;
        });
    } catch (error) {
        console.error('加载医生失败：', error);
    }
}

// 加载所有诊室（用于模态框）
async function loadAllClinicsForModal() {
    try {
        const response = await apiRequest('/reception/clinics');
        const select = document.getElementById('modal-clinic-id');
        select.innerHTML = '<option value="">请选择诊室</option>';
        response.data.forEach(clinic => {
            select.innerHTML += `<option value="${clinic.clinic_id}">${clinic.clinic_no} - ${clinic.location}</option>`;
        });
    } catch (error) {
        console.error('加载诊室失败：', error);
    }
}

// 加载医生列表（用于编辑排班模态框）
async function loadDoctorsForScheduleModal(selectId) {
    try {
        const response = await apiRequest('/admin/doctors?per_page=1000');
        const select = document.getElementById(selectId);
        if (!select) {
            console.error(`找不到元素: ${selectId}`);
            return;
        }
        select.innerHTML = '<option value="">请选择医生</option>';
        response.data.forEach(doctor => {
            select.innerHTML += `<option value="${doctor.doctor_id}">${doctor.name} - ${doctor.title} (${doctor.dept_name})</option>`;
        });
    } catch (error) {
        console.error('加载医生失败：', error);
        throw error;
    }
}

// 加载诊室列表（用于编辑排班模态框）
async function loadClinicsForScheduleModal(selectId) {
    try {
        const response = await apiRequest('/reception/clinics');
        const select = document.getElementById(selectId);
        if (!select) {
            console.error(`找不到元素: ${selectId}`);
            return;
        }
        select.innerHTML = '<option value="">请选择诊室</option>';
        response.data.forEach(clinic => {
            select.innerHTML += `<option value="${clinic.clinic_id}">${clinic.clinic_no} - ${clinic.location || ''}</option>`;
        });
    } catch (error) {
        console.error('加载诊室失败：', error);
        throw error;
    }
}

// 全局变量：保存当前排班列表
let currentSchedulesList = [];

// 加载排班列表
async function loadSchedules() {
    const deptId = document.getElementById('schedule-dept-filter').value;
    const date = document.getElementById('schedule-date-filter').value;
    
    let url = '/admin/schedules?per_page=1000';
    if (deptId) url += `&dept_id=${deptId}`;
    if (date) url += `&date=${date}`;
    
    try {
        const response = await apiRequest(url);
        currentSchedulesList = response.data || [];
        displaySchedulesList(currentSchedulesList);
    } catch (error) {
        showMessage('加载排班失败：' + error.message, 'error');
    }
}

// 显示排班列表
function displaySchedulesList(schedules) {
    const container = document.getElementById('schedules-list');
    
    if (schedules.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无排班记录</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>排班ID</th>
                    <th>医生</th>
                    <th>科室</th>
                    <th>诊室</th>
                    <th>日期</th>
                    <th>时间段</th>
                    <th>已约/总数</th>
                    <th>状态</th>
                    <th>操作</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    schedules.forEach(schedule => {
        table += `
            <tr>
                <td>${schedule.schedule_id}</td>
                <td>${schedule.doctor_name}</td>
                <td>${schedule.dept_name}</td>
                <td>${schedule.clinic_no}</td>
                <td>${formatDate(schedule.schedule_date)}</td>
                <td>${schedule.time_slot}</td>
                <td>${schedule.booked_count}/${schedule.max_patients}</td>
                <td><span class="badge ${getStatusClass(schedule.status)}">${schedule.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-warning" onclick="editSchedule(${schedule.schedule_id})">
                            <i class="fas fa-edit"></i> 编辑
                        </button>
                        ${schedule.booked_count === 0 ? 
                            `<button class="btn btn-sm btn-danger" onclick="deleteSchedule(${schedule.schedule_id})">
                                <i class="fas fa-trash"></i> 删除
                            </button>` : ''}
                    </div>
                </td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 显示新增排班模态框
function showAddScheduleModal() {
    document.getElementById('add-schedule-modal').classList.add('show');
}

// 关闭新增排班模态框
function closeAddScheduleModal() {
    document.getElementById('add-schedule-modal').classList.remove('show');
}

// 提交新增排班
async function submitAddSchedule() {
    const doctorId = document.getElementById('modal-doctor-id').value;
    const clinicId = document.getElementById('modal-clinic-id').value;
    const scheduleDate = document.getElementById('modal-schedule-date').value;
    const timeSlot = document.getElementById('modal-time-slot').value;
    const maxPatients = document.getElementById('modal-max-patients').value;
    
    if (!doctorId || !clinicId || !scheduleDate) {
        showMessage('请填写必填项', 'error');
        return;
    }
    
    try {
        await apiRequest('/admin/schedules', {
            method: 'POST',
            body: JSON.stringify({
                doctor_id: parseInt(doctorId),
                clinic_id: parseInt(clinicId),
                schedule_date: scheduleDate,
                time_slot: timeSlot,
                max_patients: parseInt(maxPatients)
            })
        });
        
        showMessage('排班创建成功', 'success');
        closeAddScheduleModal();
        loadSchedules();
    } catch (error) {
        showMessage('创建失败：' + error.message, 'error');
    }
}

// 编辑排班
async function editSchedule(scheduleId) {
    try {
        // 先从当前列表中查找，如果找不到再从服务器获取
        let schedule = currentSchedulesList.find(s => s.schedule_id === scheduleId);
        
        if (!schedule) {
            // 如果当前列表中没有，从服务器获取
            const response = await apiRequest(`/admin/schedules?per_page=1000`);
            schedule = response.data.find(s => s.schedule_id === scheduleId);
        }
        
        if (!schedule) {
            showMessage('排班不存在', 'error');
            return;
        }
        
        // 加载医生和诊室列表
        await loadDoctorsForScheduleModal('edit-schedule-doctor');
        await loadClinicsForScheduleModal('edit-schedule-clinic');
        
        // 填充表单
        document.getElementById('edit-schedule-id').value = schedule.schedule_id;
        document.getElementById('edit-schedule-doctor').value = schedule.doctor_id;
        document.getElementById('edit-schedule-clinic').value = schedule.clinic_id;
        document.getElementById('edit-schedule-date').value = schedule.schedule_date;
        document.getElementById('edit-schedule-time-slot').value = schedule.time_slot;
        document.getElementById('edit-schedule-max-patients').value = schedule.max_patients;
        
        document.getElementById('edit-schedule-modal').classList.add('show');
    } catch (error) {
        showMessage('加载排班信息失败：' + error.message, 'error');
    }
}

// 关闭编辑排班模态框
function closeEditScheduleModal() {
    document.getElementById('edit-schedule-modal').classList.remove('show');
}

// 提交编辑排班
async function submitEditSchedule() {
    const scheduleId = document.getElementById('edit-schedule-id').value;
    const doctorId = document.getElementById('edit-schedule-doctor').value;
    const clinicId = document.getElementById('edit-schedule-clinic').value;
    const scheduleDate = document.getElementById('edit-schedule-date').value;
    const timeSlot = document.getElementById('edit-schedule-time-slot').value;
    const maxPatients = document.getElementById('edit-schedule-max-patients').value;
    
    if (!doctorId || !clinicId || !scheduleDate) {
        showMessage('请填写必填项', 'error');
        return;
    }
    
    try {
        await apiRequest(`/admin/schedules/${scheduleId}`, {
            method: 'PUT',
            body: JSON.stringify({
                doctor_id: parseInt(doctorId),
                clinic_id: parseInt(clinicId),
                schedule_date: scheduleDate,
                time_slot: timeSlot,
                max_patients: parseInt(maxPatients)
            })
        });
        
        showMessage('排班更新成功', 'success');
        closeEditScheduleModal();
        loadSchedules();
    } catch (error) {
        showMessage('更新失败：' + error.message, 'error');
    }
}

// 删除排班
async function deleteSchedule(scheduleId) {
    if (!confirm('确定要删除这个排班吗？')) {
        return;
    }
    
    try {
        await apiRequest(`/admin/schedules/${scheduleId}`, {
            method: 'DELETE'
        });
        showMessage('删除成功', 'success');
        loadSchedules();
    } catch (error) {
        showMessage('删除失败：' + error.message, 'error');
    }
}

// 加载统计数据
async function loadStatistics() {
    const startDate = document.getElementById('stats-start-date').value;
    const endDate = document.getElementById('stats-end-date').value;
    
    if (!startDate || !endDate) {
        showMessage('请选择日期范围', 'error');
        return;
    }
    
    // 根据当前选中的标签页加载不同的统计数据
    const activeTab = document.querySelector('.stats-tab.active').getAttribute('data-tab');
    
    if (activeTab === 'revenue') {
        loadRevenueStats(startDate, endDate);
    } else if (activeTab === 'department') {
        loadDepartmentStats(startDate, endDate);
    } else if (activeTab === 'doctor') {
        loadDoctorStats(startDate, endDate);
    }
}

// 加载收入统计
async function loadRevenueStats(startDate, endDate) {
    try {
        const response = await apiRequest(`/admin/statistics/revenue?start_date=${startDate}&end_date=${endDate}`);
        displayRevenueTable(response.data);
    } catch (error) {
        showMessage('加载收入统计失败：' + error.message, 'error');
    }
}

// 显示收入统计表格
function displayRevenueTable(data) {
    const container = document.getElementById('revenue-table');
    
    if (data.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无数据</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>日期</th>
                    <th>就诊人次</th>
                    <th>挂号费</th>
                    <th>诊疗费</th>
                    <th>药品费</th>
                    <th>检查费</th>
                    <th>总收入</th>
                    <th>医保支付</th>
                    <th>自费金额</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    let totalVisits = 0;
    let totalRevenue = 0;
    
    data.forEach(row => {
        totalVisits += row.visit_count;
        totalRevenue += row.total_revenue;
        
        table += `
            <tr>
                <td>${formatDate(row.payment_date)}</td>
                <td>${row.visit_count}</td>
                <td>¥${row.total_registration.toFixed(2)}</td>
                <td>¥${row.total_consultation.toFixed(2)}</td>
                <td>¥${row.total_medicine.toFixed(2)}</td>
                <td>¥${row.total_examination.toFixed(2)}</td>
                <td><strong>¥${row.total_revenue.toFixed(2)}</strong></td>
                <td>¥${row.total_insurance.toFixed(2)}</td>
                <td>¥${row.total_self_pay.toFixed(2)}</td>
            </tr>
        `;
    });
    
    table += `
            <tr style="background: #f8f9fa; font-weight: bold;">
                <td>合计</td>
                <td>${totalVisits}</td>
                <td colspan="5"></td>
                <td><strong>¥${totalRevenue.toFixed(2)}</strong></td>
                <td colspan="1"></td>
            </tr>
        </tbody>
        </table>
    `;
    
    container.innerHTML = table;
}

// 加载科室统计
async function loadDepartmentStats(startDate, endDate) {
    try {
        const response = await apiRequest(`/admin/statistics/department?start_date=${startDate}&end_date=${endDate}`);
        displayDepartmentTable(response.data);
    } catch (error) {
        showMessage('加载科室统计失败：' + error.message, 'error');
    }
}

// 显示科室统计表格
function displayDepartmentTable(data) {
    const container = document.getElementById('department-table');
    
    if (data.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无数据</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>科室名称</th>
                    <th>就诊人次</th>
                    <th>患者人数</th>
                    <th>总收入</th>
                    <th>平均收入</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    data.forEach(row => {
        table += `
            <tr>
                <td>${row.dept_name}</td>
                <td>${row.visit_count}</td>
                <td>${row.patient_count}</td>
                <td><strong>¥${row.total_revenue.toFixed(2)}</strong></td>
                <td>¥${row.avg_revenue_per_visit.toFixed(2)}</td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 加载医生工作量统计
async function loadDoctorStats(startDate, endDate) {
    try {
        const response = await apiRequest(`/admin/statistics/doctor?start_date=${startDate}&end_date=${endDate}`);
        displayDoctorTable(response.data);
    } catch (error) {
        showMessage('加载医生统计失败：' + error.message, 'error');
    }
}

// 显示医生统计表格
function displayDoctorTable(data) {
    const container = document.getElementById('doctor-table');
    
    if (data.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无数据</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>医生姓名</th>
                    <th>职称</th>
                    <th>科室</th>
                    <th>就诊人次</th>
                    <th>患者人数</th>
                    <th>总收入</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    data.forEach(row => {
        table += `
            <tr>
                <td>${row.doctor_name}</td>
                <td>${row.title}</td>
                <td>${row.dept_name}</td>
                <td>${row.visit_count}</td>
                <td>${row.patient_count}</td>
                <td><strong>¥${row.total_revenue.toFixed(2)}</strong></td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 加载医生列表
async function loadDoctors() {
    const deptId = document.getElementById('doctor-dept-filter').value;
    let url = '/admin/doctors?per_page=100';
    if (deptId) url += `&dept_id=${deptId}`;
    
    try {
        const response = await apiRequest(url);
        displayDoctorsList(response.data);
    } catch (error) {
        showMessage('加载医生列表失败：' + error.message, 'error');
    }
}

// 显示医生列表
function displayDoctorsList(doctors) {
    const container = document.getElementById('doctors-list');
    
    if (doctors.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无医生记录</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>工号</th>
                    <th>姓名</th>
                    <th>性别</th>
                    <th>职称</th>
                    <th>科室</th>
                    <th>擅长领域</th>
                    <th>联系电话</th>
                    <th>状态</th>
                    <th>操作</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    doctors.forEach(doctor => {
        table += `
            <tr>
                <td>${doctor.emp_no}</td>
                <td>${doctor.name}</td>
                <td>${doctor.gender}</td>
                <td>${doctor.title}</td>
                <td>${doctor.dept_name}</td>
                <td>${doctor.specialization || '-'}</td>
                <td>${doctor.phone || '-'}</td>
                <td><span class="badge ${doctor.status === '在职' ? 'badge-success' : 'badge-warning'}">${doctor.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editDoctor(${doctor.doctor_id})">
                        <i class="fas fa-edit"></i> 编辑
                    </button>
                </td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 编辑医生
async function editDoctor(doctorId) {
    try {
        // 获取所有医生，找到要编辑的医生
        const response = await apiRequest('/admin/doctors?per_page=1000');
        const doctor = response.data.find(d => d.doctor_id === doctorId);
        
        if (!doctor) {
            showMessage('医生不存在', 'error');
            return;
        }
        
        // 加载科室列表
        await loadDepartmentsForDoctorModal('edit-doctor-dept');
        
        // 填充表单
        document.getElementById('edit-doctor-id').value = doctor.doctor_id;
        document.getElementById('edit-doctor-name').value = doctor.name;
        document.getElementById('edit-doctor-title').value = doctor.title;
        document.getElementById('edit-doctor-dept').value = doctor.dept_id;
        document.getElementById('edit-doctor-specialization').value = doctor.specialization || '';
        document.getElementById('edit-doctor-phone').value = doctor.phone || '';
        document.getElementById('edit-doctor-status').value = doctor.status;
        
        document.getElementById('edit-doctor-modal').classList.add('show');
    } catch (error) {
        showMessage('加载医生信息失败：' + error.message, 'error');
    }
}

// 关闭编辑医生模态框
function closeEditDoctorModal() {
    document.getElementById('edit-doctor-modal').classList.remove('show');
}

// 提交编辑医生
async function submitEditDoctor() {
    const doctorId = document.getElementById('edit-doctor-id').value;
    const name = document.getElementById('edit-doctor-name').value.trim();
    const title = document.getElementById('edit-doctor-title').value;
    const deptId = document.getElementById('edit-doctor-dept').value;
    const specialization = document.getElementById('edit-doctor-specialization').value.trim();
    const phone = document.getElementById('edit-doctor-phone').value.trim();
    const status = document.getElementById('edit-doctor-status').value;
    
    if (!name) {
        showMessage('请输入医生姓名', 'error');
        return;
    }
    
    if (!title) {
        showMessage('请选择职称', 'error');
        return;
    }
    
    if (!deptId) {
        showMessage('请选择所属科室', 'error');
        return;
    }
    
    try {
        await apiRequest(`/admin/doctors/${doctorId}`, {
            method: 'PUT',
            body: JSON.stringify({
                name: name,
                title: title,
                dept_id: parseInt(deptId),
                specialization: specialization,
                phone: phone,
                status: status
            })
        });
        
        showMessage('医生信息更新成功', 'success');
        closeEditDoctorModal();
        loadDoctors();
    } catch (error) {
        showMessage('更新失败：' + error.message, 'error');
    }
}

// 加载科室列表（用于医生编辑模态框）
async function loadDepartmentsForDoctorModal(selectId) {
    try {
        const response = await apiRequest('/departments');
        const select = document.getElementById(selectId);
        select.innerHTML = '<option value="">请选择科室</option>';
        response.data.forEach(dept => {
            select.innerHTML += `<option value="${dept.dept_id}">${dept.dept_name}</option>`;
        });
    } catch (error) {
        console.error('加载科室失败：', error);
    }
}

// 加载员工列表
async function loadEmployees() {
    const position = document.getElementById('employee-position-filter').value;
    let url = '/admin/employees?per_page=100';
    if (position) url += `&position=${position}`;
    
    try {
        const response = await apiRequest(url);
        displayEmployeesList(response.data);
    } catch (error) {
        showMessage('加载员工列表失败：' + error.message, 'error');
    }
}

// 显示员工列表
function displayEmployeesList(employees) {
    const container = document.getElementById('employees-list');
    
    if (employees.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无员工记录</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>工号</th>
                    <th>姓名</th>
                    <th>性别</th>
                    <th>岗位</th>
                    <th>科室</th>
                    <th>联系电话</th>
                    <th>入职时间</th>
                    <th>状态</th>
                    <th>操作</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    employees.forEach(emp => {
        table += `
            <tr>
                <td>${emp.emp_no}</td>
                <td>${emp.name}</td>
                <td>${emp.gender}</td>
                <td>${emp.position}</td>
                <td>${emp.dept_name || '-'}</td>
                <td>${emp.phone || '-'}</td>
                <td>${formatDate(emp.hire_date)}</td>
                <td><span class="badge ${emp.status === '在职' ? 'badge-success' : 'badge-warning'}">${emp.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editEmployee(${emp.employee_id})">
                        <i class="fas fa-edit"></i> 编辑
                    </button>
                </td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 编辑员工
async function editEmployee(employeeId) {
    try {
        // 获取员工信息
        const response = await apiRequest('/admin/employees?per_page=100');
        const employee = response.data.find(e => e.employee_id === employeeId);
        
        if (!employee) {
            showMessage('未找到员工信息', 'error');
            return;
        }
        
        // 填充表单
        document.getElementById('edit-employee-id').value = employee.employee_id;
        document.getElementById('edit-employee-name').value = employee.name;
        document.getElementById('edit-employee-phone').value = employee.phone || '';
        document.getElementById('edit-employee-status').value = employee.status;
        
        document.getElementById('edit-employee-modal').classList.add('show');
    } catch (error) {
        showMessage('加载员工信息失败：' + error.message, 'error');
    }
}

// 关闭编辑员工模态框
function closeEditEmployeeModal() {
    document.getElementById('edit-employee-modal').classList.remove('show');
}

// 提交编辑员工
async function submitEditEmployee() {
    const employeeId = document.getElementById('edit-employee-id').value;
    const phone = document.getElementById('edit-employee-phone').value.trim();
    const status = document.getElementById('edit-employee-status').value;
    
    try {
        await apiRequest(`/admin/employees/${employeeId}`, {
            method: 'PUT',
            body: JSON.stringify({
                phone: phone,
                status: status
            })
        });
        
        showMessage('员工信息更新成功', 'success');
        closeEditEmployeeModal();
        loadEmployees();
    } catch (error) {
        showMessage('更新失败：' + error.message, 'error');
    }
}

// ==================== 诊室管理 ====================

// 加载诊室列表
async function loadClinics() {
    const deptId = document.getElementById('clinic-dept-filter').value;
    let url = '/admin/clinics?per_page=100';
    if (deptId) url += `&dept_id=${deptId}`;
    
    try {
        const response = await apiRequest(url);
        displayClinicsList(response.data);
    } catch (error) {
        showMessage('加载诊室列表失败：' + error.message, 'error');
    }
}

// 显示诊室列表
function displayClinicsList(clinics) {
    const container = document.getElementById('clinics-list');
    
    if (clinics.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无诊室记录</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>诊室编号</th>
                    <th>所属科室</th>
                    <th>位置</th>
                    <th>状态</th>
                    <th>操作</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    clinics.forEach(clinic => {
        const statusClass = clinic.status === '开放' ? 'badge-success' : 
                           clinic.status === '关闭' ? 'badge-danger' : 'badge-warning';
        
        table += `
            <tr>
                <td><strong>${clinic.clinic_no}</strong></td>
                <td>${clinic.dept_name || '-'}</td>
                <td>${clinic.location || '-'}</td>
                <td><span class="badge ${statusClass}">${clinic.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="editClinic(${clinic.clinic_id})">
                            <i class="fas fa-edit"></i> 编辑
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteClinic(${clinic.clinic_id})">
                            <i class="fas fa-trash"></i> 删除
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 显示新增诊室模态框
function showAddClinicModal() {
    // 加载科室列表
    loadDepartmentsForClinicModal('modal-clinic-dept');
    
    // 清空表单
    document.getElementById('modal-clinic-no').value = '';
    document.getElementById('modal-clinic-dept').value = '';
    document.getElementById('modal-clinic-location').value = '';
    document.getElementById('modal-clinic-status').value = '开放';
    
    document.getElementById('add-clinic-modal').classList.add('show');
}

// 关闭新增诊室模态框
function closeAddClinicModal() {
    document.getElementById('add-clinic-modal').classList.remove('show');
}

// 提交新增诊室
async function submitAddClinic() {
    const clinicNo = document.getElementById('modal-clinic-no').value.trim();
    const deptId = document.getElementById('modal-clinic-dept').value;
    const location = document.getElementById('modal-clinic-location').value.trim();
    const status = document.getElementById('modal-clinic-status').value;
    
    if (!clinicNo) {
        showMessage('请输入诊室编号', 'error');
        return;
    }
    
    if (!deptId) {
        showMessage('请选择所属科室', 'error');
        return;
    }
    
    try {
        await apiRequest('/admin/clinics', {
            method: 'POST',
            body: JSON.stringify({
                clinic_no: clinicNo,
                dept_id: parseInt(deptId),
                location: location,
                status: status
            })
        });
        
        showMessage('诊室创建成功', 'success');
        closeAddClinicModal();
        loadClinics();
    } catch (error) {
        showMessage('创建失败：' + error.message, 'error');
    }
}

// 编辑诊室
async function editClinic(clinicId) {
    try {
        // 获取所有诊室，找到要编辑的诊室
        const response = await apiRequest('/admin/clinics?per_page=100');
        const clinic = response.data.find(c => c.clinic_id === clinicId);
        
        if (!clinic) {
            showMessage('诊室不存在', 'error');
            return;
        }
        
        // 加载科室列表
        await loadDepartmentsForClinicModal('edit-clinic-dept');
        
        // 填充表单
        document.getElementById('edit-clinic-id').value = clinic.clinic_id;
        document.getElementById('edit-clinic-no').value = clinic.clinic_no;
        document.getElementById('edit-clinic-dept').value = clinic.dept_id;
        document.getElementById('edit-clinic-location').value = clinic.location || '';
        document.getElementById('edit-clinic-status').value = clinic.status;
        
        document.getElementById('edit-clinic-modal').classList.add('show');
    } catch (error) {
        showMessage('加载诊室信息失败：' + error.message, 'error');
    }
}

// 关闭编辑诊室模态框
function closeEditClinicModal() {
    document.getElementById('edit-clinic-modal').classList.remove('show');
}

// 提交编辑诊室
async function submitEditClinic() {
    const clinicId = document.getElementById('edit-clinic-id').value;
    const clinicNo = document.getElementById('edit-clinic-no').value.trim();
    const deptId = document.getElementById('edit-clinic-dept').value;
    const location = document.getElementById('edit-clinic-location').value.trim();
    const status = document.getElementById('edit-clinic-status').value;
    
    if (!clinicNo) {
        showMessage('请输入诊室编号', 'error');
        return;
    }
    
    if (!deptId) {
        showMessage('请选择所属科室', 'error');
        return;
    }
    
    try {
        await apiRequest(`/admin/clinics/${clinicId}`, {
            method: 'PUT',
            body: JSON.stringify({
                clinic_no: clinicNo,
                dept_id: parseInt(deptId),
                location: location,
                status: status
            })
        });
        
        showMessage('诊室信息更新成功', 'success');
        closeEditClinicModal();
        loadClinics();
    } catch (error) {
        showMessage('更新失败：' + error.message, 'error');
    }
}

// 删除诊室
async function deleteClinic(clinicId) {
    if (!confirm('确定要删除这个诊室吗？如果诊室有正在使用的排班，将无法删除。')) {
        return;
    }
    
    try {
        await apiRequest(`/admin/clinics/${clinicId}`, {
            method: 'DELETE'
        });
        
        showMessage('诊室删除成功', 'success');
        loadClinics();
    } catch (error) {
        showMessage('删除失败：' + error.message, 'error');
    }
}

// 加载科室列表（用于诊室模态框）
async function loadDepartmentsForClinicModal(selectId) {
    try {
        const response = await apiRequest('/departments');
        const select = document.getElementById(selectId);
        select.innerHTML = '<option value="">请选择科室</option>';
        response.data.forEach(dept => {
            select.innerHTML += `<option value="${dept.dept_id}">${dept.dept_name}</option>`;
        });
    } catch (error) {
        console.error('加载科室失败：', error);
    }
}

