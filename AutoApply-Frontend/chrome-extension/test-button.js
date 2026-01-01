// 测试页面的浮动按钮脚本
console.log('🚀 测试按钮脚本加载成功');

function createFloatingButton() {
    console.log('开始创建浮动按钮...');
    
    // 检查是否已存在按钮
    if (document.getElementById('autoapply-test-btn')) {
        console.log('按钮已存在，跳过创建');
        return;
    }
    
    const button = document.createElement('div');
    button.id = 'autoapply-test-btn';
    button.innerHTML = '🤖 AutoApply AI';
    
    // 设置按钮样式
    button.style.position = 'fixed';
    button.style.top = '20px';
    button.style.right = '20px';
    button.style.zIndex = '99999';
    button.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    button.style.color = 'white';
    button.style.padding = '12px 16px';
    button.style.borderRadius = '25px';
    button.style.cursor = 'pointer';
    button.style.fontSize = '14px';
    button.style.fontWeight = '500';
    button.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.4)';
    button.style.transition = 'transform 0.3s ease';
    button.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    button.style.userSelect = 'none';
    button.style.border = 'none';
    button.style.outline = 'none';

    // 添加点击事件
    button.addEventListener('click', function() {
        startAutoFill();
    });

    // 添加悬停效果
    button.addEventListener('mouseenter', function() {
        button.style.transform = 'scale(1.05)';
    });

    button.addEventListener('mouseleave', function() {
        button.style.transform = 'scale(1)';
    });

    // 添加到页面
    document.body.appendChild(button);
    console.log('✅ 浮动按钮创建成功！');
}

// 页面加载完成后创建按钮
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createFloatingButton);
} else {
    createFloatingButton();
}

// 延迟创建，确保万无一失
setTimeout(createFloatingButton, 1000);

// 自动填写功能
async function startAutoFill() {
    console.log('🚀 开始自动填写...');
    
    try {
        // 检查是否有Chrome扩展API
        if (typeof chrome !== 'undefined' && chrome.storage) {
            // 从Chrome存储中获取用户数据
            const result = await chrome.storage.local.get(['userData']);
            const userData = result.userData;
            
            if (!userData) {
                alert('❌ 未找到用户配置信息！\n\n请先到插件设置页面配置个人信息：\n1. 点击插件图标\n2. 选择"选项"\n3. 填写个人信息并保存');
                return;
            }
            
            console.log('✅ 获取到用户数据:', userData);
            
            // 处理数据格式，适配设置页面的数据结构
            const processedData = {
                name: userData.personalInfo?.fullName || userData.name || '',
                email: userData.personalInfo?.email || userData.email || '',
                phone: userData.personalInfo?.phone || userData.phone || '',
                experience: userData.experience || '',
                gender: userData.personalInfo?.gender || '',
                birthday: userData.personalInfo?.birthday || '',
                nationality: userData.personalInfo?.nationality || '',
                education: userData.education ? 
                          (typeof userData.education === 'object' ? 
                           `${userData.education.degree || ''} - ${userData.education.major || ''} - ${userData.education.school || ''}`.replace(/^- |- $|^- - $/, '') :
                           userData.education) : '',
                school: userData.education?.school || '',
                major: userData.education?.major || '',
                degree: userData.education?.degree || '',
                skills: userData.skills || '',
                cover_letter: userData.coverLetter || userData.cover_letter || ''
            };
            
            console.log('🔄 处理后的数据:', processedData);
            
            // 详细检查每个字段的数据
            console.log('📊 数据详情:');
            Object.keys(processedData).forEach(key => {
                console.log(`  ${key}: "${processedData[key]}" (类型: ${typeof processedData[key]}, 长度: ${processedData[key]?.length || 0})`);
            });
            
            await fillForm(processedData);
            
        } else {
            // 演示模式 - 使用示例数据
            console.log('⚠️ Chrome API不可用，使用演示数据');
            const demoData = {
                name: '张三',
                email: 'zhangsan@example.com',
                phone: '13800138000',
                education: '本科 - 计算机科学与技术 - 北京大学',
                skills: 'React, Vue.js, JavaScript, TypeScript, Node.js',
                cover_letter: '我是一名有3年经验的前端开发工程师，熟练掌握React和Vue.js等现代前端框架...'
            };
            await fillForm(demoData);
        }
        
    } catch (error) {
        console.error('❌ 自动填写出错:', error);
        alert('❌ 自动填写失败：' + error.message);
    }
}

