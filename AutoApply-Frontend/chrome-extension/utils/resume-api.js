/**
 * 简历解析 API 工具
 * 使用原生 Fetch API 与后端接口通信
 */

class ResumeAPI {
    constructor() {
        this.apiUrl = 'http://localhost:3003/parse-resume';
        this.timeout = 60000; // 60秒超时
    }
    
    /**
     * 解析简历文件
     * @param {File} resumeFile - 简历文件对象
     * @param {Object} fields - 需要提取的字段
     * @returns {Promise<Object>} 解析结果
     */
    async parseResume(resumeFile, fields = {}) {
        try {
            console.log('📤 开始上传简历文件:', resumeFile.name);
            console.log('📊 文件信息:', {
                name: resumeFile.name,
                size: (resumeFile.size / 1024).toFixed(2) + ' KB',
                type: resumeFile.type
            });
            
            // 验证文件
            this.validateFile(resumeFile);
            
            // 创建 FormData
            const formData = new FormData();
            formData.append('resume', resumeFile);
            
            // 添加字段配置
            const fieldsData = {
                name: fields.name || "",
                age: fields.age || "",
                school: fields.school || "",
                phoneNum: fields.phoneNum || "",
                gender: fields.gender || "",
                email: fields.email || "",
                birthday: fields.birthday || "",           // 🎯 添加生日字段
                nationality: fields.nationality || "",      // 🎯 添加国籍字段
                address: fields.address || "",              // 🎯 添加地址字段
                education: fields.education || "",
                major: fields.major || "",
                degree: fields.degree || "",
                workExperience: fields.workExperience || "",
                skills: fields.skills || ""
            };
            formData.append('fields', JSON.stringify(fieldsData));
            
            // 发送请求
            console.log('🚀 正在调用解析接口...');
            const startTime = Date.now();
            
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            
            const duration = ((Date.now() - startTime) / 1000).toFixed(2);
            console.log(`✅ 解析成功！耗时: ${duration}秒`);
            console.log('📦 返回数据:', data);
            
            // 转换为统一格式
            return this.transformResponse(data);
            
        } catch (error) {
            console.error('❌ 简历解析失败:', error);
            this.handleError(error);
            throw error;
        }
    }
    
    /**
     * 🆕 增强AI填写：综合分析简历原文+手动数据
     * @param {File} resumeFile - 简历文件对象
     * @param {Array} formFields - 页面表单字段列表
     * @param {Object} manualData - 用户手动填写的数据
     * @returns {Promise<Object>} AI填写的字段数据
     */
    async fillFormWithEnhancedAI(resumeFile, formFields, manualData) {
        try {
            console.log('🤖 [AI增强填写] 开始处理...');
            console.log('📄 简历文件:', resumeFile.name);
            console.log('📋 表单字段数量:', formFields.length);
            console.log('📝 手动数据:', manualData);
            
            // 验证文件
            this.validateFile(resumeFile);
            
            // 创建 FormData
            const formData = new FormData();
            formData.append('resume', resumeFile);
            
            // 将表单字段转换为AI可理解的格式
            const fieldsForAI = {};
            formFields.forEach(field => {
                fieldsForAI[field.fieldName] = '';
                
                // 如果是选择类字段，附加选项信息
                if (field.options && field.options.length > 0) {
                    fieldsForAI[`${field.fieldName}_options`] = field.options.join(', ');
                }
            });
            
            formData.append('formFields', JSON.stringify(formFields));
            formData.append('fields', JSON.stringify(fieldsForAI));
            formData.append('manualData', JSON.stringify(manualData)); // 🆕 添加手动数据
            
            // 调用增强的API端点
            console.log('🚀 正在调用AI增强填写接口...');
            const startTime = Date.now();
            
            const response = await fetch('http://localhost:3003/fill-form-with-ai', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const responseData = await response.json();
            
            const duration = ((Date.now() - startTime) / 1000).toFixed(2);
            console.log(`✅ AI增强分析完成！耗时: ${duration}秒`);
            
            // 解析AI返回的JSON
            let filledData = {};
            if (typeof responseData === 'string') {
                // 如果返回的是字符串，尝试提取JSON
                const jsonMatch = responseData.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    filledData = JSON.parse(jsonMatch[0]);
                } else {
                    filledData = JSON.parse(responseData);
                }
            } else {
                filledData = responseData;
            }
            
            console.log('📦 AI返回的填写数据:', filledData);
            return filledData;
            
        } catch (error) {
            console.error('❌ AI增强填写失败:', error);
            
            // 降级方案：使用传统解析
            console.log('⚠️ 尝试使用传统解析作为降级方案...');
            try {
                const traditionalResult = await this.parseResume(resumeFile);
                
                // 将传统结果映射到表单字段
                const mappedData = this.mapTraditionalResultToFormFields(
                    traditionalResult,
                    formFields
                );
                
                return mappedData;
            } catch (fallbackError) {
                console.error('❌ 降级方案也失败了:', fallbackError);
                throw new Error('AI填写失败，且降级方案也失败: ' + error.message);
            }
        }
    }

