# Flask应用主文件
from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from models import db
from sqlalchemy import text 

# 导入蓝图
from routes.patient_routes import patient_bp
from routes.reception_routes import reception_bp
from routes.admin_routes import admin_bp
from routes.doctor_routes import doctor_bp

def create_app(config_class=Config):
    """应用工厂函数"""
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # 初始化扩展
    db.init_app(app)
    CORS(app)  # 启用跨域支持
    
    # 注册蓝图
    app.register_blueprint(patient_bp)
    app.register_blueprint(reception_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(doctor_bp)
    
    # 根路由
    @app.route('/')
    def index():
        return jsonify({
            'message': '欢迎使用社区医院门诊管理系统API',
            'version': '1.0.0',
            'endpoints': {
                'patient': '/api/patients - 患者管理',
                'appointment': '/api/appointments - 预约管理',
                'reception': '/api/reception - 前台管理',
                'doctor': '/api/doctor - 医生功能',
                'admin': '/api/admin - 管理员功能',
                'statistics': '/api/admin/statistics - 统计报表'
            }
        })
    
    # 健康检查
    @app.route('/health')
    def health():
        try:
            # 测试数据库连接
            db.session.execute(text('SELECT 1'))  # 使用顶部导入的text
            return jsonify({'status': 'healthy', 'database': 'connected'})
        except Exception as e:
            return jsonify({'status': 'unhealthy', 'database': 'disconnected', 'error': str(e)}), 500
    
    # 错误处理
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'success': False, 'message': '资源未找到'}), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        return jsonify({'success': False, 'message': '服务器内部错误'}), 500
    
    return app


if __name__ == '__main__':
    app = create_app()
    
    print("""
╔════════════════════════════════════════════════════╗
║     社区医院门诊管理系统 - 后端API服务              ║
║                                                    ║
║     服务地址: http://localhost:5000                ║
║     API文档: http://localhost:5000/                ║
║     健康检查: http://localhost:5000/health         ║
║                                                    ║
║     按 Ctrl+C 停止服务                             ║
╚════════════════════════════════════════════════════╝
    """)
    
    app.run(host='0.0.0.0', port=5000, debug=True)