// 表单填写函数
async function fillForm(userData) {
    console.log('📝 开始填写表单...');
    
    // 显示开始填写的通知
    showNotification('🤖 开始自动填写...', 'info');
    
    // 检查页面是否有可填写的字段
    const hasInputFields = document.querySelector('input[type="text"], input[type="email"], input[type="tel"], input[type="date"], textarea, select');
    if (!hasInputFields) {
        console.log('❌ 页面没有找到可填写的表单字段');
        showNotification('⚠️ 当前页面没有找到可填写的表单字段', 'warning');
        return;
    }
    
    console.log('✅ 页面包含可填写的表单字段，开始填写...');
    
    // 定义字段映射 - 使用更全面的选择器，支持华为等更多网站
    const fieldMappings = [
        { 
            name: '姓名',
            selector: '#name, input[name="name"], input[id="name"], input[placeholder*="姓名"], input[placeholder*="Name"], input[placeholder*="name"], input[placeholder*="真实姓名"], .name-input input, [data-field="name"] input', 
            value: userData.name 
        },
        { 
            name: '邮箱',
            selector: '#email, input[name="email"], input[id="email"], input[type="email"], input[placeholder*="邮箱"], input[placeholder*="Email"], input[placeholder*="email"]', 
            value: userData.email 
        },
        { 
            name: '电话',
            selector: '#phone, input[name="phone"], input[id="phone"], input[type="tel"], input[placeholder*="电话"], input[placeholder*="Phone"], input[placeholder*="手机"], input[placeholder*="联系电话"]', 
            value: userData.phone 
        },
        { 
            name: '出生日期',
            selector: '#birthday, input[name="birthday"], input[id="birthday"], input[type="date"], input[placeholder*="出生"], input[placeholder*="生日"]', 
            value: userData.birthday 
        },
        { 
            name: '国籍',
            selector: '#nationality, input[name="nationality"], input[id="nationality"], input[placeholder*="国籍"], input[placeholder*="国家"]', 
            value: userData.nationality 
        },
        { 
            name: '毕业院校',
            selector: '#school, input[name="school"], input[id="school"], input[placeholder*="学校"], input[placeholder*="院校"], input[placeholder*="大学"]', 
            value: userData.school 
        },
        { 
            name: '专业',
            selector: '#major, input[name="major"], input[id="major"], input[placeholder*="专业"], input[placeholder*="Major"]', 
            value: userData.major 
        },
        { 
            name: '学历',
            selector: '#degree, input[name="degree"], input[id="degree"], input[placeholder*="学历"], input[placeholder*="学位"]', 
            value: userData.degree 
        },
        { 
            name: '教育背景',
            selector: '#education, input[name="education"], input[id="education"], input[placeholder*="教育"], input[placeholder*="Education"]', 
            value: userData.education 
        },
        { 
            name: '技能特长',
            selector: '#skills, textarea[name="skills"], textarea[id="skills"], textarea[placeholder*="技能"], textarea[placeholder*="Skills"]', 
            value: userData.skills 
        },
        { 
            name: '求职信',
            selector: '#cover_letter, textarea[name="cover_letter"], textarea[id="cover_letter"], textarea[placeholder*="求职"], textarea[placeholder*="Cover"]', 
            value: userData.cover_letter 
        }
    ];
    
    let filledCount = 0;
    
    for (const mapping of fieldMappings) {
        const element = document.querySelector(mapping.selector);
        
        // 详细的DOM查找调试
        console.log(`🔍 查找字段 [${mapping.name}]:`);
        console.log(`  选择器: ${mapping.selector}`);
        console.log(`  找到元素: ${!!element}`);
        if (element) {
            console.log(`  元素标签: ${element.tagName}`);
            console.log(`  元素ID: ${element.id}`);
            console.log(`  元素name: ${element.name}`);
            console.log(`  元素type: ${element.type}`);
            console.log(`  当前值: "${element.value}"`);
        }
        console.log(`  要填入的值: "${mapping.value}"`);
        console.log(`  值是否有效: ${!!mapping.value && mapping.value.trim() !== ''}`);
        console.log('---');
        
        if (element && mapping.value && mapping.value.trim() !== '') {
            console.log(`✏️ 填写 [${mapping.name}]: ${mapping.value}`);
            
            // 模拟真实用户输入
            element.focus();
            await sleep(200);
            
            // 清空现有值
            element.value = '';
            await sleep(100);
            
            // 设置新值
            element.value = mapping.value.trim();
            
            // 触发必要的事件
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
            element.dispatchEvent(new Event('blur', { bubbles: true }));
            
            // 添加视觉反馈
            element.style.backgroundColor = '#e8f5e8';
            element.style.transition = 'background-color 0.3s ease';
            setTimeout(() => {
                element.style.backgroundColor = '';
            }, 1500);
            
            filledCount++;
            await sleep(400);
        } else if (!element) {
            console.log(`❌ 未找到字段 [${mapping.name}]`);
        } else if (!mapping.value || mapping.value.trim() === '') {
            console.log(`⚠️ 字段 [${mapping.name}] 没有值`);
        }
    }
    
    // 处理工作经验下拉框
    const experienceSelect = document.querySelector('#experience, select[name="experience"], select[id="experience"]');
    console.log('🔍 查找工作经验下拉框:', {
        found: !!experienceSelect,
        value: userData.experience,
        hasValue: !!userData.experience
    });
    
    if (experienceSelect && userData.experience && userData.experience.trim() !== '') {
        console.log(`✏️ 设置工作经验: ${userData.experience}`);
        
        experienceSelect.focus();
        await sleep(200);
        
        experienceSelect.value = userData.experience.trim();
        experienceSelect.dispatchEvent(new Event('change', { bubbles: true }));
        experienceSelect.dispatchEvent(new Event('blur', { bubbles: true }));
        
        // 视觉反馈
        experienceSelect.style.backgroundColor = '#e8f5e8';
        experienceSelect.style.transition = 'background-color 0.3s ease';
        setTimeout(() => {
            experienceSelect.style.backgroundColor = '';
        }, 1500);
        
        filledCount++;
        console.log(`✅ 工作经验设置成功`);
    } else if (!experienceSelect) {
        console.log(`❌ 未找到工作经验下拉框`);
    } else if (!userData.experience || userData.experience.trim() === '') {
        console.log(`⚠️ 工作经验没有值`);
    }
    
    // 处理性别单选框
    if (userData.gender && userData.gender.trim() !== '') {
        console.log(`🔍 查找性别单选框: ${userData.gender}`);
        
        // 查找性别单选框
        const maleRadio = document.querySelector('input[type="radio"][value="男"], input[type="radio"][value="male"], input[type="radio"][value="M"]');
        const femaleRadio = document.querySelector('input[type="radio"][value="女"], input[type="radio"][value="female"], input[type="radio"][value="F"]');
        
        if (userData.gender === '男' && maleRadio) {
            maleRadio.checked = true;
            maleRadio.dispatchEvent(new Event('change', { bubbles: true }));
            filledCount++;
            console.log(`✅ 性别设置成功: 男`);
        } else if (userData.gender === '女' && femaleRadio) {
            femaleRadio.checked = true;
            femaleRadio.dispatchEvent(new Event('change', { bubbles: true }));
            filledCount++;
            console.log(`✅ 性别设置成功: 女`);
        } else {
            console.log(`❌ 未找到匹配的性别单选框`);
        }
    }
    
    // 智能字段检测 - 如果常规匹配没找到足够字段，尝试智能匹配
    if (filledCount < 3) {
        console.log('🤖 常规匹配字段较少，启动智能字段检测...');
        const smartFilledCount = await smartFieldDetection(userData);
        filledCount += smartFilledCount;
    }
    
    console.log(`✅ 填写完成，共填写 ${filledCount} 个字段`);
    
    // 显示完成通知
    if (filledCount > 0) {
        showNotification(`✅ 自动填写完成！已填写 ${filledCount} 个字段`, 'success');
    } else {
        showNotification('⚠️ 未找到可填写的字段', 'warning');
    }
}

