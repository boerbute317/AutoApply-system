# 📡 简历解析 API 集成指南

## ✅ 已完成的集成

### 1. 新增文件
- ✅ `chrome-extension/utils/resume-api.js` - Axios API 工具类
- ✅ `test-resume-api.html` - 独立测试页面

### 2. 修改文件
- ✅ `chrome-extension/options/resume-manager.html` - 引入 Axios 和 API 工具
- ✅ `chrome-extension/options/resume-manager.js` - 集成 AI 解析功能

---

## 🚀 快速开始

### 步骤 1：启动后端服务

确保您的后端服务已启动在 `http://localhost:3003`

```bash
# 如果有后端项目，启动命令类似：
cd backend
npm start
# 或
python app.py
```

### 步骤 2：测试 API 连接

#### 方式 1：使用独立测试页面（推荐）

1. 在浏览器中打开 `test-resume-api.html`
2. 检查页面顶部状态指示器：
   - ✅ 绿色圆点 = 连接正常
   - ❌ 红色圆点 = 连接失败
3. 上传简历文件测试

#### 方式 2：使用 Chrome 扩展

1. 打开 Chrome 扩展管理页面 (`chrome://extensions/`)
2. 重新加载 AutoApply AI 扩展
3. 点击扩展图标 → "管理简历"
4. 在 "文件导入" 标签页上传简历

---

## 📋 API 接口说明

### 接口地址
```
POST http://localhost:3003/parse-resume
```

### 请求格式

**Content-Type:** `multipart/form-data`

**参数：**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| resume | File | ✅ | 简历文件 (PDF/Word) |
| fields | String | ✅ | JSON 格式的字段配置 |

**fields 参数示例：**

```json
{
  "name": "",
  "age": "",
  "school": "",
  "phoneNum": "",
  "gender": "",
  "email": "",
  "education": "",
  "major": "",
  "degree": "",
  "workExperience": "",
  "skills": ""
}
```

### 响应格式

**成功响应 (200 OK)：**

```json
{
  "name": "陈非彤",
  "age": "",
  "school": "暨南大学",
  "phoneNum": "13316834180",
  "gender": "男",
  "email": "example@example.com",
  "education": "本科",
  "major": "计算机科学",
  "degree": "学士",
  "workExperience": "3年前端开发经验",
  "skills": "React, Vue.js, JavaScript"
}
```

**错误响应：**

```json
{
  "error": "错误信息",
  "message": "详细描述"
}
```

---

## 🔧 功能特性

### 1. 智能降级机制

系统会自动检测后端服务状态：

- ✅ **后端可用** → 使用 AI 解析（更准确）
- ⚠️ **后端不可用** → 降级到本地解析（基础提取）

```javascript
// 自动检测代码示例
const resumeAPI = new ResumeAPI();
const isConnected = await resumeAPI.testConnection();

if (isConnected) {
    // 使用 AI 解析
    const result = await resumeAPI.parseResume(file);
} else {
    // 降级到本地解析
    const result = localParser.parse(file);
}
```

### 2. 完善的错误处理

系统会自动处理各种错误情况：

| 错误类型 | HTTP 状态码 | 处理方式 |
|---------|-----------|---------|
| 文件格式不支持 | 400 | 提示用户上传 PDF/Word |
| 文件过大 | 413 | 提示文件大小限制 10MB |
| 服务器错误 | 500 | 显示错误信息，降级处理 |
| 网络超时 | - | 60秒超时，自动降级 |
| 服务不可用 | 503 | 提示稍后重试 |

### 3. 批量解析支持

```javascript
const resumeAPI = new ResumeAPI();
const files = [file1, file2, file3];
const results = await resumeAPI.parseMultipleResumes(files);

// 结果示例
[
  { success: true, fileName: 'resume1.pdf', data: {...} },
  { success: false, fileName: 'resume2.pdf', error: '...' },
  { success: true, fileName: 'resume3.docx', data: {...} }
]
```

### 4. 实时进度显示

系统会显示上传和解析进度：

- 📤 上传进度条
- ⏳ 解析状态提示
- ✅ 成功/失败通知

---

## 🎯 使用示例

### 示例 1：基本使用

```javascript
// 创建 API 实例
const resumeAPI = new ResumeAPI();

// 解析简历
const file = document.getElementById('fileInput').files[0];
const result = await resumeAPI.parseResume(file);

console.log('解析结果:', result);
// {
//   personalInfo: { fullName: '...', email: '...', ... },
//   education: { school: '...', major: '...', ... },
//   ...
// }
```

### 示例 2：自定义字段

```javascript
const result = await resumeAPI.parseResume(file, {
    name: "",
    age: "",
    school: "",
    phoneNum: "",
    gender: "",
    email: "",
    customField: "" // 自定义字段
});
```