    /**
     * 🆕 纯AI驱动架构：发送完整页面快照给AI，让AI全权决策
     * @param {File} resumeFile - 简历文件对象
     * @param {Object} pageSnapshot - 完整的页面快照（原始数据，未经任何处理）
     * @returns {Promise<Object>} AI的决策结果（包含填充指令）
     */
    async parseResumeWithFullPageSnapshot(resumeFile, pageSnapshot) {
        try {
            console.log('🤖 [纯AI驱动] 开始...');
            console.log('📄 简历文件:', resumeFile.name);
            console.log('📸 页面快照:');
            console.log('   - URL:', pageSnapshot.url);
            console.log('   - 标题:', pageSnapshot.title);
            console.log('   - 表单元素数量:', pageSnapshot.formElements.length);
            console.log('   - 页面文本长度:', pageSnapshot.pageText.length);
            console.log('   - HTML结构数量:', pageSnapshot.htmlStructure.length);
            
            // 验证文件
            this.validateFile(resumeFile);
            
            // 创建 FormData
            const formData = new FormData();
            formData.append('resume', resumeFile);
            
            // 🎯 关键：发送完整的页面快照（原模原样）
            formData.append('pageSnapshot', JSON.stringify(pageSnapshot));
            formData.append('mode', 'pure-ai-driven'); // 标记为纯AI驱动模式
            
            console.log('📤 正在发送完整页面信息给AI...');
            console.log('   📦 数据包大小:', JSON.stringify(pageSnapshot).length, '字符');
            
            // 调用纯AI驱动API
            const startTime = Date.now();
            
            const response = await fetch('http://localhost:3003/ai-decide-and-fill', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const responseData = await response.json();
            
            const duration = ((Date.now() - startTime) / 1000).toFixed(2);
            console.log(`✅ AI决策完成！耗时: ${duration}秒`);
            console.log('📦 AI返回:', responseData);
            
            // 解析AI返回的结果
            let result = {};
            if (typeof responseData === 'string') {
                const jsonMatch = responseData.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    result = JSON.parse(jsonMatch[0]);
                } else {
                    result = JSON.parse(responseData);
                }
            } else {
                result = responseData;
            }
            
            // 验证AI返回的指令
            if (!result.fillInstructions || !Array.isArray(result.fillInstructions)) {
                console.warn('⚠️ AI未返回fillInstructions，创建空数组');
                result.fillInstructions = [];
            }
            
            console.log(`✅ AI决策了 ${result.fillInstructions.length} 条填充指令`);
            
            return result;
            
        } catch (error) {
            console.error('❌ 纯AI驱动失败:', error);
            console.log('⚠️ 降级到传统解析...');
            
            // 降级方案
            try {
                const traditionalResult = await this.parseResume(resumeFile);
                // 转换为指令格式
                return this.convertToInstructions(traditionalResult, pageSnapshot);
            } catch (fallbackError) {
                console.error('❌ 降级方案也失败:', fallbackError);
                throw new Error('纯AI驱动失败: ' + error.message);
            }
        }
    }
    
