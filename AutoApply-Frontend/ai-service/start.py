#!/usr/bin/env python3
"""
AutoApply AI Service 启动脚本
"""

import os
import sys
import subprocess
from pathlib import Path

def check_python_version():
    """检查Python版本"""
    if sys.version_info < (3, 8):
        print("❌ 需要Python 3.8或更高版本")
        print(f"当前版本: {sys.version}")
        sys.exit(1)
    else:
        print(f"✅ Python版本检查通过: {sys.version}")

def install_dependencies():
    """安装依赖"""
    print("📦 正在安装依赖...")
    try:
        subprocess.check_call([
            sys.executable, "-m", "pip", "install", "-r", "requirements.txt"
        ])
        print("✅ 依赖安装完成")
    except subprocess.CalledProcessError as e:
        print(f"❌ 依赖安装失败: {e}")
        sys.exit(1)

def setup_environment():
    """设置环境变量"""
    env_file = Path(".env")
    if not env_file.exists():
        print("🔧 创建环境配置文件...")
        env_content = """# AutoApply AI Service 配置
# OpenAI API密钥（可选，不配置则使用基础分析）
OPENAI_API_KEY=your-openai-api-key-here

# 服务配置
HOST=0.0.0.0
PORT=8000
DEBUG=True

# 日志配置
LOG_LEVEL=INFO
LOG_FILE=ai-service.log
"""
        with open(env_file, "w", encoding="utf-8") as f:
            f.write(env_content)
        print("✅ 环境配置文件已创建: .env")
        print("💡 请编辑 .env 文件配置您的OpenAI API密钥（可选）")

def start_service():
    """启动服务"""
    print("🚀 启动AutoApply AI服务...")
    print("📍 服务地址: http://localhost:8000")
    print("📖 API文档: http://localhost:8000/docs")
    print("🔍 健康检查: http://localhost:8000/health")
    print("\n按 Ctrl+C 停止服务\n")
    
    try:
        # 导入并启动服务
        from app.main import app
        import uvicorn
        
        uvicorn.run(
            app,
            host="0.0.0.0",
            port=8000,
            reload=True,
            log_level="info"
        )
    except ImportError as e:
        print(f"❌ 导入模块失败: {e}")
        print("请确保已正确安装依赖")
        sys.exit(1)
    except KeyboardInterrupt:
        print("\n🛑 服务已停止")
    except Exception as e:
        print(f"❌ 服务启动失败: {e}")
        sys.exit(1)

def main():
    """主函数"""
    print("=" * 50)
    print("🤖 AutoApply AI Service")
    print("智能求职助手AI微服务")
    print("=" * 50)
    
    # 检查Python版本
    check_python_version()
    
    # 设置环境
    setup_environment()
    
    # 安装依赖
    install_dependencies()
    
    # 启动服务
    start_service()

if __name__ == "__main__":
    main()