### 示例 3：错误处理

```javascript
try {
    const result = await resumeAPI.parseResume(file);
    console.log('成功:', result);
} catch (error) {
    if (error.message.includes('网络连接失败')) {
        // 处理网络错误
        console.log('请检查后端服务');
    } else if (error.message.includes('文件格式')) {
        // 处理文件格式错误
        console.log('请上传 PDF 或 Word 文档');
    } else {
        // 其他错误
        console.log('解析失败:', error.message);
    }
}
```

---

## 🧪 测试清单

### 1. 连接测试

- [ ] 打开 `test-resume-api.html`
- [ ] 检查顶部状态指示器是否为绿色
- [ ] 查看控制台是否有连接成功日志

### 2. 功能测试

- [ ] 上传 PDF 简历文件
- [ ] 上传 Word 简历文件
- [ ] 检查是否自动填充表单
- [ ] 验证提取的数据是否准确

### 3. 异常测试

- [ ] 关闭后端服务，测试降级机制
- [ ] 上传不支持的文件格式
- [ ] 上传超大文件（>10MB）
- [ ] 测试网络超时情况

---

## 🐛 故障排查

### 问题 1：连接失败

**现象：** 状态指示器显示红色，提示"后端服务连接失败"

**解决方案：**
1. 检查后端服务是否启动
   ```bash
   curl http://localhost:3003/health
   ```
2. 检查端口是否正确（默认 3003）
3. 检查防火墙设置
4. 查看控制台错误信息

### 问题 2：CORS 错误

**现象：** 控制台显示跨域错误

**解决方案：**

后端需要添加 CORS 头：

```javascript
// Express 示例
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});
```

### 问题 3：文件解析失败

**现象：** 上传成功但解析结果为空

**解决方案：**
1. 检查简历文件格式是否正确
2. 查看后端日志
3. 使用测试页面查看详细错误信息
4. 检查 fields 参数格式

### 问题 4：Axios 未定义

**现象：** 控制台报错 "axios is not defined"

**解决方案：**
1. 确认 `resume-manager.html` 中已引入 Axios CDN
2. 检查网络连接，确保 CDN 可访问
3. 可以下载 Axios 到本地使用

---

## 📊 数据流程图

```
用户上传文件
    ↓
检测后端连接
    ↓
    ├─→ 连接成功 → 使用 Axios 发送请求 → AI 解析 → 返回结果
    │                                          ↓
    └─→ 连接失败 → 降级到本地解析 ────────────→ 基础提取 → 返回结果
                                               ↓
                                          转换为统一格式
                                               ↓
                                          自动填充表单
                                               ↓
                                          保存到 Storage
```

---

## 📝 代码文件说明

### resume-api.js

**位置：** `chrome-extension/utils/resume-api.js`

**核心类：** `ResumeAPI`

**主要方法：**

| 方法 | 说明 |
|------|------|
| `parseResume(file, fields)` | 解析单个简历文件 |
| `parseMultipleResumes(files)` | 批量解析多个文件 |
| `testConnection()` | 测试后端连接状态 |
| `validateFile(file)` | 验证文件格式和大小 |
| `transformResponse(data)` | 转换响应数据格式 |
| `handleError(error)` | 统一错误处理 |

### 集成位置

**文件：** `chrome-extension/options/resume-manager.js`

**函数：** `processFiles(files)`

**集成代码行：** 109-193

---

## 🎓 最佳实践

### 1. 错误处理

始终使用 try-catch 包裹 API 调用：

```javascript
try {
    const result = await resumeAPI.parseResume(file);
    // 处理成功
} catch (error) {
    // 处理错误
    console.error('解析失败:', error);
    showErrorMessage(error.message);
}
```

### 2. 超时设置

根据文件大小调整超时时间：

```javascript
const config = {
    timeout: 60000 // 60秒
};
```

### 3. 进度反馈

提供清晰的进度反馈：

```javascript
onUploadProgress: (progressEvent) => {
    const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
    updateProgressBar(percent);
}
```

### 4. 日志记录

记录关键操作：

```javascript
console.log('📤 开始上传文件:', file.name);
console.log('✅ 解析成功，耗时:', duration);
console.log('❌ 解析失败:', error);
```

---

## 📞 支持

如有问题，请：

1. 查看控制台错误日志
2. 检查网络请求（Network 标签）
3. 使用测试页面进行调试
4. 查看本文档的故障排查部分

---

## 🎉 完成！

您现在已经成功集成了简历解析 API！

**测试步骤：**

1. ✅ 启动后端服务
2. ✅ 打开 `test-resume-api.html` 测试
3. ✅ 在 Chrome 扩展中上传简历
4. ✅ 验证数据是否正确提取

祝使用愉快！🚀