    /**
     * 将传统解析结果转换为填充指令格式（降级方案）
     */
    convertToInstructions(traditionalResult, pageSnapshot) {
        console.log('🔄 转换传统结果为填充指令...');
        
        const instructions = [];
        const personalInfo = traditionalResult.personalInfo || {};
        const education = traditionalResult.education || {};
        
        // 简单的关键词匹配，生成填充指令
        pageSnapshot.formElements.forEach(element => {
            if (element.type === 'submit' || element.type === 'button' || element.type === 'hidden') {
                return;
            }
            
            const labelText = element.associatedLabels.map(l => l.text).join(' ').toLowerCase();
            const selector = element.id || element.name;
            
            if (!selector) return;
            
            // 匹配规则
            if (labelText.includes('name') || labelText.includes('姓名')) {
                instructions.push({
                    selector: selector,
                    action: 'fill',
                    value: personalInfo.fullName || '',
                    reason: '匹配到姓名字段'
                });
            } else if (labelText.includes('email') || labelText.includes('邮箱')) {
                instructions.push({
                    selector: selector,
                    action: 'fill',
                    value: personalInfo.email || '',
                    reason: '匹配到邮箱字段'
                });
            } else if (labelText.includes('phone') || labelText.includes('电话')) {
                instructions.push({
                    selector: selector,
                    action: 'fill',
                    value: personalInfo.phone || '',
                    reason: '匹配到电话字段'
                });
            } else if (labelText.includes('birthday') || labelText.includes('birth') || labelText.includes('生日')) {
                instructions.push({
                    selector: selector,
                    action: 'fill',
                    value: personalInfo.birthday || '',
                    reason: '匹配到生日字段'
                });
            }
        });
        
        return {
            ...traditionalResult,
            fillInstructions: instructions
        };
    }
    
    /**
     * 将传统解析结果转换为字段映射格式
     */
    convertToFieldMappings(traditionalResult, pageFields) {
        console.log('🔄 转换传统结果为字段映射...');
        
        const fieldMappings = {};
        const personalInfo = traditionalResult.personalInfo || {};
        const education = traditionalResult.education || {};
        
        pageFields.forEach(field => {
            const fieldId = field.id || field.name;
            const label = (field.label || '').toLowerCase();
            
            // 简单的关键词匹配
            if (label.includes('name') || label.includes('姓名')) {
                fieldMappings[fieldId] = personalInfo.fullName || '';
            } else if (label.includes('email') || label.includes('邮箱')) {
                fieldMappings[fieldId] = personalInfo.email || '';
            } else if (label.includes('phone') || label.includes('电话')) {
                fieldMappings[fieldId] = personalInfo.phone || '';
            } else if (label.includes('birthday') || label.includes('birth') || label.includes('生日')) {
                fieldMappings[fieldId] = personalInfo.birthday || '';
            } else if (label.includes('gender') || label.includes('性别')) {
                fieldMappings[fieldId] = personalInfo.gender || '';
            } else if (label.includes('school') || label.includes('学校')) {
                fieldMappings[fieldId] = education.school || '';
            } else if (label.includes('major') || label.includes('专业')) {
                fieldMappings[fieldId] = education.major || '';
            } else {
                fieldMappings[fieldId] = '';
            }
        });
        
        return {
            ...traditionalResult,
            fieldMappings: fieldMappings
        };
    }

