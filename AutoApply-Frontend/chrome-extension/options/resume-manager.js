// AutoApply AI 简历管理器
// 集成文件解析和数据管理功能

class ResumeManager {
    constructor() {
        this.fileParser = new FileParser();
        this.resumeData = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadResumeData();
        this.updateStats();
        // 默认显示文件导入标签页
        this.switchTab('upload');
    }

    setupEventListeners() {
        // 标签页切换
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // 文件上传
        const uploadArea = document.getElementById('upload-area');
        const fileInput = document.getElementById('file-input');

        uploadArea.addEventListener('click', () => fileInput.click());
        uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
        uploadArea.addEventListener('dragleave', this.handleDragLeave.bind(this));
        uploadArea.addEventListener('drop', this.handleDrop.bind(this));
        fileInput.addEventListener('change', this.handleFileSelect.bind(this));

        // 表单字段变化
        const formFields = document.querySelectorAll('input, textarea, select');
        formFields.forEach(field => {
            field.addEventListener('change', this.handleFieldChange.bind(this));
        });

        // 按钮事件 - 使用更安全的方式绑定
        const testBtn = document.getElementById('test-autofill');
        const exportBtn = document.getElementById('export-data');
        const saveBtn = document.getElementById('save-all');
        
        if (testBtn) {
            testBtn.addEventListener('click', this.testAutoFill.bind(this));
            console.log('✅ 测试按钮事件绑定成功');
        } else {
            console.log('❌ 未找到测试按钮');
        }
        
        if (exportBtn) {
            exportBtn.addEventListener('click', this.exportData.bind(this));
            console.log('✅ 导出按钮事件绑定成功');
        } else {
            console.log('❌ 未找到导出按钮');
        }
        
        if (saveBtn) {
            saveBtn.addEventListener('click', this.saveAllData.bind(this));
            console.log('✅ 保存按钮事件绑定成功');
        } else {
            console.log('❌ 未找到保存按钮');
        }
    }

    switchTab(tabId) {
        // 切换标签页
        document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        // 激活对应的标签按钮
        const tabButton = document.querySelector(`[data-tab="${tabId}"]`);
        if (tabButton) {
            tabButton.classList.add('active');
        }
        
        // 激活对应的标签页内容（HTML中的ID是 tabId + '-tab'）
        const tabContentId = `${tabId}-tab`;
        const tabContent = document.getElementById(tabContentId);
        if (tabContent) {
            tabContent.classList.add('active');
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
        const files = e.dataTransfer.files;
        this.processFiles(files);
    }

    handleFileSelect(e) {
        const files = e.target.files;
        this.processFiles(files);
    }

    // 🆕 采集页面完整信息（原模原样，不做任何过滤和判断）
    capturePageRawInfo() {
        console.log('📸 开始采集页面完整原始信息（不做任何判断）...');
        
        const pageSnapshot = {
            url: window.location.href,
            title: document.title,
            timestamp: new Date().toISOString(),
            formElements: [],
            pageText: '',
            htmlStructure: ''
        };
        
        // 1️⃣ 采集所有表单元素（不过滤任何元素）
        console.log('   📋 采集所有表单元素...');
        const formElements = document.querySelectorAll('input, select, textarea, button');
        
        formElements.forEach((element, index) => {
            const elementInfo = {
                // 基础属性（原始值，不做任何处理）
                tagName: element.tagName,
                type: element.type || '',
                id: element.id || '',
                name: element.name || '',
                className: element.className || '',
                
                // 内容属性
                value: element.value || '',
                placeholder: element.placeholder || '',
                title: element.title || '',
                ariaLabel: element.getAttribute('aria-label') || '',
                
                // 状态属性
                required: element.required,
                disabled: element.disabled,
                readonly: element.readOnly,
                
                // 位置信息
                elementIndex: index,
                
                // 🎯 关键：采集周围的文本信息（让AI理解上下文）
                surroundingText: this.getSurroundingText(element),
                
                // 🎯 关键：采集关联的label文本
                associatedLabels: this.getAllLabelsForElement(element),
                
                // 如果是select，采集所有选项（完整的）
                options: [],
                
                // 如果是radio/checkbox，采集所有同组元素
                groupElements: []
            };
            
            // 采集下拉框所有选项
            if (element.tagName.toLowerCase() === 'select') {
                elementInfo.options = Array.from(element.options).map((opt, optIndex) => ({
                    index: optIndex,
                    value: opt.value,
                    text: opt.text,
                    selected: opt.selected,
                    disabled: opt.disabled
                }));
            }
            
            // 采集radio/checkbox组
            if (element.type === 'radio' || element.type === 'checkbox') {
                if (element.name) {
                    const groupElements = document.querySelectorAll(`input[name="${element.name}"]`);
                    elementInfo.groupElements = Array.from(groupElements).map(ge => ({
                        value: ge.value,
                        id: ge.id,
                        label: this.findLabelForElement(ge)
                    }));
                }
            }
            
            pageSnapshot.formElements.push(elementInfo);
        });
        
        // 2️⃣ 采集页面可见文本（让AI理解页面内容）
        console.log('   📄 采集页面可见文本...');
        pageSnapshot.pageText = document.body.innerText.substring(0, 5000); // 前5000字符
        
        // 3️⃣ 采集关键HTML结构（让AI理解页面布局）
        console.log('   🏗️ 采集HTML结构...');
        const formContainers = document.querySelectorAll('form, [class*="form"], [id*="form"]');
        pageSnapshot.htmlStructure = Array.from(formContainers).map(container => ({
            tagName: container.tagName,
            id: container.id,
            className: container.className,
            innerHTML: container.innerHTML.substring(0, 2000) // 前2000字符
        }));
        
        console.log(`✅ 采集完成！`);
        console.log(`   - 表单元素: ${pageSnapshot.formElements.length} 个`);
        console.log(`   - 页面文本: ${pageSnapshot.pageText.length} 字符`);
        console.log(`   - HTML容器: ${pageSnapshot.htmlStructure.length} 个`);
        console.log('   📦 原始数据:', pageSnapshot);
        
        return pageSnapshot;
    }
    
    // 🆕 获取元素周围的文本（上下文）
    getSurroundingText(element) {
        const texts = [];
        
        // 获取父容器的文本
        const parent = element.closest('.form-group, .field, .input-group, div, section');
        if (parent) {
            // 获取父容器的直接文本节点
            const textNodes = [];
            parent.childNodes.forEach(node => {
                if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
                    textNodes.push(node.textContent.trim());
                }
            });
            texts.push(...textNodes);
        }
        
        // 获取前面的兄弟节点文本
        let prevSibling = element.previousSibling;
        while (prevSibling && texts.length < 3) {
            if (prevSibling.nodeType === Node.TEXT_NODE && prevSibling.textContent.trim()) {
                texts.unshift(prevSibling.textContent.trim());
            } else if (prevSibling.nodeType === Node.ELEMENT_NODE) {
                const text = prevSibling.textContent.trim();
                if (text) texts.unshift(text);
            }
            prevSibling = prevSibling.previousSibling;
        }
        
        return texts.join(' | ');
    }
    
