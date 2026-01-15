// 医生端功能实现
let currentDoctor = null;
let currentVisit = null;
let prescriptionItems = [];

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    initDatePickers();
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
                
                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                
                pages.forEach(p => p.classList.remove('active'));
                document.getElementById(`${targetPage}-page`).classList.add('active');
            }
        });
    });
}

// 切换诊疗记录和处方管理的标签页
function switchDoctorTab(tabName) {
    // 切换标签按钮
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => btn.classList.remove('active'));
    
    if (tabName === 'diagnosis') {
        tabButtons[0].classList.add('active');
    } else if (tabName === 'prescription') {
        tabButtons[1].classList.add('active');
    }
    
    // 切换标签内容
    const diagnosisContent = document.getElementById('diagnosis-tab-content');
    const prescriptionContent = document.getElementById('prescription-tab-content');
    
    if (tabName === 'diagnosis') {
        diagnosisContent.classList.add('active');
        diagnosisContent.style.display = 'block';
        prescriptionContent.classList.remove('active');
        prescriptionContent.style.display = 'none';
    } else if (tabName === 'prescription') {
        prescriptionContent.classList.add('active');
        prescriptionContent.style.display = 'block';
        diagnosisContent.classList.remove('active');
        diagnosisContent.style.display = 'none';
    }
}

// 初始化日期选择器
function initDatePickers() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('filter-date').value = today;
    
    const weekLater = new Date();
    weekLater.setDate(weekLater.getDate() + 7);
    
    document.getElementById('schedule-start-date').value = today;
    document.getElementById('schedule-end-date').value = weekLater.toISOString().split('T')[0];
}

// 绑定事件
function bindEvents() {
    // 医生信息加载
    document.getElementById('btn-load-doctor').addEventListener('click', loadDoctorInfo);
    
    // 患者列表
    document.getElementById('btn-load-patients').addEventListener('click', loadMyPatients);
    
    // 共享的就诊ID加载
    document.getElementById('btn-load-shared-visit').addEventListener('click', loadSharedVisit);
    
    // 诊疗记录
    document.getElementById('btn-start-diagnosis').addEventListener('click', startDiagnosis);
    document.getElementById('btn-save-diagnosis').addEventListener('click', saveDiagnosis);
    document.getElementById('btn-complete-diagnosis').addEventListener('click', completeDiagnosis);
    
    // 处方管理
    document.getElementById('btn-add-medicine').addEventListener('click', addMedicine);
    document.getElementById('btn-save-prescription').addEventListener('click', savePrescription);
    
    // 排班查询
    document.getElementById('btn-load-schedules').addEventListener('click', loadMySchedules);
}

// 加载医生信息
async function loadDoctorInfo() {
    const searchValue = document.getElementById('doctor-search').value.trim();
    
    if (!searchValue) {
        showMessage('请输入医生ID或姓名', 'error');
        return;
    }
    
    try {
        // 使用后端搜索API，支持按ID或姓名搜索
        const response = await apiRequest(`/admin/doctors?search=${encodeURIComponent(searchValue)}&per_page=10`);
        
        if (!response.data || response.data.length === 0) {
            showMessage('未找到医生信息，请检查输入的ID或姓名是否正确', 'error');
            return;
        }
        
        // 如果有多个结果，使用第一个（通常搜索ID会精确匹配，姓名可能有多个）
        const doctor = response.data[0];
        
        // 如果有多个结果，提示用户
        if (response.data.length > 1) {
            const names = response.data.map(d => d.name).join('、');
            showMessage(`找到${response.data.length}位医生：${names}，已加载 ${doctor.name}`, 'info');
        }
        
        currentDoctor = doctor;
        document.getElementById('info-doctor-id').textContent = doctor.doctor_id;
        document.getElementById('info-doctor-name').textContent = doctor.name;
        document.getElementById('info-doctor-title').textContent = doctor.title;
        document.getElementById('info-doctor-dept').textContent = doctor.dept_name;
        document.getElementById('doctor-info').style.display = 'block';
        
        showMessage(`医生信息加载成功：${doctor.name}（${doctor.title}）`, 'success');
        loadMyPatients();
    } catch (error) {
        showMessage('加载医生信息失败：' + error.message, 'error');
    }
}