    /**
     * 智能填写表单（新增）
     * @param {File} resumeFile - 简历文件对象
     * @param {Array} formFields - 页面表单字段列表
     * @returns {Promise<Object>} AI填写的字段数据
     */
    async parseResumeForForm(resumeFile, formFields) {
        try {
            console.log('🤖 [AI智能填写] 开始处理...');
            console.log('📄 简历文件:', resumeFile.name);
            console.log('📋 表单字段数量:', formFields.length);
            
            // 验证文件
            this.validateFile(resumeFile);
            
            // 创建 FormData
            const formData = new FormData();
            formData.append('resume', resumeFile);
            
            // 将表单字段转换为AI可理解的格式
            const fieldsForAI = {};
            formFields.forEach(field => {
                fieldsForAI[field.fieldName] = '';
                
                // 如果是选择类字段，附加选项信息
                if (field.options && field.options.length > 0) {
                    fieldsForAI[`${field.fieldName}_options`] = field.options.join(', ');
                }
            });
            
            formData.append('formFields', JSON.stringify(formFields));
            formData.append('fields', JSON.stringify(fieldsForAI));
            
            // 调用新的API端点
            console.log('🚀 正在调用AI智能填写接口...');
            const startTime = Date.now();
            
            const response = await fetch('http://localhost:3003/fill-form-with-ai', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const responseData = await response.json();
            
            const duration = ((Date.now() - startTime) / 1000).toFixed(2);
            console.log(`✅ AI分析完成！耗时: ${duration}秒`);
            
            // 解析AI返回的JSON
            let filledData = {};
            if (typeof responseData === 'string') {
                // 如果返回的是字符串，尝试提取JSON
                const jsonMatch = responseData.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    filledData = JSON.parse(jsonMatch[0]);
                } else {
                    filledData = JSON.parse(responseData);
                }
            } else {
                filledData = responseData;
            }
            
            console.log('📦 AI返回的填写数据:', filledData);
            return filledData;
            
        } catch (error) {
            console.error('❌ AI智能填写失败:', error);
            
            // 降级方案：使用传统解析
            console.log('⚠️ 尝试使用传统解析作为降级方案...');
            try {
                const traditionalResult = await this.parseResume(resumeFile);
                
                // 将传统结果映射到表单字段
                const mappedData = this.mapTraditionalResultToFormFields(
                    traditionalResult,
                    formFields
                );
                
                return mappedData;
            } catch (fallbackError) {
                console.error('❌ 降级方案也失败了:', fallbackError);
                throw new Error('AI填写失败，且降级方案也失败: ' + error.message);
            }
        }
    }

    /**
     * 将传统解析结果映射到表单字段
     */
    mapTraditionalResultToFormFields(traditionalResult, formFields) {
        console.log('🔄 将传统解析结果映射到表单字段...');
        
        const mappedData = {};
        const personalInfo = traditionalResult.personalInfo || {};
        const education = traditionalResult.education || {};
        
        // 字段映射规则
        const fieldMapping = {
            '姓名': personalInfo.fullName,
            'Name': personalInfo.fullName,
            '性别': personalInfo.gender,
            'Gender': personalInfo.gender,
            '年龄': personalInfo.age,
            'Age': personalInfo.age,
            '电话': personalInfo.phone,
            '手机': personalInfo.phone,
            'Phone': personalInfo.phone,
            '邮箱': personalInfo.email,
            'Email': personalInfo.email,
            '学校': education.school,
            'School': education.school,
            '专业': education.major,
            'Major': education.major,
            '学历': education.degree,
            'Degree': education.degree,
            '毕业时间': education.graduationYear,
            'Graduation': education.graduationYear
        };
        
        formFields.forEach(field => {
            const fieldName = field.fieldName;
            
            // 精确匹配
            if (fieldMapping[fieldName]) {
                mappedData[fieldName] = fieldMapping[fieldName];
                return;
            }
            
            // 模糊匹配
            for (const [key, value] of Object.entries(fieldMapping)) {
                if (fieldName.includes(key) || key.includes(fieldName)) {
                    mappedData[fieldName] = value;
                    return;
                }
            }
            
            // 未匹配到则置空
            mappedData[fieldName] = '';
        });
        
        console.log('✅ 映射完成:', mappedData);
        return mappedData;
    }

    /**
     * 验证文件
     */
    validateFile(file) {
        // 验证文件是否存在
        if (!file) {
            throw new Error('未选择文件');
        }
        
        // 验证文件类型
        const allowedTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain'
        ];
        
        if (!allowedTypes.includes(file.type)) {
            throw new Error('不支持的文件格式，请上传 PDF 或 Word 文档');
        }
        