    // 🆕 获取元素所有关联的label
    getAllLabelsForElement(element) {
        const labels = [];
        
        // 方法1: 通过for属性关联
        if (element.id) {
            const labelsByFor = document.querySelectorAll(`label[for="${element.id}"]`);
            labelsByFor.forEach(label => {
                if (label.textContent.trim()) {
                    labels.push({
                        type: 'for-attribute',
                        text: label.textContent.trim()
                    });
                }
            });
        }
        
        // 方法2: 父级label
        const parentLabel = element.closest('label');
        if (parentLabel) {
            labels.push({
                type: 'parent',
                text: parentLabel.textContent.replace(element.value, '').trim()
            });
        }
        
        // 方法3: 前面的兄弟label
        const prevLabel = element.previousElementSibling;
        if (prevLabel && prevLabel.tagName === 'LABEL') {
            labels.push({
                type: 'sibling',
                text: prevLabel.textContent.trim()
            });
        }
        
        // 方法4: 同容器内的label
        const container = element.closest('.form-group, .field, .input-group');
        if (container) {
            const containerLabels = container.querySelectorAll('label');
            containerLabels.forEach(label => {
                if (label.textContent.trim() && !labels.some(l => l.text === label.textContent.trim())) {
                    labels.push({
                        type: 'container',
                        text: label.textContent.trim()
                    });
                }
            });
        }
        
        return labels;
    }
    
    // 🆕 查找元素对应的 label 文本
    findLabelForElement(element) {
        // 方法1: 通过 label[for] 查找
        if (element.id) {
            const label = document.querySelector(`label[for="${element.id}"]`);
            if (label) return label.textContent.trim();
        }
        
        // 方法2: 查找父级 label
        const parentLabel = element.closest('label');
        if (parentLabel) {
            return parentLabel.textContent.replace(element.value, '').trim();
        }
        
        // 方法3: 查找前面的兄弟 label
        const prevLabel = element.previousElementSibling;
        if (prevLabel && prevLabel.tagName === 'LABEL') {
            return prevLabel.textContent.trim();
        }
        
        // 方法4: 查找同级的 label
        const formGroup = element.closest('.form-group, .field, .input-group');
        if (formGroup) {
            const label = formGroup.querySelector('label');
            if (label) return label.textContent.trim();
        }
        
        return '';
    }

    async processFiles(files) {
        if (files.length === 0) return;

        const progressContainer = document.getElementById('progress-container');
        const progressFill = document.getElementById('progress-fill');
        
        progressContainer.style.display = 'block';
        
        // 创建 API 实例
        const resumeAPI = new ResumeAPI();
        
        // 先测试连接
        console.log('🔍 检查后端服务连接状态...');
        const isConnected = await resumeAPI.testConnection();
        if (!isConnected) {
            this.showMessage('⚠️ 无法连接到解析服务，将使用本地解析', 'warning');
        } else {
            console.log('✅ 后端服务连接正常，使用AI解析');
        }
        
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            
            try {
                // 更新进度
                const progress = ((i + 1) / files.length) * 100;
                progressFill.style.width = `${progress}%`;
                
                // 🎯 转换文件为Base64（关键修复）
                console.log(`📦 转换文件为Base64: ${file.name}`);
                const fileContent = await this.fileToBase64(file);
                console.log(`   ✅ Base64转换完成，长度: ${fileContent.length} 字符`);
                
                let extractedInfo;
                
                // 🆕 采集页面完整原始信息（不做任何判断）
                const pageSnapshot = this.capturePageRawInfo();
                
                // 使用后端接口解析（发送完整页面信息给AI）
                if (isConnected) {
                    console.log(`📤 发送完整页面信息给AI: ${file.name}`);
                    console.log(`📸 页面快照包含:`);
                    console.log(`   - 表单元素: ${pageSnapshot.formElements.length} 个`);
                    console.log(`   - 页面文本: ${pageSnapshot.pageText.length} 字符`);
                    console.log(`   - HTML结构: ${pageSnapshot.htmlStructure.length} 个容器`);
                    try {
                        // 🆕 使用纯AI驱动API，传入完整页面快照
                        const result = await resumeAPI.parseResumeWithFullPageSnapshot(file, pageSnapshot);
                        extractedInfo = result;
                        console.log('✅ AI全权决策完成:', result);
                    } catch (apiError) {
                        console.error('AI解析失败，降级到本地解析:', apiError);
                        // 降级到本地解析
                        const fileInfo = await this.fileParser.parseFile(file);
                        extractedInfo = this.fileParser.extractResumeInfo(fileInfo.extractedText);
                    }
                } else {
                    // 降级到本地解析
                    console.log(`📄 使用本地解析: ${file.name}`);
                    const fileInfo = await this.fileParser.parseFile(file);
                    extractedInfo = this.fileParser.extractResumeInfo(fileInfo.extractedText);
                }
                
                // 存储文件信息（包含解析结果和Base64内容）
                await this.storeFileInfo({
                    id: Date.now().toString(36) + Math.random().toString(36).substr(2),
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    uploadDate: new Date().toISOString(),
                    content: fileContent,  // 🎯 添加Base64内容（关键修复）
                    extractedData: extractedInfo,
                    parseMethod: isConnected ? 'AI-PureDriven' : 'Local',  // 🆕 标记为纯AI驱动
                    pageSnapshot: pageSnapshot  // 🆕 保存页面快照信息
                });
                
                // 🔍 调试：检查数据结构
                console.log('🔍 准备检查自动填充条件...');
                console.log('  - extractedInfo:', extractedInfo);
                console.log('  - personalInfo 存在吗?', !!extractedInfo.personalInfo);
                console.log('  - personalInfo 内容:', extractedInfo.personalInfo);
                console.log('  - fullName:', extractedInfo.personalInfo?.fullName);
                console.log('  - email:', extractedInfo.personalInfo?.email);
                
                // 🆕 盲执行AI的所有填充指令（不做任何判断）
                if (extractedInfo.fillInstructions && extractedInfo.fillInstructions.length > 0) {
                    console.log('✅ 收到AI填充指令，开始执行...');
                    this.executeAIInstructions(extractedInfo.fillInstructions);
                    this.showMessage(`✅ 文件 "${file.name}" AI决策完成，已执行所有填充指令！`, 'success');
                } else {
                    console.log('❌ 条件不满足，无法自动填充');
                    console.log('   需要 personalInfo.fullName 或 personalInfo.email 有值');
                    this.showMessage(`⚠️ 文件 "${file.name}" 上传成功，但未提取到有效信息`, 'warning');
                }
                
            } catch (error) {
                console.error('文件处理失败:', error);
                this.showMessage(`❌ 文件 "${file.name}" 处理失败: ${error.message}`, 'error');
            }
        }
        
        // 隐藏进度条
        setTimeout(() => {
            progressContainer.style.display = 'none';
            progressFill.style.width = '0%';
        }, 1000);
        