// 加载我的患者
async function loadMyPatients() {
    if (!currentDoctor) {
        showMessage('请先加载医生信息', 'error');
        return;
    }
    
    const date = document.getElementById('filter-date').value;
    const status = document.getElementById('filter-status').value;
    
    let url = `/reception/visits?page=1&per_page=100&date=${date}`;
    
    try {
        const response = await apiRequest(url);
        // 过滤出当前医生的患者
        let visits = response.data.filter(v => v.doctor_id === currentDoctor.doctor_id);
        
        if (status) {
            visits = visits.filter(v => v.status === status);
        }
        
        displayPatientsList(visits);
    } catch (error) {
        showMessage('加载患者列表失败：' + error.message, 'error');
    }
}

// 显示患者列表
function displayPatientsList(visits) {
    const container = document.getElementById('patients-list');
    
    if (visits.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无患者</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>就诊ID</th>
                    <th>患者姓名</th>
                    <th>性别</th>
                    <th>联系电话</th>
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
                <td>${visit.patient_gender}</td>
                <td>${visit.patient_phone}</td>
                <td>${visit.clinic_no}</td>
                <td>${formatDateTime(visit.arrival_time)}</td>
                <td><span class="badge ${getStatusClass(visit.status)}">${visit.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="startDiagnosisForPatient(${visit.visit_id})">
                            <i class="fas fa-stethoscope"></i> 诊疗
                        </button>
                        <button class="btn btn-sm btn-success" onclick="writePrescription(${visit.visit_id})">
                            <i class="fas fa-prescription"></i> 处方
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

// 开始诊疗（从患者列表）
function startDiagnosisForPatient(visitId) {
    document.getElementById('shared-visit-id').value = visitId;
    // 切换到诊疗记录和处方管理页面
    document.querySelector('[data-page="diagnosis-prescription"]').click();
    setTimeout(() => {
        loadSharedVisit();
        switchDoctorTab('diagnosis');
    }, 100);
}

// 开具处方（从患者列表）
function writePrescription(visitId) {
    document.getElementById('shared-visit-id').value = visitId;
    // 切换到诊疗记录和处方管理页面
    document.querySelector('[data-page="diagnosis-prescription"]').click();
    setTimeout(() => {
        loadSharedVisit();
        switchDoctorTab('prescription');
    }, 100);
}

// 加载共享的就诊信息（用于诊疗和处方）
async function loadSharedVisit() {
    const visitId = document.getElementById('shared-visit-id').value;
    
    if (!visitId) {
        showMessage('请输入就诊ID', 'error');
        return;
    }
    
    try {
        const response = await apiRequest('/reception/visits?page=1&per_page=100');
        const visit = response.data.find(v => v.visit_id == visitId);
        
        if (!visit) {
            showMessage('未找到就诊记录', 'error');
            return;
        }
        
        currentVisit = visit;
        
        // 显示共享的患者信息
        document.getElementById('shared-patient-name').textContent = visit.patient_name;
        document.getElementById('shared-patient-gender').textContent = visit.patient_gender;
        document.getElementById('shared-patient-age').textContent = calculateAge(visit.patient_birth_date) || '未知';
        document.getElementById('shared-patient-phone').textContent = visit.patient_phone;
        document.getElementById('shared-patient-insurance').textContent = visit.patient_insurance || '未知';
        
        document.getElementById('shared-patient-info').style.display = 'block';
        
        // 显示操作按钮（开始就诊、保存、完成）
        document.getElementById('diagnosis-actions').style.display = 'block';
        
        // 默认隐藏标签页内容，等待点击"开始就诊"后才显示
        document.getElementById('diagnosis-prescription-tabs').style.display = 'none';
        document.getElementById('diagnosis-tab-content').style.display = 'none';
        document.getElementById('prescription-tab-content').style.display = 'none';
        
        // 如果已有诊疗信息，预填充到表单中（但不显示）
        if (visit.chief_complaint) {
            document.getElementById('chief-complaint').value = visit.chief_complaint;
        }
        if (visit.diagnosis) {
            document.getElementById('diagnosis').value = visit.diagnosis;
            document.getElementById('presc-diagnosis').textContent = visit.diagnosis;
        }
        if (visit.treatment_advice) {
            document.getElementById('treatment-advice').value = visit.treatment_advice;
        }
        
        // 预填充处方管理信息（但不显示）
        document.getElementById('presc-patient-name').textContent = visit.patient_name;
        
        // 加载已有的处方信息（但不显示，等待开始就诊后显示）
        await loadExistingPrescription(visitId, false); // false表示不立即显示
        
    } catch (error) {
        showMessage('加载失败：' + error.message, 'error');
    }
}

// 加载已有的处方信息
async function loadExistingPrescription(visitId, showImmediately = true) {
    try {
        const response = await apiRequest(`/doctor/prescriptions?visit_id=${visitId}`);
        if (response.data && response.data.length > 0) {
            // 如果有处方，加载到内存中
            prescriptionItems = [];
            response.data.forEach(presc => {
                if (presc.items && presc.items.length > 0) {
                    presc.items.forEach(item => {
                        prescriptionItems.push({
                            name: item.medicine_name,
                            specification: item.specification,
                            quantity: item.quantity,
                            unit_price: item.unit_price,
                            amount: item.unit_price * item.quantity,
                            dosage: item.dosage
                        });
                    });
                }
            });
            updateMedicineList();
            // 只有在允许立即显示时才显示处方列表
            if (showImmediately) {
                document.getElementById('medicine-list').style.display = 'block';
            }
        }
    } catch (error) {
        // 如果没有处方，忽略错误
        console.log('未找到已有处方');
    }
}

// 计算年龄
function calculateAge(birthDate) {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age + '岁';
}

// 开始就诊
async function startDiagnosis() {
    if (!currentVisit) {
        showMessage('请先加载就诊信息', 'error');
        return;
    }
    
    try {
        await apiRequest(`/reception/visits/${currentVisit.visit_id}`, {
            method: 'PUT',
            body: JSON.stringify({
                status: '就诊中'
            })
        });
        
        // 显示标签页和诊疗记录、处方管理内容
        document.getElementById('diagnosis-prescription-tabs').style.display = 'flex';
        document.getElementById('diagnosis-tab-content').style.display = 'block';
        document.getElementById('diagnosis-section').style.display = 'block';
        
        // 显示处方管理部分
        document.getElementById('presc-patient-info-section').style.display = 'block';
        document.getElementById('medicine-section').style.display = 'block';
        document.getElementById('prescription-actions').style.display = 'block';
        
        // 如果有已加载的处方，现在显示出来
        if (prescriptionItems && prescriptionItems.length > 0) {
            document.getElementById('medicine-list').style.display = 'block';
        }
        
        // 确保切换到诊疗记录标签页
        switchDoctorTab('diagnosis');
        
        showMessage('已开始就诊，可以填写诊疗记录和处方', 'success');
        currentVisit.status = '就诊中';
    } catch (error) {
        showMessage('操作失败：' + error.message, 'error');
    }
}

// 保存诊疗记录
async function saveDiagnosis() {
    if (!currentVisit) {
        showMessage('请先加载就诊信息', 'error');
        return;
    }
    
    const chiefComplaint = document.getElementById('chief-complaint').value.trim();
    const diagnosis = document.getElementById('diagnosis').value.trim();
    const treatmentAdvice = document.getElementById('treatment-advice').value.trim();
    
    if (!chiefComplaint || !diagnosis || !treatmentAdvice) {
        showMessage('请填写完整的诊疗信息', 'error');
        return;
    }
    
    try {
        await apiRequest(`/reception/visits/${currentVisit.visit_id}`, {
            method: 'PUT',
            body: JSON.stringify({
                chief_complaint: chiefComplaint,
                diagnosis: diagnosis,
                treatment_advice: treatmentAdvice
            })
        });
        
        showMessage('诊疗记录已保存', 'success');
    } catch (error) {
        showMessage('保存失败：' + error.message, 'error');
    }
}

// 完成就诊
async function completeDiagnosis() {
    if (!currentVisit) {
        showMessage('请先加载就诊信息', 'error');
        return;
    }
    
    const chiefComplaint = document.getElementById('chief-complaint').value.trim();
    const diagnosis = document.getElementById('diagnosis').value.trim();
    const treatmentAdvice = document.getElementById('treatment-advice').value.trim();
    
    if (!chiefComplaint || !diagnosis || !treatmentAdvice) {
        showMessage('请先填写并保存诊疗信息', 'error');
        return;
    }
    
    if (!confirm('确定完成就诊吗？完成后可以开处方')) {
        return;
    }
    
    try {
        await apiRequest(`/reception/visits/${currentVisit.visit_id}`, {
            method: 'PUT',
            body: JSON.stringify({
                status: '已完成',
                chief_complaint: chiefComplaint,
                diagnosis: diagnosis,
                treatment_advice: treatmentAdvice
            })
        });
        
        showMessage('就诊已完成，现在可以开处方了', 'success');
        
        // 更新就诊状态和诊断信息
        currentVisit.status = '已完成';
        currentVisit.diagnosis = diagnosis;
        currentVisit.chief_complaint = chiefComplaint;
        currentVisit.treatment_advice = treatmentAdvice;
        
        // 更新处方管理标签页中的诊断信息
        document.getElementById('presc-diagnosis').textContent = diagnosis || '未诊断';
        
        // 保持页面显示，不清空表单，允许继续开处方
        // 自动切换到处方管理标签页，方便开处方
        switchDoctorTab('prescription');
        
        // 刷新患者列表
        if (currentDoctor) {
            loadMyPatients();
        }
    } catch (error) {
        showMessage('操作失败：' + error.message, 'error');
    }
}


// 添加药品
function addMedicine() {
    const name = document.getElementById('medicine-name').value.trim();
    const spec = document.getElementById('medicine-spec').value.trim();
    const quantity = parseInt(document.getElementById('medicine-quantity').value) || 1;
    const price = parseFloat(document.getElementById('medicine-price').value) || 0;
    const dosage = document.getElementById('medicine-dosage').value.trim();
    
    if (!name) {
        showMessage('请填写药品名称', 'error');
        return;
    }
    
    // 检查是否已存在相同药品（防止重复添加）
    const existingIndex = prescriptionItems.findIndex(item => 
        item.name === name && item.specification === spec
    );
    
    if (existingIndex !== -1) {
        showMessage('该药品已添加！如需修改数量，请先删除后重新添加', 'warning');
        return;
    }
    
    // 使用精确计算（避免浮点数精度问题）
    const amount = Math.round(quantity * price * 100) / 100;
    
    const medicine = {
        name: name,
        specification: spec,
        quantity: quantity,
        unit_price: parseFloat(price.toFixed(2)),
        amount: amount,
        dosage: dosage
    };
    
    // 🔥 添加前的状态
    console.log('[addMedicine] 添加前数组长度:', prescriptionItems.length);
    console.log('[addMedicine] 添加前内容:', JSON.parse(JSON.stringify(prescriptionItems)));
    
    prescriptionItems.push(medicine);
    
    // 🔥 添加后的状态
    console.log('[addMedicine] 添加后数组长度:', prescriptionItems.length);
    console.log('[addMedicine] 添加后内容:', JSON.parse(JSON.stringify(prescriptionItems)));
    console.log('[addMedicine] 新添加的药品:', medicine);
    
    updateMedicineList();
    
    // 清空输入
    document.getElementById('medicine-name').value = '';
    document.getElementById('medicine-spec').value = '';
    document.getElementById('medicine-quantity').value = '1';
    document.getElementById('medicine-price').value = '0.00';
    document.getElementById('medicine-dosage').value = '';
    
    showMessage('药品已添加', 'success');
}

// 更新药品列表显示
function updateMedicineList() {
    // 🔥 显示更新时的状态
    console.log('[updateMedicineList] 当前数组长度:', prescriptionItems.length);
    console.log('[updateMedicineList] 当前内容:', JSON.parse(JSON.stringify(prescriptionItems)));
    
    const tbody = document.getElementById('medicine-tbody');
    tbody.innerHTML = '';
    
    let total = 0;
    
    prescriptionItems.forEach((item, index) => {
        total += item.amount;
        
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${item.name}</td>
            <td>${item.specification || '-'}</td>
            <td>${item.quantity}</td>
            <td>¥${item.unit_price.toFixed(2)}</td>
            <td>¥${item.amount.toFixed(2)}</td>
            <td>${item.dosage || '-'}</td>
            <td>
                <button class="btn btn-sm btn-danger" onclick="removeMedicine(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
    });
    
    document.getElementById('prescription-total').textContent = total.toFixed(2);
}

// 删除药品
function removeMedicine(index) {
    prescriptionItems.splice(index, 1);
    updateMedicineList();
    showMessage('药品已删除', 'info');
}

// 保存处方
async function savePrescription() {
    if (!currentVisit) {
        showMessage('请先加载就诊信息', 'error');
        return;
    }
    
    if (prescriptionItems.length === 0) {
        showMessage('请至少添加一个药品', 'error');
        return;
    }
    
    if (!currentDoctor) {
        showMessage('请先加载医生信息', 'error');
        return;
    }
    
    // 计算总金额
    const totalAmount = prescriptionItems.reduce((sum, item) => sum + item.amount, 0);
    
    // 显示详细的确认信息
    const confirmMsg = `确定保存处方吗？\n\n` +
        `患者：${currentVisit.patient_name}\n` +
        `药品数量：${prescriptionItems.length} 种\n` +
        `总金额：¥${totalAmount.toFixed(2)}\n\n` +
        `明细：\n` +
        prescriptionItems.map(item => 
            `  ${item.name} x${item.quantity} = ¥${item.amount.toFixed(2)}`
        ).join('\n');
    
    if (!confirm(confirmMsg)) {
        return;
    }
    
    try {
        // 调试日志
        console.log('=== 保存处方 ===');
        console.log('就诊ID:', currentVisit.visit_id);
        console.log('医生ID:', currentDoctor.doctor_id);
        console.log('药品数量:', prescriptionItems.length);
        console.log('药品明细:', prescriptionItems);
        console.log('前端计算总金额:', totalAmount.toFixed(2));
        
        const prescriptionData = {
            visit_id: currentVisit.visit_id,
            doctor_id: currentDoctor.doctor_id,
            items: prescriptionItems
        };
        
        console.log('发送数据:', JSON.stringify(prescriptionData, null, 2));
        
        const response = await apiRequest('/doctor/prescriptions', {
            method: 'POST',
            body: JSON.stringify(prescriptionData)
        });
        
        console.log('后端返回:', response);
        console.log('后端计算总金额:', response.data.total_amount);
        
        // 检查金额是否匹配
        if (Math.abs(response.data.total_amount - totalAmount) > 0.01) {
            console.warn('⚠️ 警告：前后端金额不一致！');
            console.warn('前端:', totalAmount.toFixed(2));
            console.warn('后端:', response.data.total_amount.toFixed(2));
        }
        
        showMessage('处方保存成功！处方ID: ' + response.data.prescription_id + '，总金额: ¥' + response.data.total_amount.toFixed(2), 'success');
        
        // 清空处方列表
        prescriptionItems = [];
        updateMedicineList();
        
        // 清空表单（不需要清空就诊ID，因为可能还需要继续操作）
        // document.getElementById('shared-visit-id').value = '';
        document.getElementById('presc-patient-info-section').style.display = 'none';
        document.getElementById('medicine-section').style.display = 'none';
        document.getElementById('medicine-list').style.display = 'none';
        document.getElementById('prescription-actions').style.display = 'none';
        currentVisit = null;
        
    } catch (error) {
        console.error('保存失败:', error);
        showMessage('保存失败：' + error.message, 'error');
    }
}

// 加载我的排班
async function loadMySchedules() {
    if (!currentDoctor) {
        showMessage('请先加载医生信息', 'error');
        return;
    }
    
    const startDate = document.getElementById('schedule-start-date').value;
    const endDate = document.getElementById('schedule-end-date').value;
    
    if (!startDate || !endDate) {
        showMessage('请选择开始日期和结束日期', 'error');
        return;
    }
    
    try {
        // 使用医生排班专用API，确保与管理端数据同步
        let url = `/doctor/${currentDoctor.doctor_id}/schedules?start_date=${startDate}`;
        if (endDate) {
            url += `&end_date=${endDate}`;
        }
        
        const response = await apiRequest(url);
        displayScheduleList(response.data);
    } catch (error) {
        showMessage('加载排班失败：' + error.message, 'error');
    }
}

// 显示排班列表
function displayScheduleList(schedules) {
    const container = document.getElementById('schedule-list');
    
    if (schedules.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无排班</p>';
        return;
    }
    
    let table = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>日期</th>
                    <th>时间段</th>
                    <th>诊室</th>
                    <th>已约/总数</th>
                    <th>状态</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    schedules.forEach(schedule => {
        table += `
            <tr>
                <td>${formatDate(schedule.schedule_date)}</td>
                <td>${schedule.time_slot}</td>
                <td>${schedule.clinic_no}</td>
                <td>${schedule.booked_count}/${schedule.max_patients}</td>
                <td><span class="badge ${getStatusClass(schedule.status)}">${schedule.status}</span></td>
            </tr>
        `;
    });
    
    table += '</tbody></table>';
    container.innerHTML = table;
}