        // 验证文件大小（限制10MB）
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            throw new Error('文件过大，请上传小于 10MB 的文件');
        }
        
        console.log('✅ 文件验证通过');
    }
    
    /**
     * 转换响应数据为统一格式
     */
    transformResponse(data) {
        return {
            // 个人信息
            personalInfo: {
                fullName: data.name || '',
                age: data.age || '',
                gender: data.gender || '',
                phone: data.phoneNum || '',
                email: data.email || '',
                nationality: data.nationality || '',
                birthday: data.birthday || ''
            },
            
            // 教育背景
            education: {
                school: data.school || '',
                major: data.major || '',
                degree: data.degree || '',
                graduationYear: data.graduationYear || ''
            },
            
            // 工作经验
            workExperience: data.workExperience || '',
            
            // 技能
            skills: data.skills || '',
            
            // 原始数据
            rawData: data,
            
            // 解析时间
            parsedAt: new Date().toISOString()
        };
    }
    
    /**
     * 错误处理
     */
    handleError(error) {
        if (error.message && error.message.startsWith('HTTP')) {
            // HTTP 错误
            const statusMatch = error.message.match(/HTTP (\d+)/);
            if (statusMatch) {
                const status = parseInt(statusMatch[1]);
                console.error('🔴 服务器错误:', { status, message: error.message });
                
                switch (status) {
                    case 400:
                        throw new Error('请求参数错误，请检查文件格式');
                    case 413:
                        throw new Error('文件太大，请上传小于 10MB 的文件');
                    case 500:
                        throw new Error('服务器内部错误，请稍后重试');
                    case 503:
                        throw new Error('服务暂时不可用，请稍后重试');
                    default:
                        throw new Error(`请求失败: ${status}`);
                }
            }
        } else if (error.name === 'TypeError' && error.message.includes('fetch')) {
            // 网络错误
            console.error('🔴 网络错误: 未收到服务器响应');
            throw new Error('网络连接失败，请检查：\n1. 后端服务是否启动\n2. 接口地址是否正确\n3. 网络连接是否正常');
        } else {
            // 其他错误
            console.error('🔴 请求错误:', error.message);
            throw error;
        }
    }
    
    /**
     * 批量解析简历
     * @param {Array<File>} files - 文件数组
     * @returns {Promise<Array>} 解析结果数组
     */
    async parseMultipleResumes(files) {
        console.log(`📚 开始批量解析 ${files.length} 个文件...`);
        
        const results = [];
        for (let i = 0; i < files.length; i++) {
            try {
                console.log(`\n📄 [${i + 1}/${files.length}] 解析: ${files[i].name}`);
                const result = await this.parseResume(files[i]);
                results.push({
                    success: true,
                    fileName: files[i].name,
                    data: result
                });
            } catch (error) {
                console.error(`❌ [${i + 1}/${files.length}] 解析失败:`, error.message);
                results.push({
                    success: false,
                    fileName: files[i].name,
                    error: error.message
                });
            }
            
            // 添加延迟，避免请求过快
            if (i < files.length - 1) {
                await this.sleep(1000);
            }
        }
        
        console.log('\n✅ 批量解析完成！');
        console.log(`   成功: ${results.filter(r => r.success).length}`);
        console.log(`   失败: ${results.filter(r => !r.success).length}`);
        
        return results;
    }
    
    /**
     * 延迟函数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * 测试接口连通性
     */
    async testConnection() {
        try {
            console.log('🔍 测试接口连通性...');
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            const response = await fetch('http://localhost:3003/health', {
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (response.ok) {
                const data = await response.json();
                console.log('✅ 接口连接正常:', data);
                return true;
            } else {
                console.error('❌ 接口返回错误:', response.status);
                return false;
            }
        } catch (error) {
            console.error('❌ 接口连接失败:', error.message);
            return false;
        }
    }
}

// 创建全局实例
window.ResumeAPI = ResumeAPI;

// 导出（如果使用模块系统）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ResumeAPI;
}