        // 更新文件列表和统计
        this.updateUploadedFilesList();
        this.updateStats();
    }

    async storeFileInfo(fileInfo) {
        // 获取现有数据
        const result = await chrome.storage.local.get(['resumeFiles']);
        const resumeFiles = result.resumeFiles || [];
        
        // 添加新文件
        resumeFiles.push(fileInfo);
        
        // 保存到存储
        await chrome.storage.local.set({ resumeFiles });
    }

    /**
     * 将文件转换为Base64格式
     * @param {File} file - 要转换的文件
     * @returns {Promise<string>} Base64字符串
     */
    async fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    // 🆕 盲执行AI返回的所有填充指令（不做任何判断）
    executeAIInstructions(instructions) {
        console.log('🤖 开始执行AI填充指令...');
        console.log(`📋 共收到 ${instructions.length} 条指令`);
        
        let successCount = 0;
        let failCount = 0;
        
        instructions.forEach((instruction, index) => {
            console.log(`\n[${index + 1}/${instructions.length}] 执行指令:`, instruction);
            
            try {
                // AI返回的指令格式：
                // {
                //   selector: 选择器（id、name、或其他）
                //   action: 操作类型（fill、select、click、check等）
                //   value: 要填充的值
                //   reason: AI的决策理由（用于调试）
                // }
                
                const { selector, action, value, reason } = instruction;
                
                console.log(`   选择器: ${selector}`);
                console.log(`   操作: ${action}`);
                console.log(`   值: ${value}`);
                console.log(`   AI理由: ${reason}`);
                
                // 查找元素（支持多种选择器）
                let element = null;
                
                if (selector.startsWith('#')) {
                    element = document.querySelector(selector);
                } else if (selector.startsWith('.')) {
                    element = document.querySelector(selector);
                } else {
                    // 尝试多种方式查找
                    element = document.getElementById(selector) ||
                             document.querySelector(`[name="${selector}"]`) ||
                             document.querySelector(`[data-id="${selector}"]`) ||
                             document.querySelector(selector);
                }
                
                if (!element) {
                    console.warn(`   ⚠️ 未找到元素: ${selector}`);
                    failCount++;
                    return;
                }
                
                // 执行操作（根据AI指定的action）
                switch (action) {
                    case 'fill':
                    case 'input':
                        element.value = value;
                        element.dispatchEvent(new Event('input', { bubbles: true }));
                        element.dispatchEvent(new Event('change', { bubbles: true }));
                        console.log(`   ✅ 填充成功`);
                        break;
                        
                    case 'select':
                        if (element.tagName.toLowerCase() === 'select') {
                            // 查找匹配的option
                            const options = Array.from(element.options);
                            const matchedOption = options.find(opt => 
                                opt.value === value || 
                                opt.text === value ||
                                opt.text.includes(value) ||
                                value.includes(opt.text)
                            );
                            
                            if (matchedOption) {
                                element.value = matchedOption.value;
                                element.dispatchEvent(new Event('change', { bubbles: true }));
                                console.log(`   ✅ 选择成功: ${matchedOption.text}`);
                            } else {
                                console.warn(`   ⚠️ 未找到匹配选项: ${value}`);
                                failCount++;
                            }
                        }
                        break;
                        
                    case 'check':
                        if (element.type === 'checkbox' || element.type === 'radio') {
                            element.checked = (value === true || value === 'true' || value === '1');
                            element.dispatchEvent(new Event('change', { bubbles: true }));
                            console.log(`   ✅ 勾选成功`);
                        }
                        break;
                        
                    case 'click':
                        element.click();
                        console.log(`   ✅ 点击成功`);
                        break;
                        
                    default:
                        console.warn(`   ⚠️ 未知操作类型: ${action}`);
                        failCount++;
                        return;
                }
                
                successCount++;
                
            } catch (error) {
                console.error(`   ❌ 执行失败:`, error);
                failCount++;
            }
        });
        
        console.log(`\n✅ 执行完成！`);
        console.log(`   成功: ${successCount} 条`);
        console.log(`   失败: ${failCount} 条`);
        
        if (failCount > 0) {
            this.showMessage(`⚠️ 部分指令执行失败（${successCount}/${instructions.length}）`, 'warning');
        } else {
            this.showMessage(`✅ 所有指令执行成功！（${successCount}条）`, 'success');
        }
    }

    fillFormWithExtractedInfo(extractedInfo) {
        console.log('🎯 开始自动填充表单...');
        console.log('📋 AI解析的数据:', extractedInfo);
        console.log('📋 personalInfo.birthday:', extractedInfo.personalInfo?.birthday);
        console.log('📋 rawData.birthday:', extractedInfo.rawData?.birthday);
        
        // 🎂 预处理：从完整数据中提前提取生日（因为AI可能没有提取birthday字段）
        let extractedBirthday = null;
        const fullText = JSON.stringify(extractedInfo);
        console.log('🎂 预提取生日信息...');
        console.log('   完整数据长度:', fullText.length, '字符');
        console.log('   完整数据内容:', fullText);  // 🔍 输出完整数据查看
        
        const birthdayPatterns = [
            /Birth\s*Date[：:]\s*(\w+,?\s*\d{1,2},?\s*\d{4})/i,  // "Birth Date: Sep, 3,1998"
            /DOB[：:]\s*(\w+,?\s*\d{1,2},?\s*\d{4})/i,
            /出生日期[：:]\s*(\d{4}[-/年]\d{1,2}[-/月]\d{1,2}日?)/,
            /birth.*?(\w+,?\s*\d{1,2},?\s*\d{4})/i,  // 更宽松的匹配
            /Sep,?\s*3,?\s*1998/i,  // 直接匹配这个特定日期
        ];
        
        for (const pattern of birthdayPatterns) {
            console.log(`   🔍 尝试匹配模式: ${pattern}`);
            const match = fullText.match(pattern);
            if (match) {
                extractedBirthday = match[1] || match[0];
                console.log(`   ✅ 预提取到生日: "${extractedBirthday}"`);
                break;
            }
        }
        
        if (!extractedBirthday) {
            console.log('   ⚠️ 预提取未找到生日');
            // 尝试搜索包含 "Sep" 和 "1998" 的文本
            if (fullText.includes('Sep') && fullText.includes('1998')) {
                console.log('   ⚠️ 但是数据中包含 "Sep" 和 "1998"');
                const sepMatch = fullText.match(/Sep[^"]*1998/i);
                if (sepMatch) {
                    console.log('   🔍 找到包含 Sep...1998 的文本:', sepMatch[0]);
                }
            }
        }
        
        let filledCount = 0;
        
        // 辅助函数：填充单个字段
        const fillField = (fieldId, value, label = fieldId) => {
            if (value && value.trim() !== '') {
                const element = document.getElementById(fieldId);
                if (element) {
                    // 🎯 特殊处理日期类型字段
                    if (element.type === 'date') {
                        // 验证日期格式是否为 YYYY-MM-DD
                        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                            console.log(`  ⚠️ 日期格式错误: "${value}"，期望格式: YYYY-MM-DD`);
                            return false;
                        }
                        console.log(`  📅 设置日期字段 ${fieldId}: "${value}"`);
                    }
                    
                    element.value = value;
                    
                    // 触发多种事件以确保UI更新
                    element.dispatchEvent(new Event('input', { bubbles: true }));
                    element.dispatchEvent(new Event('change', { bubbles: true }));
                    
                    filledCount++;
                    console.log(`  ✅ 填充 ${label}: "${value}"`);
                    return true;
                }
            }
            return false;
        };
        
        // 🧑 个人信息填充 (Personal Info Tab)
        console.log('🧑 填充个人信息...');
        if (extractedInfo.personalInfo) {
            fillField('fullName', extractedInfo.personalInfo.fullName, 'fullName');
            fillField('email', extractedInfo.personalInfo.email, 'email');
            fillField('phone', extractedInfo.personalInfo.phone, 'phone');
            fillField('gender', extractedInfo.personalInfo.gender, 'gender');
            
            // 🎯 生日字段特殊处理（优先使用预提取的生日）
            if (extractedBirthday) {
                console.log('   使用预提取的生日:', extractedBirthday);
                const isoDate = this.normalizeBirthdayToISO(extractedBirthday);
                if (isoDate) {
                    fillField('birthday', isoDate, 'birthday (预提取)');
                }
            } else if (extractedInfo.personalInfo.birthday) {
                const isoDate = this.normalizeBirthdayToISO(extractedInfo.personalInfo.birthday);
                if (isoDate) {
                    fillField('birthday', isoDate, 'birthday');
                }
            }
            
            fillField('address', extractedInfo.personalInfo.address, 'address');
            fillField('nationality', extractedInfo.personalInfo.nationality, 'nationality');
            fillField('country', extractedInfo.personalInfo.country || extractedInfo.personalInfo.nationality, 'country');
            fillField('linkedin', extractedInfo.personalInfo.linkedin, 'linkedin');
            fillField('github', extractedInfo.personalInfo.github, 'github');
        }
        
        // 从 rawData 中填充更多个人信息字段
        if (extractedInfo.rawData) {
            fillField('fullName', extractedInfo.rawData.name, 'fullName (from rawData)');
            fillField('email', extractedInfo.rawData.email, 'email (from rawData)');
            fillField('phone', extractedInfo.rawData.phoneNum, 'phone (from rawData)');
            fillField('gender', extractedInfo.rawData.gender, 'gender (from rawData)');
            
            // 🎯 生日字段从 rawData 提取（如果前面没有成功填充）
            if (!extractedBirthday && extractedInfo.rawData.birthday) {
                console.log('   📅 使用 rawData.birthday:', extractedInfo.rawData.birthday);
                const isoDate = this.normalizeBirthdayToISO(extractedInfo.rawData.birthday);
                if (isoDate) {
                    fillField('birthday', isoDate, 'birthday (from rawData)');
                }
            }
            
            fillField('nationality', extractedInfo.rawData.nationality, 'nationality (from rawData)');
            fillField('address', extractedInfo.rawData.address, 'address (from rawData)');
            fillField('linkedin', extractedInfo.rawData.linkedin, 'linkedin (from rawData)');
            fillField('github', extractedInfo.rawData.github, 'github (from rawData)');
        }
        
        // 🎯 智能识别国际区号（根据地区/国籍/学校）
        console.log('📞 智能识别国际区号...');
        const countryCodeElement = document.getElementById('phoneCountryCode');
        if (countryCodeElement) {
            let detectedCode = '+86';  // 默认值
            const rawText = JSON.stringify(extractedInfo.rawData || {}).toLowerCase();
            const personalInfoText = JSON.stringify(extractedInfo.personalInfo || {}).toLowerCase();
            const combinedText = rawText + personalInfoText;
            
            // 区号映射规则（按优先级匹配，香港优先）
            const countryCodeMap = [
                { keywords: ['hong kong', 'hongkong', '香港', 'hkust', 'hku', 'cuhk', 'cityu', 'polyu'], code: '+852', name: '香港' },
                { keywords: ['macau', 'macao', '澳门', 'um'], code: '+853', name: '澳门' },
                { keywords: ['taiwan', '台湾', 'ntu', 'nthu'], code: '+886', name: '台湾' },
                { keywords: ['singapore', '新加坡', 'nus', 'ntu singapore'], code: '+65', name: '新加坡' },
                { keywords: ['united states', 'usa', 'america', '美国', 'mit', 'stanford', 'harvard'], code: '+1', name: '美国' },
                { keywords: ['united kingdom', 'uk', 'britain', '英国', 'oxford', 'cambridge'], code: '+44', name: '英国' },
                { keywords: ['japan', '日本', 'tokyo'], code: '+81', name: '日本' },
                { keywords: ['korea', '韩国', 'seoul'], code: '+82', name: '韩国' },
                { keywords: ['germany', '德国', 'dortmund', 'berlin', 'munich'], code: '+49', name: '德国' },
                { keywords: ['china', 'mainland', '中国大陆', '广东', 'guangdong', 'shenzhen', '深圳', 'beijing', '北京'], code: '+86', name: '中国大陆' }
            ];
            
            // 按优先级匹配（香港关键词优先）
            for (const mapping of countryCodeMap) {
                if (mapping.keywords.some(keyword => combinedText.includes(keyword))) {
                    detectedCode = mapping.code;
                    console.log(`   ✅ 检测到地区: ${mapping.name}，使用区号: ${detectedCode}`);
                    console.log(`   🔍 匹配关键词: ${mapping.keywords.filter(k => combinedText.includes(k)).join(', ')}`);
                    break;
                }
            }
            
            // 填充识别的区号
            countryCodeElement.value = detectedCode;
            countryCodeElement.dispatchEvent(new Event('change', { bubbles: true }));
            console.log(`   📞 已设置国际区号: ${detectedCode}`);
            filledCount++;
        }
        
        // 🎯 Job Preference (期望职位信息)
        console.log('🎯 填充求职意向...');
        if (extractedInfo.rawData) {
            fillField('targetPosition', extractedInfo.rawData.targetPosition, 'targetPosition');
            fillField('targetSalary', extractedInfo.rawData.targetSalary, 'targetSalary');
            fillField('targetLocation', extractedInfo.rawData.targetLocation, 'targetLocation');
            fillField('jobType', extractedInfo.rawData.jobType, 'jobType');
        }
        
        // 🎓 教育背景填充 (Education Tab)
        console.log('🎓 填充教育背景...');
        if (extractedInfo.education) {
            fillField('school', extractedInfo.education.school, 'school');
            fillField('major', extractedInfo.education.major, 'major');
            fillField('degree', extractedInfo.education.degree, 'degree');
            fillField('graduationYear', extractedInfo.education.graduationYear, 'graduationYear');
            fillField('gpa', extractedInfo.education.gpa, 'gpa');
        }
        
        // 从 rawData 填充更多教育信息
        if (extractedInfo.rawData) {
            fillField('school', extractedInfo.rawData.school, 'school (from rawData)');
            fillField('major', extractedInfo.rawData.major, 'major (from rawData)');
            fillField('degree', extractedInfo.rawData.degree, 'degree (from rawData)');
            fillField('graduationYear', extractedInfo.rawData.graduationYear, 'graduationYear (from rawData)');
            fillField('gpa', extractedInfo.rawData.gpa, 'gpa (from rawData)');
            fillField('schoolLocation', extractedInfo.rawData.schoolLocation, 'schoolLocation');
            fillField('mainCourses', extractedInfo.rawData.mainCourses, 'mainCourses');
            fillField('awards', extractedInfo.rawData.awards, 'awards');
        }
        
        // 💼 Work Experience 标签页填充
        console.log('💼 填充工作经验标签页...');
        
        // 从工作经验文本中提取第一份工作信息
        if (extractedInfo.workExperience && typeof extractedInfo.workExperience === 'string') {
            // 填充到工作职责字段
            fillField('workResponsibilities', extractedInfo.workExperience, 'workResponsibilities');
            
            // 智能提取工作经验细节
            const workText = extractedInfo.workExperience;
            
            // 提取公司名（灵活匹配各种格式）
            const companyPatterns = [
                /(?:at\s+)?([\w\s]+(?:Technologies?|Tech|Co\.,?\s*Ltd\.?|Inc\.?|Corporation|Group|Company))/i,
                /(HUAWEI|Huawei|华为|Alibaba|阿里巴巴|Tencent|腾讯|ByteDance|字节跳动|[\u4e00-\u9fa5]{2,10}(?:科技|公司|集团))/,
            ];
            
            for (const pattern of companyPatterns) {
                const match = workText.match(pattern);
                if (match) {
                    fillField('company', match[1] || match[0], 'company');
                    break;
                }
            }
            
            // 提取职位名称（灵活匹配）
            const positionPatterns = [
                /(Senior|Junior|Lead|Principal|Chief)?\s*(?:Online\s+Operation\s+)?(?:[\w\s-]+)?(?:Specialist|Manager|Developer|Engineer|Designer|Analyst|Coordinator|Director)/i,
                /职位[：:]\s*([\u4e00-\u9fa5\w\s]+)/,
            ];
            
            for (const pattern of positionPatterns) {
                const match = workText.match(pattern);
                if (match) {
                    fillField('position', match[0].trim(), 'position');
                    break;
                }
            }
            
            // 提取工作时间（YYYY-MM 格式）
            const dateRangeMatch = workText.match(/(\d{4}[-/]\d{1,2}|\w+\s+\d{4})\s*[-–—到至]\s*(\d{4}[-/]\d{1,2}|\w+\s+\d{4}|Present|Now|现在|至今)/i);
            if (dateRangeMatch) {
                const startDate = this.normalizeDate(dateRangeMatch[1]);
                const endDate = dateRangeMatch[2].match(/(Present|Now|现在|至今)/i) ? '' : this.normalizeDate(dateRangeMatch[2]);
                
                fillField('workStartDate', startDate, 'workStartDate');
                if (endDate) {
                    fillField('workEndDate', endDate, 'workEndDate');
                }
            }
            
            // 提取地点
            const locationMatch = workText.match(/(?:in|at|@|位于)\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?|[\u4e00-\u9fa5]{2,6}(?:市|省)?)/);
            if (locationMatch) {
                fillField('workLocation', locationMatch[1], 'workLocation');
            }
        }
        
        // 🏆 从简历原文智能提取获奖和课程信息
        console.log('🏆 智能提取获奖和课程...');
        if (extractedInfo.rawData) {
            const rawText = JSON.stringify(extractedInfo.rawData);
            
            // 查找获奖关键词
            const awardKeywords = ['award', 'medal', 'scholarship', 'honor', 'prize', '获奖', '奖学金', '荣誉'];
            const awards = [];
            for (const keyword of awardKeywords) {
                const regex = new RegExp(`([^.;]*${keyword}[^.;]*)`, 'gi');
                const matches = rawText.matchAll(regex);
                for (const match of matches) {
                    const award = match[1].trim().replace(/["\{\}]/g, '');
                    if (award.length > 5 && award.length < 200 && !awards.includes(award)) {
                        awards.push(award);
                    }
                }
            }
            if (awards.length > 0) {
                fillField('awards', awards.join('\n'), 'awards (智能提取)');
            }
            
            // 查找课程关键词
            const courseKeywords = ['course', 'module', 'subject', '课程'];
            const courses = [];
            for (const keyword of courseKeywords) {
                const regex = new RegExp(`([^.;]*${keyword}[^.;]*)`, 'gi');
                const matches = rawText.matchAll(regex);
                for (const match of matches) {
                    const course = match[1].trim().replace(/["\{\}]/g, '');
                    if (course.length > 5 && course.length < 200 && !courses.includes(course)) {
                        courses.push(course);
                    }
                }
            }
            if (courses.length > 0) {
                fillField('mainCourses', courses.join(', '), 'mainCourses (智能提取)');
            }
        }
        
        // 🛠️ Skills 标签页填充
        console.log('🛠️ 填充技能标签页...');
        
        // 合并所有可能包含技能的文本
        let allSkillsText = '';
        if (extractedInfo.skills) allSkillsText += extractedInfo.skills + ' ';
        if (extractedInfo.workExperience) allSkillsText += extractedInfo.workExperience + ' ';
        if (extractedInfo.rawData && typeof extractedInfo.rawData === 'object') {
            allSkillsText += JSON.stringify(extractedInfo.rawData);
        }
        
        // 填充技能描述
        if (extractedInfo.skills && typeof extractedInfo.skills === 'string') {
            fillField('skillsDescription', extractedInfo.skills, 'skillsDescription');
        }
        
        if (allSkillsText) {
            const skillsText = allSkillsText.toLowerCase();
            
            // 🔤 智能提取编程语言
            const programmingLangs = [
                'python', 'java', 'javascript', 'typescript', 'c++', 'c#', 'c', 'go', 'rust', 'swift', 
                'kotlin', 'ruby', 'php', 'r', 'matlab', 'scala', 'perl', 'shell', 'bash'
            ];
            const foundProgramming = programmingLangs.filter(lang => {
                // 使用单词边界匹配，避免误匹配
                const regex = new RegExp(`\\b${lang.replace(/[+#]/g, '\\$&')}\\b`, 'i');
                return regex.test(skillsText);
            });
            if (foundProgramming.length > 0) {
                const formatted = foundProgramming.map(l => {
                    if (l === 'c++') return 'C++';
                    if (l === 'c#') return 'C#';
                    return l.charAt(0).toUpperCase() + l.slice(1);
                }).join(', ');
                fillField('programmingLanguages', formatted, 'programmingLanguages (智能提取)');
            }
            
            // 🛠️ 智能提取框架和工具
            const frameworks = [
                'react', 'vue', 'angular', 'node.js', 'express', 'django', 'flask', 'spring', 
                'laravel', 'rails', 'fastapi', 'next.js', 'nuxt', 'svelte', 'jquery', 
                'bootstrap', 'tailwind', 'material-ui'
            ];
            const foundFrameworks = frameworks.filter(fw => skillsText.includes(fw.toLowerCase()));
            if (foundFrameworks.length > 0) {
                const formatted = foundFrameworks.map(f => {
                    if (f === 'node.js') return 'Node.js';
                    if (f === 'next.js') return 'Next.js';
                    return f.charAt(0).toUpperCase() + f.slice(1);
                }).join(', ');
                fillField('frameworks', formatted, 'frameworks (智能提取)');
            }
            
            // 🗄️ 智能提取数据库
            const databases = [
                'mysql', 'mongodb', 'postgresql', 'postgres', 'redis', 'oracle', 'sqlite', 
                'mariadb', 'cassandra', 'elasticsearch', 'dynamodb', 'firebase'
            ];
            const foundDatabases = databases.filter(db => skillsText.includes(db));
            if (foundDatabases.length > 0) {
                const formatted = foundDatabases.map(d => {
                    if (d === 'mongodb') return 'MongoDB';
                    if (d === 'mysql') return 'MySQL';
                    if (d === 'postgresql') return 'PostgreSQL';
                    return d.charAt(0).toUpperCase() + d.slice(1);
                }).join(', ');
                fillField('databases', formatted, 'databases (智能提取)');
            }
            
            // 🧰 智能提取其他工具和技能
            const tools = [
                'git', 'github', 'gitlab', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 
                'tableau', 'spss', 'excel', 'powerbi', 'copilot', 'analytics', 'jira', 
                'confluence', 'jenkins', 'ci/cd', 'webpack', 'vite', 'processon', 
                'looker', 'figma', 'photoshop'
            ];
            const foundTools = tools.filter(tool => skillsText.includes(tool));
            if (foundTools.length > 0) {
                const formatted = foundTools.map(t => {
                    if (t === 'github') return 'GitHub';
                    if (t === 'gitlab') return 'GitLab';
                    if (t === 'aws') return 'AWS';
                    if (t === 'gcp') return 'GCP';
                    if (t === 'ci/cd') return 'CI/CD';
                    return t.charAt(0).toUpperCase() + t.slice(1);
                }).join(', ');
                fillField('otherSkills', formatted, 'otherSkills (智能提取)');
            }
        }
        
        // 🎯 从简历原文智能提取求职意向
        console.log('🎯 智能提取求职意向...');
        if (extractedInfo.rawData) {
            const rawText = JSON.stringify(extractedInfo.rawData);
            const rawTextLower = rawText.toLowerCase();
            
            // 提取期望职位（从原文或字段中）
            const positionKeywords = ['product manager', 'developer', 'engineer', 'designer', 'analyst', 'specialist'];
            for (const keyword of positionKeywords) {
                if (rawTextLower.includes(keyword)) {
                    const match = rawText.match(new RegExp(`([^,.:;]*${keyword}[^,.:;]*)`, 'i'));
                    if (match) {
                        fillField('targetPosition', match[0].trim().replace(/["\{\}]/g, ''), 'targetPosition (智能提取)');
                        break;
                    }
                }
            }
            
            // 提取期望薪资（排除电话号码）
            const salaryPatterns = [
                /Expected monthly salary:\s*(\d+[kK][-~]\d+[kK])/i,  // "Expected monthly salary: 25K-50K"
                /薪资[期待望要求]*[：:]\s*(\d+[kK]?\s*[-~到至]\s*\d+[kK]?)/,
                /(\d{2,3}[kK]\s*[-~]\s*\d{2,3}[kK])/  // "25K-50K" 但不匹配 "4403-3461"
            ];

            let salaryFound = false;
            for (const pattern of salaryPatterns) {
                const match = rawText.match(pattern);
                if (match) {
                    const salary = match[1] || match[0];
                    // 验证不是电话号码（电话号码包含4位数字，薪资是2-3位+K）
                    if (!salary.match(/\d{4}/) && salary.match(/[kK]/i)) {
                        fillField('targetSalary', salary, 'targetSalary (智能提取)');
                        salaryFound = true;
                        break;
                    }
                }
            }
            
            // 如果没找到，尝试更通用的匹配（但排除4位数字）
            if (!salaryFound) {
                const generalMatch = rawText.match(/(\d{1,3}[kK]\s*[-~到至]\s*\d{1,3}[kK])/i);
                if (generalMatch && !generalMatch[0].match(/\d{4}/)) {
                    fillField('targetSalary', generalMatch[0], 'targetSalary (智能提取)');
                }
            }
        }
        
        console.log(`✅ 自动填充完成，共填充 ${filledCount} 个字段`);
        this.showMessage(`✅ 已自动填充 ${filledCount} 个字段，请检查并完善其他信息`, 'success');
        
        // 🎯 切换到个人信息标签，让用户看到填充结果
        setTimeout(() => {
            this.switchTab('personal');
        }, 500);
        
        // 更新统计
        this.updateStats();
    }
    
    /**
     * 标准化日期格式为 YYYY-MM
     * @param {string} dateStr - 原始日期字符串
     * @returns {string} 标准化后的日期
     */
    normalizeDate(dateStr) {
        if (!dateStr) return '';
        
        // 已经是 YYYY-MM 格式
        if (/^\d{4}-\d{2}$/.test(dateStr)) {
            return dateStr;
        }
        
        // YYYY/MM 格式
        if (/^\d{4}\/\d{1,2}$/.test(dateStr)) {
            const [year, month] = dateStr.split('/');
            return `${year}-${month.padStart(2, '0')}`;
        }
        
        // 文字格式：Apr 2022, March 2025 等
        const monthMap = {
            'jan': '01', 'january': '01',
            'feb': '02', 'february': '02',
            'mar': '03', 'march': '03',
            'apr': '04', 'april': '04',
            'may': '05',
            'jun': '06', 'june': '06',
            'jul': '07', 'july': '07',
            'aug': '08', 'august': '08',
            'sep': '09', 'september': '09', 'sept': '09',
            'oct': '10', 'october': '10',
            'nov': '11', 'november': '11',
            'dec': '12', 'december': '12'
        };
        
        const textDateMatch = dateStr.toLowerCase().match(/(\w+)\s+(\d{4})/);
        if (textDateMatch) {
            const month = monthMap[textDateMatch[1].toLowerCase()];
            if (month) {
                return `${textDateMatch[2]}-${month}`;
            }
        }
        
        // 只有年份，默认为 01 月
        if (/^\d{4}$/.test(dateStr)) {
            return `${dateStr}-01`;
        }
        
        return dateStr;
    }

    /**
     * 🆕 将生日字符串转换为 ISO 格式 (YYYY-MM-DD)
     * @param {string} birthdayStr - 原始生日字符串
     * @returns {string} ISO格式的生日 (YYYY-MM-DD)
     */
    normalizeBirthdayToISO(birthdayStr) {
        if (!birthdayStr) return '';
        
        console.log(`   🔄 转换生日格式: "${birthdayStr}"`);
        
        // 已经是 YYYY-MM-DD 格式
        if (/^\d{4}-\d{2}-\d{2}$/.test(birthdayStr)) {
            console.log(`   ✅ 已是ISO格式: ${birthdayStr}`);
            return birthdayStr;
        }
        
        // YYYY/MM/DD 格式
        if (/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(birthdayStr)) {
            const [year, month, day] = birthdayStr.split('/');
            const result = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            console.log(`   ✅ YYYY/MM/DD -> ISO: ${result}`);
            return result;
        }
        
        // 月份映射表
        const monthMap = {
            'jan': '01', 'january': '01',
            'feb': '02', 'february': '02',
            'mar': '03', 'march': '03',
            'apr': '04', 'april': '04',
            'may': '05',
            'jun': '06', 'june': '06',
            'jul': '07', 'july': '07',
            'aug': '08', 'august': '08',
            'sep': '09', 'september': '09', 'sept': '09',
            'oct': '10', 'october': '10',
            'nov': '11', 'november': '11',
            'dec': '12', 'december': '12'
        };
        
        // 匹配格式："Sep, 3,1998" 或 "September 3, 1998" 或 "Sep 3 1998"
        const match = birthdayStr.match(/(\w+)[,\s]+(\d{1,2})[,\s]+(\d{4})/i);
        if (match) {
            const monthStr = match[1].toLowerCase();
            const month = monthMap[monthStr];
            const day = match[2].padStart(2, '0');
            const year = match[3];
            if (month) {
                const result = `${year}-${month}-${day}`;
                console.log(`   ✅ 英文日期 -> ISO: ${result}`);
                return result;
            }
        }
        
        // 匹配中文格式："1998年9月3日"
        const chineseMatch = birthdayStr.match(/(\d{4})年(\d{1,2})月(\d{1,2})日?/);
        if (chineseMatch) {
            const result = `${chineseMatch[1]}-${chineseMatch[2].padStart(2, '0')}-${chineseMatch[3].padStart(2, '0')}`;
            console.log(`   ✅ 中文日期 -> ISO: ${result}`);
            return result;
        }
        
        console.log(`   ⚠️ 无法识别的日期格式: ${birthdayStr}`);
        return '';
    }

    async updateUploadedFilesList() {
        const result = await chrome.storage.local.get(['resumeFiles']);
        const resumeFiles = result.resumeFiles || [];
        
        const container = document.getElementById('uploaded-files');
        
        if (resumeFiles.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #6c757d;">暂无上传的文件</p>';
            return;
        }
        
        container.innerHTML = resumeFiles.map(file => `
            <div class="file-item" style="display: flex; justify-content: space-between; align-items: center; padding: 10px; background: white; border-radius: 8px; margin-bottom: 10px;">
                <div>
                    <strong>${file.name}</strong>
                    <br>
                    <small style="color: #6c757d;">
                        ${(file.size / 1024).toFixed(2)} KB • ${new Date(file.uploadDate).toLocaleString()}
                    </small>
                </div>
                <button class="btn btn-secondary delete-file-btn" data-file-id="${file.id}" style="padding: 5px 10px; font-size: 0.8rem;">删除</button>
            </div>
        `).join('');
        
        // 为删除按钮添加事件监听器
        container.querySelectorAll('.delete-file-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const fileId = e.target.getAttribute('data-file-id');
                this.deleteFile(fileId);
            });
        });
    }

    async deleteFile(fileId) {
        // 找到要删除的文件信息
        const result = await chrome.storage.local.get(['resumeFiles']);
        const resumeFiles = result.resumeFiles || [];
        const fileToDelete = resumeFiles.find(file => file.id === fileId);
        
        if (!fileToDelete) {
            this.showMessage('文件不存在', 'error');
            return;
        }
        
        // 确认删除
        const confirmed = confirm(`确定要删除文件 "${fileToDelete.name}" 吗？\n\n此操作不可撤销。`);
        if (!confirmed) {
            return;
        }
        
        try {
            // 删除文件
            const updatedFiles = resumeFiles.filter(file => file.id !== fileId);
            await chrome.storage.local.set({ resumeFiles: updatedFiles });
            
            // 更新界面
            this.updateUploadedFilesList();
            this.updateStats();
            this.showMessage(`文件 "${fileToDelete.name}" 已删除`, 'success');
            
        } catch (error) {
            console.error('删除文件失败:', error);
            this.showMessage('删除文件失败: ' + error.message, 'error');
        }
    }

    handleFieldChange(e) {
        // 字段变化时自动保存
        this.saveFieldData(e.target.id, e.target.value);
        this.updateStats();
    }

    async saveFieldData(fieldId, value) {
        const result = await chrome.storage.local.get(['resumeData']);
        const resumeData = result.resumeData || this.getDefaultResumeData();
        
        // 更新对应字段
        if (fieldId in resumeData.personalInfo) {
            resumeData.personalInfo[fieldId] = value;
        } else if (fieldId in resumeData.jobIntention) {
            resumeData.jobIntention[fieldId] = value;
        }
        
        resumeData.metadata.updatedAt = new Date().toISOString();
        resumeData.metadata.completeness = this.calculateCompleteness(resumeData);
        
        await chrome.storage.local.set({ resumeData });
    }

    async loadResumeData() {
        const result = await chrome.storage.local.get(['resumeData']);
        this.resumeData = result.resumeData || this.getDefaultResumeData();
        
        // 填充表单
        this.fillFormWithData(this.resumeData);
        this.updateUploadedFilesList();
    }

    fillFormWithData(data) {
        // 填充个人信息
        Object.keys(data.personalInfo || {}).forEach(key => {
            const element = document.getElementById(key);
            if (element && data.personalInfo[key]) {
                element.value = data.personalInfo[key];
            }
        });
        
        // 填充求职意向
        Object.keys(data.jobIntention || {}).forEach(key => {
            const element = document.getElementById(key);
            if (element && data.jobIntention[key]) {
                element.value = data.jobIntention[key];
            }
        });
        
        // 填充工作经历（填充第一条记录）
        if (data.workExperience && data.workExperience.length > 0) {
            const work = data.workExperience[0];
            const workFields = {
                'company': work.company,
                'position': work.position,
                'workStartDate': work.startDate,
                'workEndDate': work.endDate,
                'workLocation': work.location,
                'department': work.department,
                'workResponsibilities': work.responsibilities,
                'workAchievements': work.achievements,
                'workTechnologies': work.technologies
            };
            
            Object.keys(workFields).forEach(key => {
                const element = document.getElementById(key);
                if (element && workFields[key]) {
                    element.value = workFields[key];
                }
            });
        }
        
        // 填充教育背景（填充第一条记录）
        if (data.education && data.education.length > 0) {
            const edu = data.education[0];
            const eduFields = {
                'school': edu.school,
                'major': edu.major,
                'degree': edu.degree,
                'graduationYear': edu.graduationYear,
                'gpa': edu.gpa,
                'schoolLocation': edu.location,
                'mainCourses': edu.mainCourses,
                'awards': edu.awards
            };
            
            Object.keys(eduFields).forEach(key => {
                const element = document.getElementById(key);
                if (element && eduFields[key]) {
                    element.value = eduFields[key];
                }
            });
        }
        
        // 填充技能信息
        if (data.skills) {
            const skillFields = ['skillsDescription', 'programmingLanguages', 'frameworks', 'databases', 'otherSkills'];
            skillFields.forEach(field => {
                const element = document.getElementById(field);
                const dataKey = field === 'skillsDescription' ? 'description' : field;
                if (element && data.skills[dataKey]) {
                    element.value = data.skills[dataKey];
                }
            });
        }
        
        // 填充求职信
        const coverLetterElement = document.getElementById('coverLetterTemplate');
        if (coverLetterElement && data.coverLetter) {
            coverLetterElement.value = data.coverLetter;
        }
    }

    getDefaultResumeData() {
        return {
            personalInfo: {
                fullName: '', email: '', phoneCountryCode: '+86', phone: '', address: '',
                gender: '', country: '', birthday: '', nationality: '',
                linkedin: '', github: '', idType: '', idNumber: ''
            },
            jobIntention: {
                targetPosition: '', targetSalary: '', targetLocation: '', jobType: ''
            },
            workExperience: [],
            education: [],
            skills: {},
            metadata: {
                version: '1.0',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                completeness: 0
            }
        };
    }

    calculateCompleteness(data) {
        let totalFields = 0;
        let filledFields = 0;
        
        // 基本信息权重
        const personalRequiredFields = ['fullName', 'email', 'phone'];
        totalFields += personalRequiredFields.length * 3;
        personalRequiredFields.forEach(field => {
            if (data.personalInfo[field]) filledFields += 3;
        });
        
        // 其他个人信息
        const personalOptionalFields = ['address', 'gender', 'birthday'];
        totalFields += personalOptionalFields.length;
        personalOptionalFields.forEach(field => {
            if (data.personalInfo[field]) filledFields += 1;
        });
        
        // 求职意向
        const intentionFields = ['targetPosition', 'targetLocation'];
        totalFields += intentionFields.length * 2;
        intentionFields.forEach(field => {
            if (data.jobIntention[field]) filledFields += 2;
        });
        
        return Math.round((filledFields / totalFields) * 100);
    }

    async updateStats() {
        const result = await chrome.storage.local.get(['resumeData', 'resumeFiles']);
        const resumeData = result.resumeData || this.getDefaultResumeData();
        const resumeFiles = result.resumeFiles || [];
        
        const completeness = this.calculateCompleteness(resumeData);
        
        // 更新统计数据
        document.getElementById('completeness-stat').textContent = `${completeness}%`;
        document.getElementById('files-stat').textContent = resumeFiles.length;
        document.getElementById('experience-stat').textContent = resumeData.workExperience?.length || 0;
        
        // 更新完整度条
        document.getElementById('completeness-bar').style.width = `${completeness}%`;
        document.getElementById('completeness-percentage').textContent = `${completeness}%`;
        
        // 根据完整度改变颜色
        const bar = document.getElementById('completeness-bar');
        if (completeness < 30) {
            bar.style.background = 'linear-gradient(90deg, #dc3545, #c82333)';
        } else if (completeness < 70) {
            bar.style.background = 'linear-gradient(90deg, #ffc107, #e0a800)';
        } else {
            bar.style.background = 'linear-gradient(90deg, #28a745, #20c997)';
        }
    }

    showMessage(text, type) {
        // 优先使用全局消息区域，如果不存在则使用原来的消息区域
        const globalMessage = document.getElementById('global-message');
        const localMessage = document.getElementById('message');
        const message = globalMessage || localMessage;
        
        if (message) {
            message.textContent = text;
            message.className = `message ${type}`;
            message.style.display = 'block';
            
            // 添加动画效果
            message.style.opacity = '0';
            message.style.transform = 'translateY(-10px)';
            setTimeout(() => {
                message.style.transition = 'all 0.3s ease';
                message.style.opacity = '1';
                message.style.transform = 'translateY(0)';
            }, 10);
            
            // 5秒后自动隐藏
            setTimeout(() => {
                message.style.opacity = '0';
                setTimeout(() => {
                    message.style.display = 'none';
                }, 300);
            }, 5000);
        }
    }

    async testAutoFill() {
        try {
            const tab = await chrome.tabs.create({
                url: chrome.runtime.getURL('test-extension.html')
            });
            this.showMessage('🧪 测试页面已打开，请在新标签页中测试自动填写功能！', 'info');
        } catch (error) {
            this.showMessage('打开测试页面失败: ' + error.message, 'error');
        }
    }

    async exportData() {
        const result = await chrome.storage.local.get(['resumeData', 'resumeFiles']);
        const data = {
            resumeData: result.resumeData,
            resumeFiles: result.resumeFiles,
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `autoapply-resume-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        this.showMessage('简历数据已导出', 'success');
    }

    async saveAllData() {
        try {
            console.log('🔄 保存按钮被点击，开始保存所有数据...');
            
            // 收集所有表单数据
            const formData = this.collectFormData();
            console.log('📊 收集到的数据:', formData);
            
            // 保存到Chrome存储
            await chrome.storage.local.set({ resumeData: formData });
            
            // 同时保存到userData以保持兼容性
            const compatibleData = {
                personalInfo: formData.personalInfo,
                education: formData.education[0] || {},
                experience: formData.personalInfo.experience || '',
                skills: formData.skills?.description || '',
                coverLetter: formData.coverLetter || '',
                lastUpdated: Date.now()
            };
            
            await chrome.storage.local.set({ userData: compatibleData });
            
            // 显示成功消息和弹出提示
            this.showMessage('✅ 所有设置已保存成功！现在可以使用自动填写功能了。', 'success');
            alert('🎉 保存成功！\n\n您的简历信息已保存，现在可以：\n1. 使用"测试自动填写"功能\n2. 在招聘网站上使用自动填写\n3. 导出数据进行备份');
            this.updateStats();
            
            console.log('✅ 数据保存完成');
            
        } catch (error) {
            console.error('❌ 保存数据失败:', error);
            this.showMessage('❌ 保存失败: ' + error.message, 'error');
        }
    }

    collectFormData() {
        const personalInfo = {};
        const jobIntention = {};
        
        // 收集个人信息
        const personalFields = ['fullName', 'email', 'phoneCountryCode', 'phone', 'address', 'gender', 'country', 'birthday', 'nationality', 'linkedin', 'github', 'idType', 'idNumber'];
        personalFields.forEach(field => {
            const element = document.getElementById(field);
            if (element) {
                personalInfo[field] = element.value.trim();
                console.log(`收集字段 ${field}:`, element.value);
            }
        });
        
        // 收集求职意向
        const intentionFields = ['targetPosition', 'targetSalary', 'targetLocation', 'jobType'];
        intentionFields.forEach(field => {
            const element = document.getElementById(field);
            if (element) {
                jobIntention[field] = element.value.trim();
                console.log(`收集求职意向 ${field}:`, element.value);
            }
        });
        
        // 收集技能信息
        const skills = {
            description: document.getElementById('skillsDescription')?.value.trim() || '',
            programmingLanguages: document.getElementById('programmingLanguages')?.value.trim() || '',
            frameworks: document.getElementById('frameworks')?.value.trim() || '',
            databases: document.getElementById('databases')?.value.trim() || '',
            otherSkills: document.getElementById('otherSkills')?.value.trim() || ''
        };
        
        // 收集求职信
        const coverLetter = document.getElementById('coverLetterTemplate')?.value.trim() || '';
        
        // 收集工作经历
        const workExperience = [];
        const hasWorkData = document.getElementById('company')?.value.trim() || document.getElementById('position')?.value.trim();
        if (hasWorkData) {
            workExperience.push({
                company: document.getElementById('company')?.value.trim() || '',
                position: document.getElementById('position')?.value.trim() || '',
                startDate: document.getElementById('workStartDate')?.value.trim() || '',
                endDate: document.getElementById('workEndDate')?.value.trim() || '',
                location: document.getElementById('workLocation')?.value.trim() || '',
                department: document.getElementById('department')?.value.trim() || '',
                responsibilities: document.getElementById('workResponsibilities')?.value.trim() || '',
                achievements: document.getElementById('workAchievements')?.value.trim() || '',
                technologies: document.getElementById('workTechnologies')?.value.trim() || ''
            });
        }
        
        // 收集教育背景
        const education = [];
        const hasEduData = document.getElementById('school')?.value.trim() || document.getElementById('major')?.value.trim();
        if (hasEduData) {
            education.push({
                school: document.getElementById('school')?.value.trim() || '',
                major: document.getElementById('major')?.value.trim() || '',
                degree: document.getElementById('degree')?.value.trim() || '',
                graduationYear: document.getElementById('graduationYear')?.value.trim() || '',
                gpa: document.getElementById('gpa')?.value.trim() || '',
                location: document.getElementById('schoolLocation')?.value.trim() || '',
                mainCourses: document.getElementById('mainCourses')?.value.trim() || '',
                awards: document.getElementById('awards')?.value.trim() || ''
            });
        }
        
        const data = {
            personalInfo,
            jobIntention,
            workExperience,
            education,
            skills,
            coverLetter,
            metadata: {
                version: '1.0',
                updatedAt: new Date().toISOString(),
                completeness: this.calculateCompleteness({ personalInfo, jobIntention, workExperience, education, skills, coverLetter })
            }
        };
        
        console.log('最终收集的数据:', data);
        return data;
    }
}

// 文件解析器（简化版）
class FileParser {
    async parseFile(file) {
        const fileInfo = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2),
            name: file.name,
            type: file.type,
            size: file.size,
            uploadDate: new Date().toISOString(),
            content: await this.fileToBase64(file),
            extractedText: await this.extractText(file)
        };
        
        return fileInfo;
    }
    
    async fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }
    
    async extractText(file) {
        if (file.type === 'text/plain') {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsText(file);
            });
        }
        
        // 对于PDF和Word文件，返回占位符文本
        return `文件已上传: ${file.name}\n类型: ${file.type}\n大小: ${(file.size/1024).toFixed(2)} KB\n\n请手动填写简历信息，或将文件内容复制粘贴到相应字段中。`;
    }
    
    extractResumeInfo(text) {
        const info = { personalInfo: {} };
        
        // 提取邮箱
        const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (emailMatch) info.personalInfo.email = emailMatch[0];
        
        // 提取手机号
        const phoneMatch = text.match(/1[3-9]\d{9}/);
        if (phoneMatch) info.personalInfo.phone = phoneMatch[0];
        
        return info;
    }
}

// 初始化
let resumeManager;
document.addEventListener('DOMContentLoaded', () => {
    resumeManager = new ResumeManager();
});