// 显示通知
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        z-index: 99999;
        padding: 12px 16px;
        border-radius: 8px;
        color: white;
        font-size: 14px;
        font-weight: 500;
        max-width: 300px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        transition: all 0.3s ease;
        background: ${type === 'success' ? '#4CAF50' : type === 'warning' ? '#FF9800' : '#2196F3'};
    `;
    
    document.body.appendChild(notification);
    
    // 3秒后自动消失
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// 智能字段检测函数
async function smartFieldDetection(userData) {
    console.log('🧠 启动智能字段检测...');
    
    let smartFilledCount = 0;
    
    // 获取页面上所有可能的输入字段
    const allInputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input[type="date"], textarea');
    
    console.log(`🔍 找到 ${allInputs.length} 个输入字段`);
    
    for (const input of allInputs) {
        // 跳过已经有值的字段
        if (input.value && input.value.trim() !== '') {
            continue;
        }
        
        // 获取字段的各种标识信息
        const fieldInfo = {
            id: input.id || '',
            name: input.name || '',
            placeholder: input.placeholder || '',
            type: input.type || '',
            className: input.className || ''
        };
        
        // 查找相关的label
        let labelText = '';
        const label = document.querySelector(`label[for="${input.id}"]`) || 
                     input.closest('div, td, li')?.querySelector('label') ||
                     input.previousElementSibling?.tagName === 'LABEL' ? input.previousElementSibling : null;
        if (label) {
            labelText = label.textContent || '';
        }
        
        console.log('🔍 分析字段:', {
            element: input.tagName,
            ...fieldInfo,
            label: labelText
        });
        
        // 智能匹配字段类型
        const fieldType = detectFieldType(fieldInfo, labelText);
        const value = getValueForFieldType(fieldType, userData);
        
        if (fieldType && value && value.trim() !== '') {
            console.log(`🎯 智能匹配: ${fieldType} = ${value}`);
            
            try {
                input.focus();
                await sleep(200);
                
                input.value = value;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
                input.dispatchEvent(new Event('blur', { bubbles: true }));
                
                // 视觉反馈
                input.style.backgroundColor = '#e8f5e8';
                input.style.transition = 'background-color 0.3s ease';
                setTimeout(() => {
                    input.style.backgroundColor = '';
                }, 1500);
                
                smartFilledCount++;
                await sleep(300);
                
            } catch (error) {
                console.log(`❌ 填写字段失败:`, error);
            }
        }
    }
    
    console.log(`🧠 智能检测完成，填写了 ${smartFilledCount} 个字段`);
    return smartFilledCount;
}

// 检测字段类型
function detectFieldType(fieldInfo, labelText) {
    const allText = `${fieldInfo.id} ${fieldInfo.name} ${fieldInfo.placeholder} ${labelText} ${fieldInfo.className}`.toLowerCase();
    
    if (allText.includes('name') || allText.includes('姓名') || allText.includes('真实姓名')) {
        return 'name';
    }
    if (allText.includes('email') || allText.includes('邮箱') || allText.includes('电子邮箱') || fieldInfo.type === 'email') {
        return 'email';
    }
    if (allText.includes('phone') || allText.includes('tel') || allText.includes('电话') || allText.includes('手机') || allText.includes('联系方式') || fieldInfo.type === 'tel') {
        return 'phone';
    }
    if (allText.includes('birthday') || allText.includes('birth') || allText.includes('出生') || allText.includes('生日') || fieldInfo.type === 'date') {
        return 'birthday';
    }
    if (allText.includes('school') || allText.includes('university') || allText.includes('学校') || allText.includes('院校') || allText.includes('大学')) {
        return 'school';
    }
    if (allText.includes('major') || allText.includes('专业') || allText.includes('学科')) {
        return 'major';
    }
    if (allText.includes('degree') || allText.includes('学历') || allText.includes('学位')) {
        return 'degree';
    }
    if (allText.includes('skill') || allText.includes('技能') || allText.includes('特长') || allText.includes('能力')) {
        return 'skills';
    }
    if (allText.includes('address') || allText.includes('地址') || allText.includes('住址')) {
        return 'address';
    }
    
    return null;
}

// 根据字段类型获取对应的值
function getValueForFieldType(fieldType, userData) {
    switch (fieldType) {
        case 'name': return userData.name;
        case 'email': return userData.email;
        case 'phone': return userData.phone;
        case 'birthday': return userData.birthday;
        case 'school': return userData.school;
        case 'major': return userData.major;
        case 'degree': return userData.degree;
        case 'skills': return userData.skills;
        case 'address': return userData.personalInfo?.address || '';
        default: return '';
    }
}

// 延迟函数
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
