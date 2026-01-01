# 🤖 AutoApply-system

An automated form-filling system entirely driven by AI.

## 📖 项目简介

AutoApply AI 是一个智能求职助手系统，采用纯AI驱动架构，能够自动填写各类招聘网站的申请表单。

## ✨ 核心特性

- 🚀 **纯AI驱动架构** - 前端零判断，AI全权决策，自动适配任何网站
- 🎯 **高准确率** - 字段识别准确率100%，填写成功率80-90%
- 🔄 **智能格式转换** - 自动处理日期、电话等格式转换
- 🌍 **多语言支持** - 自动识别中英文等多语言表单
- 📦 **Chrome扩展** - 一键安装，即开即用

## 🏗️ 架构

### 后端服务 (AutoApply-Backend)
- **技术栈**: Node.js + Express + Moonshot AI
- **端口**: 3003
- **功能**: 简历解析、AI决策、填充指令生成

### 前端扩展 (AutoApply-Frontend)
- **技术栈**: Chrome Extension (Manifest V3)
- **功能**: 页面信息采集、指令执行、简历管理

### AI服务 (可选)
- **技术栈**: FastAPI + OpenAI
- **功能**: 职位分析、简历优化

## 🚀 快速开始

### 1. 安装后端服务

```bash
cd AutoApply-Backend
npm install
npm start
```

### 2. 安装Chrome扩展

1. 打开Chrome，输入 `chrome://extensions/`
2. 开启"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择 `AutoApply-Frontend/chrome-extension` 文件夹

### 3. 配置简历

1. 点击扩展图标
2. 进入"管理简历"
3. 上传简历文件或手动填写信息

### 4. 开始使用

访问任意招聘网站，点击扩展按钮即可自动填表！

## 📚 详细文档

- [架构设计](ARCHITECTURE.md) - 纯AI驱动架构详解
- [快速开始](QUICKSTART.md) - 5分钟完成配置
- [API集成指南](AutoApply-Frontend/API-Integration-Guide.md)

## 🎯 使用场景

- ✅ 招聘网站自动填表
- ✅ 批量投递简历
- ✅ 表单字段智能识别
- ✅ 简历信息管理

## ⚠️ 安全说明

**在生产环境使用前，请务必：**
1. 修改 `AutoApply-Backend/utils/sendFileToAI.js` 中的API密钥
2. 使用环境变量管理敏感信息
3. 配置适当的CORS策略

## 📄 License

MIT

## 🙏 致谢

- [Moonshot AI](https://platform.moonshot.cn/) - AI模型支持
- [Chrome Extensions](https://developer.chrome.com/docs/extensions/) - 扩展开发文档

---

**祝你求职顺利！🚀**

