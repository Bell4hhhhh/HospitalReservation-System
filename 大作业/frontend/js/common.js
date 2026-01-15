// 通用JavaScript函数

// 显示提示消息
function showMessage(message, type = 'info') {
    // 创建消息元素
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${type}`;
    messageDiv.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'times-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // 添加到页面
    document.body.appendChild(messageDiv);
    
    // 3秒后自动移除
    setTimeout(() => {
        messageDiv.style.opacity = '0';
        setTimeout(() => messageDiv.remove(), 300);
    }, 3000);
}

// API请求封装
async function apiRequest(url, options = {}) {
    try {
        const response = await fetch(`${API_BASE_URL}${url}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || '请求失败');
        }
        
        return data;
    } catch (error) {
        console.error('API Request Error:', error);
        throw error;
    }
}

// 格式化日期
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// 格式化日期时间
function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// 获取状态样式类
function getStatusClass(status) {
    const statusMap = {
        '待确认': 'badge-warning',
        '已确认': 'badge-success',
        '已取消': 'badge-danger',
        '已完成': 'badge-info',
        '等待中': 'badge-warning',
        '就诊中': 'badge-info',
        '已离院': 'badge-success',
        '待支付': 'badge-warning',
        '已支付': 'badge-success',
        '已退费': 'badge-danger',
        '正常': 'badge-success',
        '停诊': 'badge-danger',
        '已满': 'badge-warning'
    };
    return statusMap[status] || 'badge-info';
}

// 添加消息样式
const style = document.createElement('style');
style.textContent = `
    .message {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        transition: opacity 0.3s ease;
    }
    
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .message-success {
        background: #f6ffed;
        border: 1px solid #b7eb8f;
        color: #52c41a;
    }
    
    .message-error {
        background: #fff1f0;
        border: 1px solid #ffa39e;
        color: #f5222d;
    }
    
    .message-info {
        background: #e6f7ff;
        border: 1px solid #91d5ff;
        color: #1890ff;
    }
    
    .message i {
        font-size: 18px;
    }
`;
document.head.appendChild(style);

