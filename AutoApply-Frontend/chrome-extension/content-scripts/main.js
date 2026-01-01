// AutoApply AI Content Script
console.log('AutoApply AI Content Script loaded on:', window.location.hostname);

// Chrome API 兼容性检查
const chromeAPI = (() => {
  // 检查 chrome 或 browser API 是否可用
  if (typeof chrome !== 'undefined' && chrome.storage) {
    return chrome;
  } else if (typeof browser !== 'undefined' && browser.storage) {
    return browser;
  } else {
    console.error('❌ Chrome Extension API 不可用！');
    return null;
  }
})();

// 安全的 Storage 访问包装器
const safeStorage = {
  async get(keys) {
    if (!chromeAPI || !chromeAPI.storage) {
      console.error('❌ chrome.storage 不可用');
      throw new Error('Chrome Storage API 不可用，请确认扩展权限配置正确');
    }
    
    return new Promise((resolve, reject) => {
      try {
        chromeAPI.storage.local.get(keys, (result) => {
          if (chromeAPI.runtime.lastError) {
            console.error('Storage 读取错误:', chromeAPI.runtime.lastError);
            reject(new Error(chromeAPI.runtime.lastError.message));
          } else {
            resolve(result);
          }
        });
      } catch (error) {
        console.error('Storage 访问异常:', error);
        reject(error);
      }
    });
  },
  
  async set(data) {
    if (!chromeAPI || !chromeAPI.storage) {
      console.error('❌ chrome.storage 不可用');
      throw new Error('Chrome Storage API 不可用');
    }
    
    return new Promise((resolve, reject) => {
      try {
        chromeAPI.storage.local.set(data, () => {
          if (chromeAPI.runtime.lastError) {
            console.error('Storage 写入错误:', chromeAPI.runtime.lastError);
            reject(new Error(chromeAPI.runtime.lastError.message));
          } else {
            resolve();
          }
        });
      } catch (error) {
        console.error('Storage 访问异常:', error);
        reject(error);
      }
    });
  }
};

// 简单的内容脚本，确保基本功能正常
class SimpleContentScript {
  constructor() {
    this.autoFillEnabled = true;
    this.init();
  }

  async init() {
    console.log('Initializing AutoApply AI');
    
    await this.loadAutoFillState();
    
    // 检查是否为招聘网站
    this.checkAndShowButton();
    
    // 监听页面变化（用于SPA应用）
    this.observePageChanges();
    
    // 监听开关变化
    this.listenForToggleChanges();
  }

  async loadAutoFillState() {
    try {
      const result = await safeStorage.get(['autoFillEnabled']);
      this.autoFillEnabled = result.autoFillEnabled !== false;
      console.log('自动填写状态:', this.autoFillEnabled ? '开启' : '关闭');
    } catch (error) {
      console.error('加载开关状态失败:', error);
    }
  }

  listenForToggleChanges() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.action === 'toggleAutoFill') {
        this.autoFillEnabled = message.enabled;
        console.log('开关状态已更新:', this.autoFillEnabled ? '开启' : '关闭');
        
        if (this.autoFillEnabled) {
          this.checkAndShowButton();
        } else {
          this.hideFloatingButton();
        }
        sendResponse({ success: true });
      } else if (message.action === 'startAutoFill') {
        // 处理popup发来的填写请求
        console.log('📨 收到popup的填写请求');
        
        // 🆕 检查是否启用AI增强模式
        if (message.useAIEnhancement) {
          console.log('🤖 启用AI增强模式：综合分析简历+手动数据');
          this.startAutoFillWithEnhancedAI()
            .then(() => {
              sendResponse({ success: true, message: '填写完成' });
            })
            .catch((error) => {
              console.error('AI增强填写失败:', error);
              sendResponse({ success: false, message: error.message });
            });
        } else {
          // 传统模式
          this.startAutoFill()
            .then(() => {
              sendResponse({ success: true, message: '填写完成' });
            })
            .catch((error) => {
              console.error('填写失败:', error);
              sendResponse({ success: false, message: error.message });
            });
        }
        return true; // 保持消息通道开启以支持异步响应
      }
      return true;
    });
  }
  
  checkAndShowButton() {
    // 不再显示悬浮按钮，用户通过popup使用功能
    console.log('悬浮按钮已禁用，请通过popup使用功能');
    this.hideFloatingButton();
  }
  
  observePageChanges() {
    // 监听URL变化（用于SPA）
    let currentUrl = window.location.href;
    setInterval(() => {
      if (currentUrl !== window.location.href) {
        currentUrl = window.location.href;
        console.log('URL changed to:', currentUrl);
        // 延迟检查，等待页面内容加载
        setTimeout(() => {
          this.checkAndShowButton();
        }, 1000);
      }
    }, 500); // 更频繁地检查URL变化
    
    // 监听DOM变化
    const observer = new MutationObserver((mutations) => {
      let shouldRecheck = false;
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // 检查是否添加了表单元素或关键文字
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.querySelector && (
                node.querySelector('form') ||
                node.querySelector('input') ||
                node.querySelector('textarea') ||
                node.querySelector('select') ||
                node.tagName === 'FORM' ||
                node.tagName === 'INPUT' ||
                node.tagName === 'TEXTAREA' ||
                node.tagName === 'SELECT'
              )) {
                shouldRecheck = true;
              }
              // 检查是否包含关键文字
              if (node.textContent && (
                node.textContent.includes('基本资料') ||
                node.textContent.includes('教育背景') ||
                node.textContent.includes('工作经历') ||
                node.textContent.includes('简历解析') ||
                node.textContent.includes('个人信息') ||
                node.textContent.includes('上传简历')
              )) {
                shouldRecheck = true;
              }
            }
          });
        }
      });
      
      if (shouldRecheck) {
        console.log('DOM changed with relevant content, rechecking page');
        setTimeout(() => {
          this.checkAndShowButton();
        }, 200); // 更快的响应时间
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    // 定期检查（备用机制）
    setInterval(() => {
      if (window.location.hostname.includes('huawei.com')) {
        this.checkAndShowButton();
      }
    }, 3000);
  }
  
  hideFloatingButton() {
    const existingButton = document.getElementById('autoapply-btn');
    if (existingButton) {
      existingButton.remove();
    }
  }

  isJobSite() {
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;
    const href = window.location.href;
    
    console.log('Checking page:', { hostname, pathname, href });
    
    // 1. 检测测试页面
    const isTestPage = pathname.includes('test-extension.html') || 
                      href.includes('test-extension.html') ||
                      document.querySelector('[data-job-application]');
    
    if (isTestPage) {
      console.log('✅ 测试页面检测通过');
      return true;
    }
    
    // 2. 智能检测：多重特征判断
    const features = [];
    
    // 检查URL关键词
    const urlKeywords = ['resume', 'recruitment', 'career', 'job', 'application', 'apply', 'personal', 'profile', 'campus', 'talent'];
    if (urlKeywords.some(keyword => href.toLowerCase().includes(keyword))) {
      features.push('url关键词');
    }
    
    // 检查页面标题
    const titleKeywords = ['简历', '招聘', '应聘', 'resume', 'recruitment', 'application', 'career', 'job', '校园'];
    if (titleKeywords.some(keyword => document.title.toLowerCase().includes(keyword.toLowerCase()))) {
      features.push('标题关键词');
    }
    
    // 检查页面内容
    const bodyText = document.body.textContent;
    const contentKeywords = ['基本资料', '基本信息', '个人信息', '教育背景', '工作经历', '简历上传', '姓名', '性别', '出生日期', '电子邮箱'];
    if (contentKeywords.some(keyword => bodyText.includes(keyword))) {
      features.push('内容关键词');
    }
    
    // 检查表单元素
    if (document.querySelector('form')) {
      features.push('有表单');
    }
    
    // 检查常见输入框
    if (document.querySelector('input[name*="name"], input[placeholder*="姓名"], input[placeholder*="Name"]')) {
      features.push('有姓名输入');
    }
    
    if (document.querySelector('input[type="email"], input[name*="email"], input[placeholder*="邮箱"], input[placeholder*="Email"]')) {
      features.push('有邮箱输入');
    }
    
    if (document.querySelector('input[type="tel"], input[name*="phone"], input[name*="mobile"], input[placeholder*="电话"], input[placeholder*="手机"]')) {
      features.push('有电话输入');
    }
    
    if (document.querySelector('input[type="radio"][value="男"], input[type="radio"][value="M"], input[name*="gender"], input[name*="性别"]')) {
      features.push('有性别选择');
    }
    
    if (document.querySelector('select')) {
      features.push('有下拉框');
    }
    
    console.log('检测到的特征:', features);
    
    // 如果有2个或以上特征，认为是招聘/表单页面
    if (features.length >= 2) {
      console.log(`✅ 智能检测通过 (${features.length}个特征)`);
      return true;
    }
    
    console.log('❌ 未通过检测');
    return false;
  }

  showFloatingButton() {
    // 避免重复创建，但先清理旧的按钮
    const existingButton = document.getElementById('autoapply-btn');
    if (existingButton) {
      console.log('移除旧的按钮');
      existingButton.remove();
    }

    const button = document.createElement('div');
    button.id = 'autoapply-btn';
    button.innerHTML = '🤖 AutoApply AI';
    button.style.cssText = `
      position: fixed !important;
      top: 50% !important;
      right: 10px !important;
      transform: translateY(-50%) !important;
      z-index: 999999 !important;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
      color: white !important;
      padding: 12px 16px !important;
      border-radius: 25px !important;
      cursor: pointer !important;
      font-size: 13px !important;
      font-weight: 600 !important;
      font-family: Arial, sans-serif !important;
      box-shadow: 0 6px 24px rgba(102, 126, 234, 0.5) !important;
      transition: all 0.3s ease !important;
      border: 2px solid rgba(255, 255, 255, 0.2) !important;
      outline: none !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      visibility: visible !important;
      opacity: 1 !important;
      min-width: 120px !important;
      min-height: 44px !important;
      text-align: center !important;
      line-height: 1.3 !important;
      white-space: nowrap !important;
      backdrop-filter: blur(10px) !important;
    `;

    button.addEventListener('click', () => {
      this.startAutoFill();
    });

    button.addEventListener('mouseenter', () => {
      button.style.transform = 'translateY(-50%) scale(1.05)';
      button.style.boxShadow = '0 8px 30px rgba(102, 126, 234, 0.7)';
    });

    button.addEventListener('mouseleave', () => {
      button.style.transform = 'translateY(-50%) scale(1)';
      button.style.boxShadow = '0 6px 24px rgba(102, 126, 234, 0.5)';
    });

    document.body.appendChild(button);
    console.log('Floating button added');
    
    // 调试：验证按钮是否真的存在和可见
    setTimeout(() => {
      const checkButton = document.getElementById('autoapply-btn');
      if (checkButton) {
        const rect = checkButton.getBoundingClientRect();
        const computed = window.getComputedStyle(checkButton);
        console.log('按钮调试信息:', {
          exists: !!checkButton,
          position: { top: rect.top, right: rect.right, width: rect.width, height: rect.height },
          styles: {
            display: computed.display,
            visibility: computed.visibility,
            opacity: computed.opacity,
            zIndex: computed.zIndex,
            position: computed.position
          }
        });
        
        // 如果按钮不可见，尝试让它更明显
        if (rect.width === 0 || rect.height === 0 || computed.opacity === '0') {
          console.warn('按钮可能不可见，尝试强制显示');
          checkButton.style.cssText += `
            background: red !important;
            border: 3px solid yellow !important;
            font-size: 16px !important;
            padding: 15px 20px !important;
          `;
        }
      } else {
        console.error('按钮未找到！');
      }
    }, 1000);
  }

  /**
   * 清洗字段名称（去除多余符号）
   * @param {String} text 原始文本
   * @returns {String} 清洗后的文本
   */
  cleanFieldName(text) {
    if (!text) return '';
    
    // 去除首尾空格
    let cleaned = text.trim();
    
    // 去除常见的标记符号
    cleaned = cleaned.replace(/[*＊]\s*$/, '');  // 去除尾部的 * 号（必填标记）
    cleaned = cleaned.replace(/[:：]\s*$/, '');  // 去除尾部的冒号
    cleaned = cleaned.replace(/^\s*[*＊]\s*/, '');  // 去除开头的 * 号
    
    // 再次去除空格
    cleaned = cleaned.trim();
    
    return cleaned;
  }

  /**
   * 🆕 检测是否为自定义下拉框（div/span实现的下拉组件）
   * @param {HTMLElement} input - 输入框元素
   * @param {String} fieldName - 字段名称
   * @returns {Object} { isSelect: boolean, options: Array, reason: String }
   */
  detectCustomSelect(input, fieldName) {
    const result = {
      isSelect: false,
      options: [],
      reason: ''
    };
    
    // 检测规则1: readonly属性（自定义下拉框通常不允许手动输入）
    const isReadonly = input.readOnly || input.hasAttribute('readonly');
    
    // 检测规则2: 字段名包含下拉框关键词
    const selectKeywords = ['选择', '下拉', 'Select', 'select', 'Choose', 'choose', '请选择'];
    const hasSelectKeyword = selectKeywords.some(keyword => fieldName.includes(keyword));
    
    // 检测规则3: CSS class包含下拉框相关类名
    const className = input.className || '';
    const selectClassPatterns = [
      'select', 'Select', 'dropdown', 'Dropdown', 
      'picker', 'Picker', 'chooser', 'Chooser',
      'ant-select', 'el-select', 'mui-select',
      'custom-select', 'form-select'
    ];
    const hasSelectClass = selectClassPatterns.some(pattern => className.includes(pattern));
    
    // 检测规则4: 父容器包含下拉框相关类名或属性
    let parent = input.parentElement;
    let depth = 0;
    let hasDropdownContainer = false;
    let dropdownOptions = [];
    
    while (parent && depth < 5) {
      const parentClass = parent.className || '';
      const parentRole = parent.getAttribute('role') || '';
      
      // 检查父容器是否为下拉框容器
      if (parentClass.includes('select') || parentClass.includes('Select') ||
          parentClass.includes('dropdown') || parentClass.includes('Dropdown') ||
          parentRole === 'combobox' || parentRole === 'listbox') {
        hasDropdownContainer = true;
        
        // 🎯 尝试提取选项
        dropdownOptions = this.extractCustomSelectOptions(parent);
        break;
      }
      
      parent = parent.parentElement;
      depth++;
    }
    
    // 检测规则5: 输入框附近有下拉菜单（兄弟元素或父容器的子元素）
    if (!hasDropdownContainer && input.parentElement) {
      const siblings = Array.from(input.parentElement.children);
      for (const sibling of siblings) {
        if (sibling === input) continue;
        
        const siblingClass = sibling.className || '';
        const siblingRole = sibling.getAttribute('role') || '';
        
        if (siblingClass.includes('menu') || siblingClass.includes('options') ||
            siblingClass.includes('list') || siblingRole === 'listbox') {
          hasDropdownContainer = true;
          dropdownOptions = this.extractCustomSelectOptions(sibling);
          break;
        }
      }
    }
    
    // 🎯 综合判断：满足任意2个条件即认为是自定义下拉框
    const conditions = [
      { met: isReadonly, name: 'readonly' },
      { met: hasSelectKeyword, name: '字段名含选择关键词' },
      { met: hasSelectClass, name: 'CSS类名' },
      { met: hasDropdownContainer, name: '下拉容器' }
    ];
    
    const metConditions = conditions.filter(c => c.met);
    
    if (metConditions.length >= 2 || (hasSelectKeyword && isReadonly)) {
      result.isSelect = true;
      result.options = dropdownOptions;
      result.reason = metConditions.map(c => c.name).join(' + ');
      
      // 🆕 增强：如果检测到是自定义下拉框但没有选项，标记为需要动态加载
      if (dropdownOptions.length === 0) {
        result.needsDynamicLoad = true;
        result.reason += ' (需动态加载)';
      }
    }
    
    return result;
  }

  /**
   * 🆕 从自定义下拉框容器中提取选项
   * @param {HTMLElement} container - 下拉框容器元素
   * @returns {Array} 选项文本数组
   */
  extractCustomSelectOptions(container) {
    const options = [];
    
    // 🆕 扩展选项选择器列表
    const optionSelectors = [
      // 通用类名
      '.option', '.item', '.list-item', '.menu-item',
      // ARIA属性
      '[role="option"]', '[role="menuitem"]',
      // 标准HTML
      'li', 'option',
      // 数据属性
      'div[data-value]', 'span[data-value]', '[data-option]',
      // 主流UI框架
      '.ant-select-item', '.ant-select-item-option',  // Ant Design
      '.el-select-dropdown__item',                     // Element UI
      '.MuiMenuItem-root',                             // Material UI
      '.dropdown-item',                                // Bootstrap
      '.layui-select-option',                          // Layui
      // 自定义实现
      '.select-option', '.dropdown-option', '.picker-item'
    ];
    
    for (const selector of optionSelectors) {
      const optionElements = container.querySelectorAll(selector);
      
      if (optionElements.length > 0) {
        optionElements.forEach(opt => {
          // 🆕 增强：检查元素是否可见
          if (opt.offsetParent === null) return; // 跳过隐藏元素
          
          const text = opt.textContent.trim();
          
          // 🆕 增强：过滤条件更严格
          if (text && 
              text !== '请选择' && 
              text !== 'Please select' && 
              text !== '---' &&
              text !== '...' &&
              text.length > 0 &&
              text.length < 200 &&  // 防止提取到整段文字
              !options.includes(text)) {
            options.push(text);
          }
        });
        
        // 如果找到了选项，就不再尝试其他选择器
        if (options.length > 0) {
          console.log(`   ✅ 使用选择器 "${selector}" 提取到 ${options.length} 个选项`);
          break;
        }
      }
    }
    
    return options;
  }

  /**
   * 提取页面表单字段结构（优化版：优先使用 label）
   * @returns {Array} 表单字段列表
   */
  extractPageFormFields() {
    console.log('🔍 开始提取页面表单字段...');
    const formFields = [];
    const processedElements = new Set();
    
    // 1. 提取所有文本输入框
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input[type="date"], input[type="number"], textarea');
    console.log(`   找到 ${inputs.length} 个输入框`);
    
    inputs.forEach(input => {
      if (processedElements.has(input)) return;
      
      // 🎯 优化：优先获取 label，再考虑其他属性
      const rawLabel = this.findLabelForInput(input);
      const name = input.name || '';
      const id = input.id || '';
      const placeholder = input.placeholder || '';
      
      // 清洗 label 文本
      const label = this.cleanFieldName(rawLabel);
      
      // 优先级：label > name > id > placeholder
      let fieldName = label || name || id || placeholder;
      
      // 如果仍然为空，跳过该字段
      if (!fieldName) return;
      
      // 🎯 新增：检测是否为自定义下拉框（div实现的下拉组件）
      const isCustomSelect = this.detectCustomSelect(input, fieldName);
      
      if (isCustomSelect.isSelect) {
        // 作为下拉框处理
        formFields.push({
          type: 'select',
          fieldName: fieldName,
          options: isCustomSelect.options || [],
          placeholder: placeholder,
          required: input.required || input.hasAttribute('required'),
          selector: this.generateUniqueSelector(input),
          isCustom: true  // 标记为自定义下拉框
        });
        processedElements.add(input);
        console.log(`   ✓ 自定义下拉框: "${fieldName}" (${isCustomSelect.options.length}个选项) [检测原因: ${isCustomSelect.reason}]`);
      } else {
        // 作为普通输入框处理
        formFields.push({
          type: 'input',
          fieldName: fieldName,               // 使用 label 作为字段名
          elementType: input.type,
          placeholder: placeholder,            // 保留 placeholder 供 AI 参考
          required: input.required || input.hasAttribute('required'),
          selector: this.generateUniqueSelector(input)
        });
        processedElements.add(input);
        
        // 显示提取结果（显示 label 和 placeholder 的区别）
        if (label && placeholder && label !== placeholder) {
          console.log(`   ✓ 输入框: 题目="${label}", 提示="${placeholder}" (${input.type})`);
        } else {
          console.log(`   ✓ 输入框: "${fieldName}" (${input.type})`);
        }
      }
    });
    
    // 2. 提取单选框（如性别）
    const radios = document.querySelectorAll('input[type="radio"]');
    const radioGroups = {};
    
    radios.forEach(radio => {
      if (processedElements.has(radio)) return;
      
      const groupName = radio.name;
      if (!groupName) return;
      
      if (!radioGroups[groupName]) {
        // 🎯 优化：查找这组radio的标签（优先使用label元素）
        let groupLabel = '';
        let parent = radio.parentElement;
        let depth = 0;
        
        // 先尝试查找最近的包含"性别"等关键词的父容器
        while (parent && depth < 5) {
          // 查找父容器中的 label 元素
          const labelInParent = parent.querySelector('label:not([for])') || 
                                parent.querySelector('span[class*="label"]') ||
                                parent.querySelector('div[class*="label"]');
          
          if (labelInParent) {
            const labelText = this.cleanFieldName(labelInParent.textContent);
            if (labelText && labelText.length < 20) {
              groupLabel = labelText;
              break;
            }
          }
          
          // 备用：检查父容器文本是否包含关键词
          const text = parent.textContent || '';
          if (text.includes('性别') || text.includes('Gender')) {
            groupLabel = '性别';
            break;
          }
          
          parent = parent.parentElement;
          depth++;
        }
        
        // 如果还没找到，使用 findLabelForInput
        if (!groupLabel) {
          const rawLabel = this.findLabelForInput(radio);
          groupLabel = this.cleanFieldName(rawLabel) || groupName;
        }
        
        radioGroups[groupName] = {
          label: groupLabel,
          options: []
        };
      }
      
      // 🎯 提取选项的 label（而不是 value）
      const optionRawLabel = this.findLabelForInput(radio);
      const optionLabel = this.cleanFieldName(optionRawLabel) || radio.value;
      
      if (optionLabel && !radioGroups[groupName].options.includes(optionLabel)) {
        radioGroups[groupName].options.push(optionLabel);
      }
      processedElements.add(radio);
    });
    
    Object.values(radioGroups).forEach(group => {
      if (group.options.length > 0) {
        formFields.push({
          type: 'radio',
          fieldName: group.label,
          options: group.options,
          required: true
        });
        console.log(`   ✓ 单选框: "${group.label}" [${group.options.join(', ')}]`);
      }
    });
    
    // 3. 提取下拉框
    const selects = document.querySelectorAll('select');
    console.log(`   找到 ${selects.length} 个下拉框`);
    
    selects.forEach(select => {
      if (processedElements.has(select)) return;
      
      // 🎯 优化：优先获取 label
      const rawLabel = this.findLabelForInput(select);
      const label = this.cleanFieldName(rawLabel);
      const name = select.name || '';
      const id = select.id || '';
      const placeholder = select.getAttribute('placeholder') || '';
      
      // 优先级：label > name > id > placeholder
      const fieldName = label || name || id || placeholder;
      
      if (!fieldName) return;
      
      // 提取选项（🎯 移除数量限制，提取所有选项）
      const options = Array.from(select.options)
        .map(opt => opt.text.trim())
        .filter(text => text && text !== '请选择' && text !== 'Please select' && text !== '');
      
      formFields.push({
        type: 'select',
        fieldName: fieldName,               // 使用 label 作为字段名
        options: options,                    // 🎯 传递所有选项（不再限制数量）
        placeholder: placeholder,            // 保留 placeholder
        required: select.required || select.hasAttribute('required'),
        selector: this.generateUniqueSelector(select)
      });
      processedElements.add(select);
      
      // 显示提取结果
      if (label && placeholder && label !== placeholder) {
        console.log(`   ✓ 下拉框: 题目="${label}", 提示="${placeholder}" (${options.length}个选项)`);
      } else {
        console.log(`   ✓ 下拉框: "${fieldName}" (${options.length}个选项)`);
      }
    });
    
    // 🎯 字段去重和优先级排序
    console.log('\n🔍 开始字段去重和优先级排序...');
    const fieldMap = new Map();
    formFields.forEach(field => {
      const existing = fieldMap.get(field.fieldName);
      
      if (!existing) {
        // 第一次遇到该字段名，直接添加
        fieldMap.set(field.fieldName, field);
      } else {
        // 已存在同名字段，根据优先级决定保留哪个
        // 优先级：select > radio > input
        const priorityMap = { 'select': 3, 'radio': 2, 'input': 1 };
        const currentPriority = priorityMap[field.type] || 0;
        const existingPriority = priorityMap[existing.type] || 0;
        
        if (currentPriority > existingPriority) {
          console.log(`   🔄 字段"${field.fieldName}"去重: 保留${field.type}类型，移除${existing.type}类型`);
          fieldMap.set(field.fieldName, field);
        } else if (currentPriority === existingPriority) {
          // 🆕 类型优先级相同，比较选项数量和其他因素
          let shouldReplace = false;
          let reason = '';
          
          // 对于同类型的select/radio，比较选项数量
          if (field.type === 'select' || field.type === 'radio') {
            const currentOptions = field.options ? field.options.length : 0;
            const existingOptions = existing.options ? existing.options.length : 0;
            
            if (currentOptions > existingOptions) {
              shouldReplace = true;
              reason = `选项更多(${currentOptions} > ${existingOptions})`;
            } else if (currentOptions === existingOptions && currentOptions === 0) {
              // 都是0个选项，优先保留标准下拉框（非自定义）
              if (!field.isCustom && existing.isCustom) {
                shouldReplace = true;
                reason = '标准下拉框优先';
              }
            } else if (currentOptions === existingOptions && currentOptions > 0) {
              // 选项数量相同且大于0，优先保留标准下拉框
              if (!field.isCustom && existing.isCustom) {
                shouldReplace = true;
                reason = '标准下拉框更可靠';
              }
            }
          }
          
          if (shouldReplace) {
            console.log(`   🔄 字段"${field.fieldName}"去重: 保留新${field.type}(${reason})，移除旧${existing.type}`);
            fieldMap.set(field.fieldName, field);
          } else {
            const existingOpts = existing.options?.length || 0;
            const currentOpts = field.options?.length || 0;
            console.log(`   🔄 字段"${field.fieldName}"去重: 保留旧${existing.type}(${existingOpts}个选项)，跳过新${field.type}(${currentOpts}个选项)`);
          }
        } else {
          console.log(`   🔄 字段"${field.fieldName}"去重: 已有${existing.type}类型，跳过${field.type}类型`);
        }
      }
    });
    
    // 将 Map 转回数组，并按类型排序（select > radio > input）
    const dedupedFields = Array.from(fieldMap.values());
    dedupedFields.sort((a, b) => {
      const priorityMap = { 'select': 3, 'radio': 2, 'input': 1 };
      return (priorityMap[b.type] || 0) - (priorityMap[a.type] || 0);
    });
    
    console.log(`✅ 提取完成，原始字段 ${formFields.length} 个，去重后 ${dedupedFields.length} 个`);
    console.log(`   📊 类型分布: select=${dedupedFields.filter(f => f.type === 'select').length}, radio=${dedupedFields.filter(f => f.type === 'radio').length}, input=${dedupedFields.filter(f => f.type === 'input').length}`);
    return dedupedFields;
  }

  /**
   * 🆕 AI增强模式：综合分析简历+手动数据
   */
  async startAutoFillWithEnhancedAI() {
    try {
      console.log('🤖 启动AI增强模式：简历原文+手动数据综合分析...');
      
      // 🎯 清空之前的填写记录（重新开始）
      this.filledFields = new Set();
      
      // 1. 提取页面表单结构
      const formFields = this.extractPageFormFields();
      
      if (formFields.length === 0) {
        throw new Error('未检测到可填写的表单字段');
      }
      
      this.showNotification(`📋 检测到 ${formFields.length} 个表单字段`, 'info');
      
      // 2. 获取用户数据
      const result = await safeStorage.get(['resumeFiles', 'userData', 'parsedResumeData']);
      
      const resumeFiles = result.resumeFiles || [];
      const userData = result.userData || {};
      const parsedResumeData = result.parsedResumeData;
      
      if (resumeFiles.length === 0) {
        throw new Error('请先在设置中上传简历文件');
      }
      
      // 3. 准备简历文件
      const latestResume = resumeFiles[0];
      console.log('📄 使用简历文件:', latestResume.name);
      
      // 4. 准备手动填写的数据
      const manualData = {
        personalInfo: userData.personalInfo || {},
        education: userData.education || {},
        workExperience: userData.workExperience || [],
        skills: userData.skills || {},
        projects: userData.projects || [],
        certifications: userData.certifications || []
      };
      
      console.log('📋 手动填写数据:', manualData);
      console.log('📄 简历原文数据:', parsedResumeData ? '存在' : '不存在');
      
      // 5. 调用ResumeAPI的增强方法
      const resumeAPI = new ResumeAPI();
      
      // 转换Base64为File对象
      console.log('🔄 开始转换Base64为File对象...');
      const response = await fetch(latestResume.content);
      const blob = await response.blob();
      const file = new File([blob], latestResume.name, { type: latestResume.type });
      console.log('✅ File对象创建完成');
      
      this.showNotification('🤖 AI正在综合分析简历和手动数据...', 'info');
      
      // 6. 调用增强的AI填写方法
      const filledData = await resumeAPI.fillFormWithEnhancedAI(
        file, 
        formFields, 
        manualData
      );
      
      console.log('✅ AI返回的填写数据:', filledData);
      
      // 7. 自动填充到页面
      this.showNotification('✍️ 正在填充表单...', 'info');
      const filledCount = await this.fillFormWithAIData(filledData, formFields);
      
      this.showNotification(`✅ 填写完成！成功填写 ${filledCount} 个字段`, 'success');
      
    } catch (error) {
      console.error('❌ AI增强填写失败:', error);
      this.showNotification(`❌ 填写失败: ${error.message}`, 'error');
      throw error;
    }
  }

  /**
   * 使用AI智能填写表单（新流程）
   */
  async startAutoFillWithAI() {
    try {
      console.log('🤖 启动AI智能填写模式...');
      
      // 🎯 清空之前的填写记录（重新开始）
      this.filledFields = new Set();
      
      // 1. 提取页面表单结构
      const formFields = this.extractPageFormFields();
      
      if (formFields.length === 0) {
        throw new Error('未检测到可填写的表单字段');
      }
      
      this.showNotification(`📋 检测到 ${formFields.length} 个表单字段`, 'info');
      
      // 2. 获取用户简历文件
      const result = await safeStorage.get(['resumeFiles', 'userData']);
      
      const resumeFiles = result.resumeFiles || [];
      const userData = result.userData;
      
      if (resumeFiles.length === 0) {
        throw new Error('请先在设置中上传简历文件');
      }
      
      // 3. 使用最新上传的简历文件
      const latestResume = resumeFiles[0];
      console.log('📄 使用简历文件:', latestResume.name);
      console.log('📦 简历对象完整信息:', latestResume);
      console.log('📂 content类型:', typeof latestResume.content);
      console.log('📂 content长度:', latestResume.content ? latestResume.content.length : 0);
      console.log('📂 content前100字符:', latestResume.content ? latestResume.content.substring(0, 100) : 'null');
      
      this.showNotification('🤖 AI正在分析表单和简历...', 'info');
      
      // 4. 调用后端AI智能填写
      const resumeAPI = new ResumeAPI();
      
      // 转换Base64为File对象
      console.log('🔄 开始转换Base64为File对象...');
      const response = await fetch(latestResume.content);
      console.log('   fetch响应状态:', response.status, response.statusText);
      console.log('   fetch响应类型:', response.headers.get('content-type'));
      
      const blob = await response.blob();
      console.log('   Blob大小:', blob.size, 'bytes');
      console.log('   Blob类型:', blob.type);
      
      const file = new File([blob], latestResume.name, { type: latestResume.type });
      console.log('✅ File对象创建完成');
      console.log('   File名称:', file.name);
      console.log('   File大小:', file.size, 'bytes');
      console.log('   File类型:', file.type);
      
      const filledData = await resumeAPI.parseResumeForForm(file, formFields);
      
      console.log('✅ AI返回的填写数据:', filledData);
      
      // 5. 自动填充到页面
      this.showNotification('✍️ 正在填充表单...', 'info');
      const filledCount = await this.fillFormWithAIData(filledData, formFields);
      
      this.showNotification(`✅ 填写完成！成功填写 ${filledCount} 个字段`, 'success');
      
    } catch (error) {
      console.error('❌ AI智能填写失败:', error);
      // 不再调用 startAutoFill()，让错误向上传播到外层 catch 处理
      throw error;
    }
  }

  /**
   * 使用AI返回的数据填充表单
   */
  async fillFormWithAIData(aiData, formFields) {
    console.log('🖊️ 开始使用AI数据填充表单...');
    let filledCount = 0;
    
    // 🎯 初始化已填写字段记录（如果不存在）
    if (!this.filledFields) {
      this.filledFields = new Set();
    }
    
    for (const field of formFields) {
      const fieldName = field.fieldName;
      const value = aiData[fieldName];
      
      // 🎯 跳过已填写的字段
      if (this.filledFields.has(fieldName)) {
        console.log(`   ⏭️ 跳过已填写字段: "${fieldName}"`);
        filledCount++; // 计数（因为之前已经填过了）
        continue;
      }
      
      if (!value || value === '') {
        console.log(`   ⚠️ 字段 "${fieldName}" 无数据`);
        continue;
      }
      
      try {
        let success = false;
        
        if (field.type === 'input') {
          // 处理输入框
          const element = document.querySelector(field.selector);
          if (element) {
            // 🎯 如果已有值，先清空（让AI重新判断）
            if (element.value && element.value.trim() !== '') {
              console.log(`   🔄 字段 "${fieldName}" 已有值 "${element.value}"，清空后使用AI返回的值`);
              element.value = '';
              element.dispatchEvent(new Event('input', { bubbles: true }));
              element.dispatchEvent(new Event('change', { bubbles: true }));
              await this.sleep(100);
            }
            await this.fillField(element, value);
            success = true;
          } else {
            // 尝试通过label查找
            const input = this.findInputByLabel([fieldName], new Set());
            if (input) {
              // 🎯 如果已有值，先清空
              if (input.value && input.value.trim() !== '') {
                console.log(`   🔄 字段 "${fieldName}" 已有值 "${input.value}"，清空后使用AI返回的值`);
                input.value = '';
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
                await this.sleep(100);
              }
              await this.fillField(input, value);
              success = true;
            }
          }
        } else if (field.type === 'radio') {
          // 处理单选框
          success = await this.fillRadioField(fieldName, value);
        } else if (field.type === 'select') {
          // 处理下拉框 - 🎯 区分标准下拉框和自定义下拉框
          console.log(`   🔍 [下拉框] 字段名: "${fieldName}", 目标值: "${value}"`);
          console.log(`   📋 可用选项数量: ${field.options ? field.options.length : 0}`);
          if (field.options && field.options.length > 0) {
            console.log(`   📋 可用选项（前10个）: ${field.options.slice(0, 10).join(', ')}${field.options.length > 10 ? '...' : ''}`);
          }
          
          if (field.isCustom) {
            // 🆕 处理自定义下拉框（div/span实现）
            console.log(`   🎨 检测到自定义下拉框，使用模拟点击填充`);
            success = await this.fillCustomSelectField(field.selector, value, field.options);
          } else {
            // 处理标准下拉框（<select>元素）
            const selectElement = field.selector ? document.querySelector(field.selector) : null;
            if (selectElement) {
              console.log(`   ✅ 通过 selector 找到下拉框: selector="${field.selector}"`);
              console.log(`   📋 该下拉框选项数量: ${selectElement.options ? selectElement.options.length : 0}`);
              // 🎯 如果已有值，先清空（重置为第一个选项或空值）
              if (selectElement.value && selectElement.selectedIndex > 0) {
                const currentText = selectElement.options[selectElement.selectedIndex]?.text.trim() || '';
                console.log(`   🔄 下拉框 "${fieldName}" 已有值 "${currentText}"，清空后使用AI返回的值`);
                selectElement.selectedIndex = 0; // 重置为第一个选项（通常是"请选择"）
                selectElement.value = '';
                selectElement.dispatchEvent(new Event('change', { bubbles: true }));
                await this.sleep(100);
              }
              console.log(`   🚀 调用 fillSelectFieldByElement 进行填充...`);
              success = await this.fillSelectFieldByElement(selectElement, value, field.options);
            } else {
              // 如果 selector 找不到，使用字段名查找
              console.log(`   ⚠️ selector 未找到元素，使用字段名查找: selector="${field.selector || '无'}"`);
              success = await this.fillSelectField(fieldName, value, field.options);
            }
          }
        }
        
        if (success) {
          filledCount++;
          this.filledFields.add(fieldName); // 🎯 记录已填写的字段
          console.log(`   ✅ 已填写: "${fieldName}" = "${value}"`);
          await this.sleep(300);
        } else {
          console.log(`   ❌ 填写失败: "${fieldName}"`);
        }
        
      } catch (error) {
        console.error(`   ❌ 填写字段 "${fieldName}" 时出错:`, error);
      }
    }
    
    console.log(`✅ 填充完成，共填写 ${filledCount}/${formFields.length} 个字段`);
    return filledCount;
  }

  /**
   * 填充单选框字段
   */
  async fillRadioField(fieldName, value) {
    const allRadios = document.querySelectorAll('input[type="radio"]');
    
    for (const radio of allRadios) {
      // 检查是否属于该字段
      let parent = radio.parentElement;
      let depth = 0;
      let isMatch = false;
      
      while (parent && depth < 5) {
        if (parent.textContent.includes(fieldName)) {
          isMatch = true;
          break;
        }
        parent = parent.parentElement;
        depth++;
      }
      
      if (!isMatch) continue;
      
      // 检查值是否匹配
      const radioLabel = this.findLabelForInput(radio);
      const radioValue = radio.value;
      
      if (radioLabel === value || radioValue === value || 
          radioLabel.includes(value) || value.includes(radioLabel)) {
        radio.click();
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        await this.sleep(200);
        return true;
      }
    }
    
    return false;
  }

  /**
   * 通过元素直接填充下拉框（新增方法）
   * @param {HTMLElement} select - select 元素
   * @param {String} value - 要选择的值
   * @param {Array} availableOptions - 可用的选项列表（可选）
   * @returns {Boolean} 是否成功
   */
  async fillSelectFieldByElement(select, value, availableOptions = []) {
    if (!select || select.tagName !== 'SELECT') {
      console.log(`   ⚠️ 无效的 select 元素`);
      return false;
    }
    
    console.log(`   🔍 填充下拉框: name="${select.name}", id="${select.id}", 目标值="${value}"`);
    console.log(`   📋 选项数量: ${select.options.length}`);
    
    // 🎯 显示前10个选项，便于调试
    if (select.options.length > 0) {
      const optionsPreview = Array.from(select.options)
        .slice(0, 10)
        .map((opt, idx) => `[${idx}] "${opt.text.trim()}" (value="${opt.value}")`)
        .join('\n      ');
      console.log(`   📋 选项列表（前10个）:\n      ${optionsPreview}${select.options.length > 10 ? `\n      ... 还有 ${select.options.length - 10} 个选项` : ''}`);
    }
    
    // 🎯 如果已有值，先清空（让AI重新判断，即使匹配也要清空）
    if (select.value && select.selectedIndex > 0) {
      const currentText = select.options[select.selectedIndex]?.text.trim() || '';
      console.log(`   🔄 下拉框已有值 "${currentText}"，清空后使用AI返回的值 "${value}"`);
      select.selectedIndex = 0; // 重置为第一个选项
      select.value = '';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await this.sleep(100);
    }
    
    // 尝试匹配选项（🎯 优化：AI返回的值应该与选项完全一致，优先精确匹配）
    let matchedOption = null;
    let matchType = '';
    
    // 策略1：精确匹配文本（🎯 最高优先级，因为AI应该返回完全匹配的值）
    for (const option of select.options) {
      const optionText = option.text.trim();
      const optionValue = option.value;
      const normalizedValue = value.trim();
      
      // 完全一致匹配
      if (optionText === normalizedValue || optionText === value) {
        matchedOption = option;
        matchType = '精确文本匹配';
        break;
      }
      
      // 值匹配
      if (optionValue === normalizedValue || optionValue === value) {
        matchedOption = option;
        matchType = '精确值匹配';
        break;
      }
    }
    
    // 策略1.5：去除空格后精确匹配（处理空格差异）
    if (!matchedOption) {
      const normalizedValue = value.replace(/\s+/g, '');
      for (const option of select.options) {
        const optionText = option.text.replace(/\s+/g, '');
        if (optionText === normalizedValue) {
          matchedOption = option;
          matchType = '去除空格后精确匹配';
          break;
        }
      }
    }
    
    // 策略2：包含匹配（文本包含目标值或目标值包含文本）
    if (!matchedOption) {
      for (const option of select.options) {
        const optionText = option.text.trim();
        const optionValue = option.value;
        
        // 去除空格后比较
        const cleanOptionText = optionText.replace(/\s+/g, '');
        const cleanValue = value.replace(/\s+/g, '');
        
        // 支持格式如 "中国-汉族" 匹配 "汉族"
        const optionParts = optionText.split(/[-—–]/).map(p => p.trim());
        const valueParts = value.split(/[-—–]/).map(p => p.trim());
        
        // 检查是否有任何部分匹配
        const hasPartMatch = optionParts.some(part => 
          part === value || value.includes(part) || part.includes(value)
        ) || valueParts.some(part =>
          optionText.includes(part) || part === optionText
        );
        
        if (optionText.includes(value) || value.includes(optionText) ||
            cleanOptionText.includes(cleanValue) || cleanValue.includes(cleanOptionText) ||
            hasPartMatch) {
          matchedOption = option;
          matchType = '包含匹配';
          break;
        }
      }
    }
    
    // 策略3：部分匹配（对于中文，支持部分字符匹配）
    if (!matchedOption && value.length >= 2) {
      for (const option of select.options) {
        const optionText = option.text.trim();
        
        // 提取中文字符
        const valueChars = value.match(/[\u4e00-\u9fa5]/g) || [];
        const optionChars = optionText.match(/[\u4e00-\u9fa5]/g) || [];
        
        // 如果至少2个字符匹配
        if (valueChars.length > 0 && optionChars.length > 0) {
          const matchCount = valueChars.filter(char => optionChars.includes(char)).length;
          if (matchCount >= Math.min(2, valueChars.length)) {
            matchedOption = option;
            matchType = '部分字符匹配';
            break;
          }
        }
      }
    }
    
    if (matchedOption) {
      console.log(`   ✅ 找到匹配选项: "${matchedOption.text.trim()}" (${matchType})`);
      
      try {
        // 获取选项的索引
        const optionIndex = Array.from(select.options).indexOf(matchedOption);
        
        // 1. 设置选中值
        select.value = matchedOption.value;
        select.selectedIndex = optionIndex;
        
        // 2. 触发事件
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
        select.dispatchEvent(new Event('blur', { bubbles: true }));
        
        // 3. 更新自定义UI显示（处理框架包装的下拉框）
        this.updateCustomSelectDisplay(select, matchedOption.text.trim());
        
        // 4. 验证是否设置成功
        await this.sleep(200);
        const finalValue = select.value;
        const finalText = select.options[select.selectedIndex]?.text.trim() || '';
        
        if (finalValue === matchedOption.value || finalText === matchedOption.text.trim()) {
          console.log(`   ✅ 下拉框设置成功: value="${finalValue}", text="${finalText}"`);
          return true;
        } else {
          console.log(`   ⚠️ 下拉框值未正确设置，尝试强制设置...`);
          // 强制设置
          select.selectedIndex = optionIndex;
          select.value = matchedOption.value;
          await this.sleep(100);
          return true;
        }
      } catch (error) {
        console.error(`   ❌ 设置下拉框时出错:`, error);
        return false;
      }
    } else {
      console.log(`   ❌ 未找到匹配的选项`);
      console.log(`   📋 可用选项（前10个）:`, Array.from(select.options).slice(0, 10).map(opt => opt.text.trim()));
      return false;
    }
  }

  /**
   * 填充下拉框字段（通过字段名查找）
   */
  async fillSelectField(fieldName, value, options) {
    console.log(`   🔍 [fillSelectField] 通过字段名查找下拉框: "${fieldName}"`);
    console.log(`   🎯 目标值: "${value}"`);
    console.log(`   📋 可用选项数量: ${options ? options.length : 0}`);
    if (options && options.length > 0) {
      console.log(`   📋 可用选项（前10个）: ${options.slice(0, 10).join(', ')}${options.length > 10 ? '...' : ''}`);
    }
    
    const allSelects = document.querySelectorAll('select');
    console.log(`   📋 页面中共有 ${allSelects.length} 个下拉框`);
    
    for (const select of allSelects) {
      // 方法1：通过 name 或 id 匹配
      const selectName = select.name || '';
      const selectId = select.id || '';
      
      if (selectName === fieldName || selectId === fieldName) {
        console.log(`   ✅ 通过 name/id 找到下拉框: name="${selectName}", id="${selectId}"`);
        console.log(`   📋 该下拉框选项数量: ${select.options.length}`);
        // 🎯 如果已有值，先清空
        if (select.value && select.selectedIndex > 0) {
          const currentText = select.options[select.selectedIndex]?.text.trim() || '';
          console.log(`   🔄 下拉框已有值 "${currentText}"，清空后使用AI返回的值`);
          select.selectedIndex = 0;
          select.value = '';
          select.dispatchEvent(new Event('change', { bubbles: true }));
          await this.sleep(100);
        }
        console.log(`   🚀 调用 fillSelectFieldByElement 进行填充...`);
        return await this.fillSelectFieldByElement(select, value, options);
      }
      
      // 方法2：通过 label 匹配
      const label = this.findLabelForInput(select);
      if (label === fieldName || label.includes(fieldName) || fieldName.includes(label)) {
        console.log(`   ✅ 通过 label 找到下拉框: label="${label}"`);
        console.log(`   📋 该下拉框选项数量: ${select.options.length}`);
        // 🎯 如果已有值，先清空
        if (select.value && select.selectedIndex > 0) {
          const currentText = select.options[select.selectedIndex]?.text.trim() || '';
          console.log(`   🔄 下拉框已有值 "${currentText}"，清空后使用AI返回的值`);
          select.selectedIndex = 0;
          select.value = '';
          select.dispatchEvent(new Event('change', { bubbles: true }));
          await this.sleep(100);
        }
        console.log(`   🚀 调用 fillSelectFieldByElement 进行填充...`);
        return await this.fillSelectFieldByElement(select, value, options);
      }
    }
    
    console.log(`   ❌ 未找到匹配的下拉框: "${fieldName}"`);
    console.log(`   🔄 尝试使用 fillAutoCompleteField 填充（可能是自定义下拉框）...`);
    
    // 如果没找到，尝试使用自动完成填充（可能是自定义下拉框）
    return await this.fillAutoCompleteField(fieldName, value);
  }

  /**
   * 🆕 填充自定义下拉框（div/span实现的下拉组件）
   * @param {String} selector - 输入框的CSS选择器
   * @param {String} value - 要填充的值
   * @param {Array} options - 可用选项列表
   * @returns {Boolean} 是否填充成功
   */
  async fillCustomSelectField(selector, value, options) {
    console.log(`   🎨 [自定义下拉框] selector="${selector}", 目标值="${value}"`);
    
    try {
      // 1. 找到输入框元素
      const inputElement = document.querySelector(selector);
      if (!inputElement) {
        console.log(`   ❌ 未找到输入框元素: ${selector}`);
        return false;
      }
      
      console.log(`   ✅ 找到输入框元素`);
      
      // 🆕 增强：如果传入的选项为空，尝试动态获取
      let availableOptions = options;
      if (!availableOptions || availableOptions.length === 0) {
        console.log(`   ⚠️ 没有预提取的选项，尝试展开下拉框获取...`);
        
        // 触发展开
        inputElement.focus();
        inputElement.click();
        await this.sleep(800); // 等待更长时间以加载选项
        
        // 尝试从展开的菜单中提取选项
        const dropdownSelectors = [
          '.dropdown-menu:not([style*="display: none"])',
          '.select-dropdown:not([style*="display: none"])',
          '[role="listbox"]:not([style*="display: none"])',
          '.ant-select-dropdown:not(.ant-select-dropdown-hidden)',
          '.el-select-dropdown:not([style*="display: none"])',
          '.MuiPaper-root:not([style*="display: none"])'
        ];
        
        for (const dropdownSelector of dropdownSelectors) {
          const dropdown = document.querySelector(dropdownSelector);
          if (dropdown && dropdown.offsetParent !== null) {
            const extractedOptions = this.extractCustomSelectOptions(dropdown);
            if (extractedOptions.length > 0) {
              availableOptions = extractedOptions;
              console.log(`   ✅ 动态获取到 ${extractedOptions.length} 个选项`);
              console.log(`   📋 选项列表（前10个）: ${extractedOptions.slice(0, 10).join(', ')}${extractedOptions.length > 10 ? '...' : ''}`);
              break;
            }
          }
        }
        
        if (!availableOptions || availableOptions.length === 0) {
          console.log(`   ❌ 无法获取下拉框选项，尝试直接设置值`);
          // 降级方案：直接设置值
          inputElement.value = value;
          inputElement.dispatchEvent(new Event('input', { bubbles: true }));
          inputElement.dispatchEvent(new Event('change', { bubbles: true }));
          await this.sleep(300);
          document.body.click(); // 关闭下拉框
          return true; // 假定设置成功
        }
      }
      
      // 2. 先尝试直接设置值（某些组件支持）
      inputElement.value = value;
      inputElement.dispatchEvent(new Event('input', { bubbles: true }));
      inputElement.dispatchEvent(new Event('change', { bubbles: true }));
      await this.sleep(300);
      
      // 3. 模拟点击输入框以展开下拉菜单
      console.log(`   🖱️ 模拟点击输入框展开下拉菜单...`);
      inputElement.focus();
      inputElement.click();
      await this.sleep(500); // 等待下拉菜单展开
      
      // 4. 查找下拉菜单容器
      const dropdownSelectors = [
        '.dropdown-menu:not([style*="display: none"])',
        '.dropdown-menu.show',
        '.select-dropdown:not([style*="display: none"])',
        '.options:not([style*="display: none"])',
        '.menu:not([style*="display: none"])',
        '[role="listbox"]:not([style*="display: none"])',
        '.ant-select-dropdown:not(.ant-select-dropdown-hidden)',
        '.el-select-dropdown:not([style*="display: none"])',
        '.MuiPaper-root:not([style*="display: none"])'
      ];
      
      let dropdownContainer = null;
      for (const dropdownSelector of dropdownSelectors) {
        const found = document.querySelector(dropdownSelector);
        if (found && found.offsetParent !== null) { // 确保可见
          dropdownContainer = found;
          console.log(`   ✅ 找到下拉菜单容器: ${dropdownSelector}`);
          break;
        }
      }
      
      if (!dropdownContainer) {
        console.log(`   ⚠️ 未找到可见的下拉菜单容器，尝试查找输入框附近的菜单...`);
        
        // 尝试查找输入框父容器中的下拉菜单
        let parent = inputElement.parentElement;
        let depth = 0;
        while (parent && depth < 5) {
          const menus = parent.querySelectorAll('[class*="menu"], [class*="dropdown"], [class*="options"], [role="listbox"]');
          for (const menu of menus) {
            if (menu.offsetParent !== null) {
              dropdownContainer = menu;
              console.log(`   ✅ 在父容器中找到下拉菜单`);
              break;
            }
          }
          if (dropdownContainer) break;
          parent = parent.parentElement;
          depth++;
        }
      }
      
      if (!dropdownContainer) {
        console.log(`   ❌ 无法找到下拉菜单容器`);
        return false;
      }
      
      // 5. 查找匹配的选项并点击
      const optionSelectors = [
        '.option', '.item', '.list-item', 'li',
        '[role="option"]', 'div[data-value]',
        '.ant-select-item', '.el-select-dropdown__item',
        '.MuiMenuItem-root'
      ];
      
      let matchedOption = null;
      for (const optionSelector of optionSelectors) {
        const optionElements = dropdownContainer.querySelectorAll(optionSelector);
        
        for (const option of optionElements) {
          const optionText = option.textContent.trim();
          
          // 精确匹配
          if (optionText === value) {
            matchedOption = option;
            console.log(`   ✅ 找到精确匹配的选项: "${optionText}"`);
            break;
          }
          
          // 包含匹配
          if (optionText.includes(value) || value.includes(optionText)) {
            matchedOption = option;
            console.log(`   ✅ 找到部分匹配的选项: "${optionText}"`);
            break;
          }
        }
        
        if (matchedOption) break;
      }
      
      if (!matchedOption) {
        console.log(`   ❌ 未找到匹配的选项: "${value}"`);
        console.log(`   📋 可用选项: ${options.slice(0, 5).join(', ')}...`);
        
        // 关闭下拉菜单
        document.body.click();
        return false;
      }
      
      // 6. 点击选项
      console.log(`   🖱️ 点击选项...`);
      matchedOption.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      await this.sleep(200);
      
      matchedOption.click();
      await this.sleep(300);
      
      // 7. 触发change事件
      inputElement.dispatchEvent(new Event('change', { bubbles: true }));
      
      console.log(`   ✅ 自定义下拉框填充成功: "${value}"`);
      return true;
      
    } catch (error) {
      console.error(`   ❌ 填充自定义下拉框失败:`, error);
      return false;
    }
  }

  /**
   * 更新自定义下拉框的显示（处理Element UI、Layui等框架）
   */
  updateCustomSelectDisplay(select, displayText) {
    // 查找select旁边的自定义UI容器
    const nextSibling = select.nextElementSibling;
    if (!nextSibling) return;
    
    console.log(`   🔧 尝试更新自定义UI显示: "${displayText}"`);
    
    // 查找所有可能的显示元素
    const potentialDisplayElements = [
      nextSibling,
      ...Array.from(nextSibling.querySelectorAll('input, span, div'))
    ];
    
    // 只保留可见的元素
    const displayElements = potentialDisplayElements.filter(el => {
      if (!el.offsetParent) return false; // 隐藏元素
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });
    
    console.log(`   📋 找到 ${displayElements.length} 个可能的显示元素`);
    
    let updated = false;
    for (const elem of displayElements) {
      if (elem.tagName === 'INPUT' && elem.type !== 'hidden') {
        // 更新input显示元素
        const oldValue = elem.value;
        elem.value = displayText;
        elem.dispatchEvent(new Event('input', { bubbles: true }));
        elem.dispatchEvent(new Event('change', { bubbles: true }));
        console.log(`   ✅ 更新 input.value: "${oldValue}" → "${displayText}"`);
        updated = true;
      } else if (elem.tagName === 'SPAN' || elem.tagName === 'DIV') {
        // 更新文本显示元素（通常是选中项的显示）
        const oldText = elem.textContent;
        if (oldText && (oldText.includes('请选择') || oldText.includes('选择') || oldText.length < 50)) {
          elem.textContent = displayText;
          console.log(`   ✅ 更新 ${elem.tagName}.textContent: "${oldText}" → "${displayText}"`);
          updated = true;
        }
      }
    }
    
    if (updated) {
      console.log(`   ✅ 自定义UI显示已更新`);
    } else {
      console.log(`   ⚠️ 未找到可更新的显示元素`);
    }
  }

  async startAutoFill() {
    try {
      // 优先尝试AI智能填写
      console.log('🎯 尝试使用AI智能填写...');
      await this.startAutoFillWithAI();
      return;
      
    } catch (aiError) {
      console.log('⚠️ AI填写失败，使用传统方式:', aiError.message);
      
      try {
        // 显示开始填写的提示
        this.showNotification('🚀 开始自动填写表单...', 'info');

        // 从chrome.storage读取用户真实数据
        const result = await safeStorage.get(['userData']);
        
        if (!result.userData) {
          throw new Error('请先在插件设置中配置个人信息');
        }
        
        const userData = result.userData;
        
        // ✨ 新增：检测华为网站，使用智能填充模式
        if (window.location.hostname.includes('huawei.com')) {
          console.log('🎯 检测到华为招聘网站，启用智能填充模式');
          const filledCount = await this.fillHuaweiForm(userData);
          this.showNotification(`✅ 表单填写完成！成功填写 ${filledCount} 个字段`, 'success');
          return;
        }
        
        const personalInfo = userData.personalInfo || {};
        const education = userData.education || {};
        
        // 构建填写数据
        const fillData = {
          fullName: personalInfo.fullName || '',
          email: personalInfo.email || '',
          phone: personalInfo.phone || '',
          address: personalInfo.address || '',
          linkedin: personalInfo.linkedin || '',
          github: personalInfo.github || '',
          school: education.school || '',
          major: education.major || '',
          skills: userData.skills || '',
          coverLetter: userData.coverLetter || ''
        };

        // 查找并填写表单（华为网站适配）
        let form = document.querySelector('form[data-job-application]'); // 测试页面
        
        // 如果是华为网站，不需要特定的表单，直接在页面中查找输入字段
        if (!form && window.location.hostname.includes('huawei.com')) {
          // 华为网站可能没有明确的form标签，但有输入字段
          const hasInputs = document.querySelector('input, select, textarea');
          if (hasInputs) {
            form = document.body; // 使用整个页面作为表单容器
            console.log('华为网站：使用页面级别的表单检测');
          }
        }
        
        // 通用表单检测
        if (!form) {
          form = document.querySelector('form'); // 查找任意表单
        }
        
        if (!form) {
          throw new Error('未找到可填写的表单字段');
        }

        let filledCount = 0;
        
        // 根据网站选择不同的字段映射
        let fields = [];
        
        if (window.location.hostname.includes('huawei.com')) {
          // 华为网站的字段映射（基于页面内容分析）
          fields = [
            // 基本信息字段
            { 
              selector: 'input[placeholder*="怎么称呼"], input[placeholder*="姓名"], input[placeholder*="您的姓名"]',
              value: fillData.fullName
            },
            {
              selector: 'input[type="email"], input[placeholder*="邮箱"], input[placeholder*="email"]',
              value: fillData.email
            },
            {
              selector: 'input[type="tel"], input[placeholder*="电话"], input[placeholder*="手机"]',
              value: fillData.phone
            }
          ];
          
          // 华为特殊处理：性别单选框
          if (personalInfo.gender) {
            const genderRadio = document.querySelector(`input[type="radio"][value="${personalInfo.gender}"]`);
            if (genderRadio) {
              genderRadio.checked = true;
              genderRadio.dispatchEvent(new Event('change', { bubbles: true }));
              filledCount++;
            }
          }
        } else {
          // 通用网站的字段映射
          fields = [
            { selector: '#fullName, input[name="fullName"]', value: fillData.fullName },
            { selector: '#email, input[name="email"]', value: fillData.email },
            { selector: '#phone, input[name="phone"]', value: fillData.phone },
            { selector: '#address, input[name="address"]', value: fillData.address },
            { selector: '#linkedin, input[name="linkedin"]', value: fillData.linkedin },
            { selector: '#github, input[name="github"]', value: fillData.github },
            { selector: '#school, input[name="school"]', value: fillData.school },
            { selector: '#major, input[name="major"]', value: fillData.major },
            { selector: '#skills, textarea[name="skills"]', value: fillData.skills },
            { selector: '#coverLetter, textarea[name="coverLetter"]', value: fillData.coverLetter }
          ];
        }

        // 逐个填写字段
        for (const field of fields) {
          const element = document.querySelector(field.selector);
          if (element && field.value) {
            await this.fillField(element, field.value);
            filledCount++;
            
            // 添加填写成功的视觉反馈
            element.style.background = 'rgba(76, 175, 80, 0.1)';
            element.style.border = '2px solid #4CAF50';
            
            // 延迟模拟人工操作
            await this.sleep(300);
          }
        }

        // 显示完成提示
        this.showNotification(`✅ 表单填写完成！成功填写 ${filledCount} 个字段`, 'success');
        
      } catch (error) {
        console.error('自动填写失败:', error);
        this.showNotification(`❌ 填写失败: ${error.message}`, 'error');
      }
    }
  }

  async fillField(element, value) {
    // 聚焦元素
    element.focus();
    
    // 清空现有内容
    element.value = '';
    
    // 模拟逐字符输入
    for (let i = 0; i < value.length; i++) {
      element.value += value[i];
      
      // 触发input事件
      element.dispatchEvent(new Event('input', { bubbles: true }));
      
      // 随机延迟模拟人工输入
      await this.sleep(Math.random() * 50 + 20);
    }
    
    // 触发change和blur事件
    element.dispatchEvent(new Event('change', { bubbles: true }));
    element.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  showNotification(message, type = 'info') {
    // 移除现有通知
    const existing = document.getElementById('autoapply-notification');
    if (existing) existing.remove();

    const notification = document.createElement('div');
    notification.id = 'autoapply-notification';
    
    const colors = {
      info: '#2196F3',
      success: '#4CAF50',
      error: '#f44336'
    };

    notification.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      background: ${colors[type]};
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      z-index: 10001;
      font-size: 14px;
      font-weight: 500;
      max-width: 300px;
      transform: translateX(100%);
      transition: transform 0.3s ease;
    `;

    notification.textContent = message;
    document.body.appendChild(notification);

    // 动画显示
    setTimeout(() => {
      notification.style.transform = 'translateX(0)';
    }, 100);

    // 3秒后自动消失
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
          if (notification.parentNode) {
            notification.remove();
          }
        }, 300);
      }
    }, 3000);
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 生成元素的唯一CSS选择器
   */
  generateUniqueSelector(element) {
    if (element.id) {
      return `#${element.id}`;
    }
    
    if (element.name) {
      return `[name="${element.name}"]`;
    }
    
    // 使用class和标签组合
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.trim().split(/\s+/).join('.');
      return `${element.tagName.toLowerCase()}.${classes}`;
    }
    
    // 使用标签和nth-child
    const parent = element.parentElement;
    if (parent) {
      const index = Array.from(parent.children).indexOf(element) + 1;
      return `${element.tagName.toLowerCase()}:nth-child(${index})`;
    }
    
    return element.tagName.toLowerCase();
  }

  /**
   * 智能填充华为表单
   * @param {Object} userData 用户数据
   * @returns {Number} 成功填写的字段数量
   */
  async fillHuaweiForm(userData) {
    console.log('📋 开始智能分析华为表单...');
    console.log('📦 用户数据验证:');
    
    const personalInfo = userData.personalInfo || {};
    const education = userData.education || {};
    
    // 数据验证和日志
    console.log('   姓名:', personalInfo.fullName || '❌ 未设置');
    console.log('   性别（调试）:', {
      gender: personalInfo.gender,
      sex: personalInfo.sex,
      性别: personalInfo['性别'],
      Gender: personalInfo.Gender
    });
    console.log('   电话:', personalInfo.phone || '❌ 未设置');
    console.log('   邮箱:', personalInfo.email || '❌ 未设置');
    console.log('   身份证:', personalInfo.idNumber || '❌ 未设置');
    console.log('   出生日期:', personalInfo.birthday || '❌ 未设置');
    console.log('');
    
    let filledCount = 0;
    const filledInputs = new Set(); // 跟踪已填写的输入框，避免重复
    
    // 1. 填充姓名
    console.log('🔍 [1/11] 填充姓名...');
    const nameFields = ['姓名', '怎么称呼', '您的姓名', '全名', 'name'];
    const nameInput = this.findInputByLabel(nameFields, filledInputs);
    if (nameInput && personalInfo.fullName) {
      await this.fillField(nameInput, personalInfo.fullName);
      filledInputs.add(nameInput);
      filledCount++;
      console.log('✅ 已填写：姓名');
    } else {
      console.log('⚠️  跳过：姓名（未找到输入框或数据为空）');
    }
    
    // 2. 填充性别（单选框）
    console.log('🔍 [2/11] 填充性别...');
    
    // 获取性别值（支持多个字段名）
    let genderValue = personalInfo.gender || 
                     personalInfo.sex || 
                     personalInfo['性别'] || 
                     personalInfo.Gender;
    
    // 值映射：统一转换为中文
    const genderMapping = {
      'Male': '男',
      'Female': '女',
      'male': '男',
      'female': '女',
      'M': '男',
      'F': '女',
      '1': '男',
      '2': '女',
      '男': '男',
      '女': '女'
    };
    
    if (genderValue && genderMapping[genderValue]) {
      genderValue = genderMapping[genderValue];
    }
    
    console.log(`   性别原始值: ${personalInfo.gender || personalInfo.sex || personalInfo['性别'] || 'null'}`);
    console.log(`   性别转换后: ${genderValue || '❌ 无法识别'}`);
    
    if (genderValue) {
      // 查找所有radio按钮
      const allRadios = document.querySelectorAll('input[type="radio"]');
      console.log(`   找到 ${allRadios.length} 个单选按钮`);
      
      // 筛选出性别相关的radio（通过查找父元素是否包含"性别"）
      const genderRadios = [];
      for (const radio of allRadios) {
        // 查找包含"性别"文字的父容器
        let parent = radio.parentElement;
        let depth = 0;
        while (parent && depth < 5) {
          if (parent.textContent.includes('性别')) {
            genderRadios.push(radio);
            break;
          }
          parent = parent.parentElement;
          depth++;
        }
      }
      
      console.log(`   找到 ${genderRadios.length} 个性别相关的单选按钮`);
      
      // 【调试】输出所有性别radio的详细信息
      console.log('   📊 所有性别radio详细信息:');
      const radioDebugInfo = [];
      for (let i = 0; i < genderRadios.length; i++) {
        const radio = genderRadios[i];
        const label = this.findLabelForInput(radio);
        radioDebugInfo.push({
          序号: i,
          label文本: label,
          value: radio.value,
          name: radio.name,
          id: radio.id,
          checked: radio.checked,
          HTML: radio.outerHTML.substring(0, 100)
        });
      }
      console.table(radioDebugInfo);
      
      // 【关键修复】根据value属性匹配，而不是label文本
      // 因为华为网站的label和value可能不匹配
      const genderValueMapping = {
        '男': ['M', '1', 'male', 'Male', 'MALE'],
        '女': ['F', '2', 'female', 'Female', 'FEMALE']
      };
      
      const targetValues = genderValueMapping[genderValue] || [];
      console.log(`   🎯 目标性别: "${genderValue}", 对应的value值: [${targetValues.join(', ')}]`);
      
      // 尝试选中匹配的选项
      let genderFilled = false;
      for (const radio of genderRadios) {
        const label = this.findLabelForInput(radio);
        const radioValue = radio.value;
        
        console.log(`   → 检查选项: label="${label}", value="${radioValue}"`);
        
        // 检查value是否匹配目标值
        if (targetValues.includes(radioValue)) {
          console.log(`   ✅ VALUE匹配！目标性别="${genderValue}", 匹配到value="${radioValue}"`);
          console.log(`   📍 点击前状态: checked=${radio.checked}`);
          
          // 方法1：点击label（如果存在）
          const labelElement = radio.closest('label') || 
                              document.querySelector(`label[for="${radio.id}"]`);
          if (labelElement) {
            console.log(`   → 点击label元素`);
            labelElement.click();
          } else {
            // 方法2：点击radio本身
            console.log(`   → 直接点击radio`);
            radio.click();
          }
          
          // 方法3：手动设置checked并触发事件
          radio.checked = true;
          radio.dispatchEvent(new Event('input', { bubbles: true }));
          radio.dispatchEvent(new Event('change', { bubbles: true }));
          radio.dispatchEvent(new Event('click', { bubbles: true }));
          
          await this.sleep(200);
          
          console.log(`   📍 点击后状态: checked=${radio.checked}`);
          
          // 【关键调试】检查所有radio的最终状态
          console.log('   🔍 检查所有radio的最终状态:');
          for (let i = 0; i < genderRadios.length; i++) {
            const r = genderRadios[i];
            const l = this.findLabelForInput(r);
            console.log(`      radio[${i}]: label="${l}", value="${r.value}", checked=${r.checked}`);
          }
          
          // 验证是否选中
          if (radio.checked) {
            console.log(`   ✅ 验证成功：性别已选中`);
            filledCount++;
            genderFilled = true;
            break;
          } else {
            console.log(`   ⚠️  验证失败：radio.checked仍为false`);
          }
        }
      }
      
      if (!genderFilled) {
        console.log(`   ❌ 性别填写失败`);
      }
    } else {
      console.log('   ⚠️  跳过：性别（未设置或无法识别）');
    }
    
    // 3. 填充国家/地区
    console.log('🔍 [3/11] 填充国家/地区...');
    const countryValue = personalInfo.country || personalInfo.nationality || '中国';
    const countryFilled = await this.fillAutoCompleteField('国家/地区', countryValue);
    if (countryFilled) {
      filledCount++;
      console.log('✅ 已填写：国家/地区');
    }
    
    // 4. 填充证件类型
    console.log('🔍 [4/11] 填充证件类型...');
    if (personalInfo.idType) {
      const idTypeFilled = await this.fillAutoCompleteField('证件类型', personalInfo.idType);
      if (idTypeFilled) {
        filledCount++;
        console.log('✅ 已填写：证件类型');
      }
    } else {
      console.log('⚠️  跳过：证件类型（数据为空）');
    }
    
    // 5. 填充出生日期
    console.log('🔍 [5/11] 填充出生日期...');
    const birthdayFields = ['出生日期', '出生年月日', '生日'];
    const birthdayInput = this.findInputByLabel(birthdayFields, filledInputs);
    if (birthdayInput && personalInfo.birthday) {
      await this.fillField(birthdayInput, personalInfo.birthday);
      filledInputs.add(birthdayInput);
      filledCount++;
      console.log('✅ 已填写：出生日期');
    } else {
      console.log('⚠️  跳过：出生日期');
    }
    
    // 6. 填充电子邮箱
    console.log('🔍 [6/11] 填充电子邮箱...');
    const emailInput = document.querySelector('input[type="email"]') || 
                       this.findInputByLabel(['电子邮箱', '邮箱', 'email', 'Email', 'E-mail', '用来接收', '接收面试'], filledInputs);
    if (emailInput && personalInfo.email) {
      console.log(`   准备填写: ${personalInfo.email}`);
      await this.fillField(emailInput, personalInfo.email);
      filledInputs.add(emailInput);
      filledCount++;
      console.log('✅ 已填写：电子邮箱');
    } else {
      console.log('⚠️  跳过：电子邮箱');
    }
    
    // 7. 填充国际区号（在填写电话之前）
    console.log('🔍 [7/12] 填充国际区号...');
    const phoneCountryCode = personalInfo.phoneCountryCode || '+86'; // 默认+86
    console.log(`   用户设置的国际区号: ${phoneCountryCode}`);
    
    if (phoneCountryCode) {
      let countryCodeFilled = false;
      
      // 策略1：先尝试查找普通的 <select> 下拉框
      console.log('   策略1：查找 <select> 下拉框...');
      const allSelects = document.querySelectorAll('select');
      console.log(`   找到 ${allSelects.length} 个 <select> 元素`);
      
      for (let i = 0; i < allSelects.length; i++) {
        const select = allSelects[i];
        const label = this.findLabelForInput(select);
        const placeholder = select.getAttribute('placeholder') || '';
        
        // 获取相邻文本（更宽松的匹配）
        let nearbyText = '';
        if (select.previousElementSibling) {
          nearbyText += select.previousElementSibling.textContent || '';
        }
        if (select.parentElement) {
          nearbyText += select.parentElement.textContent || '';
        }
        
        const combinedText = (label + placeholder + nearbyText).toLowerCase();
        
        console.log(`   → 检查 <select>[${i}]:`);
        console.log(`      label="${label}"`);
        console.log(`      placeholder="${placeholder}"`);
        console.log(`      选项数量=${select.options.length}`);
        
        // 检查是否是国际区号相关的下拉框（更宽松的匹配）
        if (combinedText.includes('国际区号') || combinedText.includes('区号') || 
            combinedText.includes('国家代码') || combinedText.includes('country code') ||
            combinedText.includes('international code')) {
          console.log(`   ✓ 找到匹配的 <select> 下拉框！`);
          console.log(`   → 目标值: ${phoneCountryCode}`);
          
          // 输出所有 option（调试用）
          console.log(`   📋 所有选项（前10个）:`);
          for (let j = 0; j < Math.min(10, select.options.length); j++) {
            const opt = select.options[j];
            console.log(`      [${j}] value="${opt.value}", text="${opt.text}"`);
          }
          
          // 查找匹配的 option
          let optionFound = false;
          for (const option of select.options) {
            const optionValue = option.value;
            const optionText = option.text;
            
            // 多种匹配方式：
            // 1. value 完全匹配: "+852"
            // 2. value 包含区号: "+852"
            // 3. text 包含区号: "香港(+852)" 或 "中国香港(+852)"
            // 4. text 包含区号（去掉+号）: "852"
            const codeWithoutPlus = phoneCountryCode.replace('+', '');
            
            if (optionValue === phoneCountryCode || 
                optionValue.includes(phoneCountryCode) ||
                optionText.includes(phoneCountryCode) ||
                (optionText.includes('(' + phoneCountryCode + ')')) ||
                (optionText.includes(codeWithoutPlus))) {
              
              console.log(`   ✅ 找到匹配的 option!`);
              console.log(`      value="${optionValue}"`);
              console.log(`      text="${optionText}"`);
              console.log(`   🔧 开始设置值...`);
              
              // 方法1：先让 select 获得焦点
              select.focus();
              await this.sleep(100);
              
              // 方法2：直接点击 option 元素（最可靠）
              try {
                option.selected = true;
                option.click();
                console.log(`   ✓ 已点击 option 元素`);
              } catch (e) {
                console.log(`   (点击 option 失败: ${e.message})`);
              }
              
              // 方法3：设置 select 的 value
              select.value = optionValue;
              console.log(`   ✓ 已设置 select.value = ${select.value}`);
              
              // 方法4：触发多种事件（确保框架响应）
              const events = ['focus', 'input', 'change', 'click', 'blur'];
              for (const eventType of events) {
                select.dispatchEvent(new Event(eventType, { bubbles: true }));
              }
              console.log(`   ✓ 已触发所有事件`);
              
              // 方法5：查找并更新自定义下拉框 UI
              console.log(`   🔍 查找自定义下拉框 UI...`);
              
              // 首先尝试 Layui 框架
              if (typeof layui !== 'undefined' && layui.form) {
                try {
                  console.log(`   ✓ 发现 Layui 框架，调用 render...`);
                  layui.form.render('select');
                  layui.form.render();
                  
                  const layuiSelect = select.nextElementSibling;
                  if (layuiSelect && layuiSelect.classList.contains('layui-form-select')) {
                    console.log(`   ✓ 找到 Layui 自定义下拉框`);
                    const layuiInput = layuiSelect.querySelector('input');
                    if (layuiInput) {
                      layuiInput.value = optionText;
                      console.log(`   ✓ 已更新 Layui 显示文本: ${optionText}`);
                    }
                    layuiSelect.dispatchEvent(new Event('click', { bubbles: true }));
                  }
                  console.log(`   ✅ Layui render 完成`);
                } catch (e) {
                  console.log(`   ⚠️  Layui render 失败: ${e.message}`);
                }
              } else {
                console.log(`   (未检测到 Layui 框架，尝试通用方法)`);
                
                // 通用方法：查找 select 周围的显示元素
                console.log(`   🔍 分析 <select> 周围的 DOM 结构...`);
                
                // 检查兄弟元素
                const nextSibling = select.nextElementSibling;
                const prevSibling = select.previousElementSibling;
                const parent = select.parentElement;
                
                console.log(`   → nextSibling: ${nextSibling ? nextSibling.tagName + '.' + nextSibling.className : 'null'}`);
                console.log(`   → prevSibling: ${prevSibling ? prevSibling.tagName + '.' + prevSibling.className : 'null'}`);
                console.log(`   → parent: ${parent ? parent.tagName + '.' + parent.className : 'null'}`);
                
                // 策略1：查找兄弟元素中的输入框或显示元素
                const possibleDisplayElements = [];
                
                if (nextSibling) {
                  possibleDisplayElements.push(nextSibling);
                  // 也检查兄弟元素的子元素
                  const childInputs = nextSibling.querySelectorAll('input, span, div[class*="text"]');
                  possibleDisplayElements.push(...childInputs);
                }
                
                if (prevSibling) {
                  possibleDisplayElements.push(prevSibling);
                  const childInputs = prevSibling.querySelectorAll('input, span, div[class*="text"]');
                  possibleDisplayElements.push(...childInputs);
                }
                
                // 策略2：查找父元素中的所有可能显示文本的元素
                if (parent) {
                  const parentInputs = parent.querySelectorAll('input:not([type="hidden"]), span, div[class*="select"], div[class*="text"]');
                  possibleDisplayElements.push(...parentInputs);
                }
                
                console.log(`   📋 找到 ${possibleDisplayElements.length} 个可能的显示元素`);
                
                // 尝试更新这些元素
                let updated = false;
                for (let i = 0; i < possibleDisplayElements.length; i++) {
                  const elem = possibleDisplayElements[i];
                  
                  // 跳过原始的 select
                  if (elem === select) continue;
                  
                  console.log(`   → 检查元素[${i}]: ${elem.tagName}.${elem.className || '(no class)'}`);
                  
                  // 如果是 input，尝试更新它的 value 和 placeholder
                  if (elem.tagName === 'INPUT' && elem.type !== 'hidden') {
                    const oldValue = elem.value;
                    const oldPlaceholder = elem.placeholder;
                    
                    // 只更新那些看起来像是显示"国际区号"的输入框
                    if (oldValue === '国际区号' || oldValue === '' || oldPlaceholder === '国际区号') {
                      elem.value = optionText;
                      elem.setAttribute('value', optionText);
                      elem.dispatchEvent(new Event('input', { bubbles: true }));
                      elem.dispatchEvent(new Event('change', { bubbles: true }));
                      console.log(`   ✅ 已更新 input.value: "${oldValue}" → "${optionText}"`);
                      updated = true;
                    }
                  }
                  
                  // 如果是 span 或 div，尝试更新它的 textContent
                  if (elem.tagName === 'SPAN' || elem.tagName === 'DIV') {
                    const oldText = elem.textContent;
                    
                    // 只更新那些显示"国际区号"的元素
                    if (oldText.includes('国际区号') && oldText.length < 20) {
                      elem.textContent = optionText;
                      console.log(`   ✅ 已更新 ${elem.tagName}.textContent: "${oldText}" → "${optionText}"`);
                      updated = true;
                    }
                  }
                }
                
                if (updated) {
                  console.log(`   ✅ 已更新自定义 UI 显示`);
                } else {
                  console.log(`   ⚠️  未找到需要更新的显示元素，可能需要手动处理`);
                }
              }
              
              await this.sleep(300);
              
              // 验证设置结果
              const finalValue = select.value;
              const finalText = select.options[select.selectedIndex]?.text || '';
              console.log(`   📊 设置结果验证:`);
              console.log(`      select.value = "${finalValue}"`);
              console.log(`      显示文本 = "${finalText}"`);
              
              if (finalValue === optionValue) {
                console.log(`   ✅ <select> 设置成功！`);
              } else {
                console.log(`   ⚠️  select.value 不匹配，期望 "${optionValue}"，实际 "${finalValue}"`);
              }
              
              countryCodeFilled = true;
              filledCount++;
              optionFound = true;
              break;
            }
          }
          
          if (optionFound) {
            break;
          } else {
            console.log(`   ⚠️  未找到匹配的 option`);
            console.log(`   目标值: ${phoneCountryCode}, 请检查网站的选项格式`);
          }
        }
      }
      
      // 策略2：如果 <select> 没找到，尝试自动完成组件（Element UI）
      if (!countryCodeFilled) {
        console.log('   策略2：尝试自动完成组件...');
        const countryCodeFieldNames = ['国际区号', '区号', '国家代码', '国家区号', 'country code'];
        
        for (const fieldName of countryCodeFieldNames) {
          console.log(`   尝试匹配字段: "${fieldName}"`);
          countryCodeFilled = await this.fillAutoCompleteField(fieldName, phoneCountryCode);
          if (countryCodeFilled) {
            filledCount++;
            console.log(`✅ 已填写：国际区号（通过字段"${fieldName}"）`);
            break;
          }
        }
      }
      
      if (!countryCodeFilled) {
        console.log('⚠️  跳过：国际区号（未找到匹配的下拉框）');
      }
    } else {
      console.log('⚠️  跳过：国际区号（用户未设置）');
    }
    
    // 8. 填充联系电话（优先处理，因为type="tel"很明确）
    console.log('🔍 [8/12] 填充联系电话...');
    // 先尝试通过type="tel"查找（最可靠）
    let phoneInput = document.querySelector('input[type="tel"]');
    
    // 如果没找到，再通过label查找，但排除已填写的输入框
    if (!phoneInput) {
      // 注意：移除了"号码"关键词，避免与证件号码冲突
      phoneInput = this.findInputByLabel(['联系电话', '手机号码', '电话号码', '手机', '电话', 'phone', 'tel'], filledInputs);
    }
    
    if (phoneInput && personalInfo.phone) {
      // 验证是否已被填写过
      if (!filledInputs.has(phoneInput)) {
        console.log(`   找到电话输入框 (type="${phoneInput.type}")`);
        console.log(`   准备填写: ${personalInfo.phone}`);
        
        // 格式验证（7-11位数字）
        if (!/^\d{7,11}$/.test(personalInfo.phone)) {
          console.warn(`   ⚠️  电话号码格式可能异常: ${personalInfo.phone} (应为7-11位数字)`);
        }
        
        await this.fillField(phoneInput, personalInfo.phone);
        filledInputs.add(phoneInput);
        filledCount++;
        console.log('✅ 已填写：联系电话');
      } else {
        console.log('⚠️  跳过：该输入框已被填写');
      }
    } else {
      console.log('⚠️  跳过：联系电话（未找到输入框或数据为空）');
    }
    
    // 9. 填充证件号码（在电话之后，避免冲突）
    console.log('🔍 [9/12] 填充证件号码...');
    // 使用更精确的关键词，避免与电话号码冲突
    const idNumberFields = ['证件号码', '证件号', '身份证号码', '身份证号', '身份证', '护照号'];
    const idNumberInput = this.findInputByLabel(idNumberFields, filledInputs);
    
    if (idNumberInput && personalInfo.idNumber) {
      // 验证是否已被填写过
      if (!filledInputs.has(idNumberInput)) {
        console.log(`   找到证件号码输入框`);
        console.log(`   准备填写: ${personalInfo.idNumber}`);
        
        // 格式验证（15或18位数字）
        if (!/^\d{15}$|^\d{18}$/.test(personalInfo.idNumber)) {
          console.warn(`   ⚠️  身份证号格式可能异常: ${personalInfo.idNumber} (应为15或18位数字)`);
        }
        
        await this.fillField(idNumberInput, personalInfo.idNumber);
        filledInputs.add(idNumberInput);
        filledCount++;
        console.log('✅ 已填写：证件号码');
      } else {
        console.log('⚠️  跳过：该输入框已被填写');
      }
    } else {
      console.log('⚠️  跳过：证件号码（未找到输入框或数据为空）');
    }
    
    // 10. 填充当前学校所在地
    console.log('🔍 [10/12] 填充学校所在地...');
    const schoolLocationValue = education.location || education.country || '中国';
    const schoolLocationFilled = await this.fillAutoCompleteField('当前学校所在', schoolLocationValue);
    if (schoolLocationFilled) {
      filledCount++;
      console.log('✅ 已填写：学校所在地');
    }
    
    // 11. 填充期望面试地点
    console.log('🔍 [11/12] 填充期望面试地点...');
    const interviewLocationValue = personalInfo.city || personalInfo.targetLocation || '北京';
    const interviewLocationFilled = await this.fillAutoCompleteField('期望面试地点', interviewLocationValue);
    if (interviewLocationFilled) {
      filledCount++;
      console.log('✅ 已填写：期望面试地点');
    }
    
    // 12. 填充个人成就
    console.log('🔍 [12/12] 填充个人成就...');
    const achievementFields = ['个人成就', '成就', '荣誉'];
    const achievementInput = this.findInputByLabel(achievementFields, filledInputs);
    if (achievementInput && userData.skills) {
      const achievementText = `掌握技能：${userData.skills}`;
      await this.fillField(achievementInput, achievementText);
      filledInputs.add(achievementInput);
      filledCount++;
      console.log('✅ 已填写：个人成就');
    } else {
      console.log('⚠️  跳过：个人成就');
    }
    
    console.log('');
    console.log('=' .repeat(60));
    console.log('📊 华为表单填写总结');
    console.log('=' .repeat(60));
    console.log(`✅ 成功填写字段数: ${filledCount}`);
    console.log(`📝 需要检查的字段: 国家/地区、证件类型、国际区号、学校所在地、期望面试地点`);
    console.log(`💡 提示: 如果下拉框未自动选择，请手动补充`);
    console.log('=' .repeat(60));
    console.log('');
    
    return filledCount;
  }

  /**
   * 根据标签查找输入框
   * @param {Array} labelTexts 可能的标签文本数组
   * @param {Set} filledInputs 已填写的输入框集合（可选）
   * @returns {Element|null}
   */
  findInputByLabel(labelTexts, filledInputs = new Set()) {
    const allInputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], textarea');
    
    for (const input of allInputs) {
      // 跳过已经填写过的输入框
      if (filledInputs.has(input)) {
        continue;
      }
      
      const placeholder = (input.placeholder || '').toLowerCase();
      const label = this.findLabelForInput(input).toLowerCase();
      
      // 检查是否匹配任一标签文本
      for (const labelText of labelTexts) {
        const searchText = labelText.toLowerCase();
        if (placeholder.includes(searchText) || label.includes(searchText)) {
          return input;
        }
      }
    }
    
    return null;
  }

  /**
   * 填充自动完成/下拉选择字段（全新策略：先展开下拉列表，再选择）
   * @param {String} fieldName 字段名称
   * @param {String} value 要填充的值
   * @returns {Boolean} 是否成功填充
   */
  async fillAutoCompleteField(fieldName, value) {
    console.log(`🔍 [${fieldName}] 开始尝试填充，目标值: ${value}`);
    
    // 查找包含该字段名的输入框
    const allInputs = document.querySelectorAll('input[type="text"]');
    console.log(`   找到 ${allInputs.length} 个文本输入框`);
    
    for (const input of allInputs) {
      const placeholder = input.placeholder || '';
      const label = this.findLabelForInput(input);
      
      if (placeholder.includes(fieldName) || label.includes(fieldName)) {
        console.log(`✓ [${fieldName}] 找到匹配输入框`);
        console.log(`   placeholder: "${placeholder}"`);
        console.log(`   label: "${label}"`);
        
        // ====== 策略1：先展开下拉列表，再从列表中选择（推荐） ======
        console.log(`   📌 策略1：点击展开下拉列表`);
        
        const success = await this.trySelectFromDropdown(input, value, fieldName);
        if (success) {
          console.log(`   ✅ [${fieldName}] 策略1成功！`);
          return true;
        }
        
        // ====== 策略2：输入文字过滤，再从过滤后的列表中选择（备用） ======
        console.log(`   📌 策略2：输入文字过滤后选择`);
        
        const success2 = await this.trySelectWithFilter(input, value, fieldName);
        if (success2) {
          console.log(`   ✅ [${fieldName}] 策略2成功！`);
          return true;
        }
        
        console.log(`   ❌ [${fieldName}] 两种策略均失败`);
        return false;
      }
    }
    
    console.log(`✗ [${fieldName}] 未找到匹配的输入框`);
    return false;
  }
  
  /**
   * 策略1：MutationObserver实时监听（零焦点干扰）
   */
  async trySelectFromDropdown(input, value, fieldName) {
    return new Promise(async (resolve) => {
      console.log(`   📌 使用MutationObserver方案（增强调试版）`);
      console.log(`   🎯 目标值: "${value}"`);
      
      let resolved = false;
      let observer = null;
      let mutationCount = 0; // 计数器
      
      try {
        // 提取检测逻辑为函数，方便复用
        const checkForDropdownItems = () => {
          if (resolved) return false;
          
          console.log(`   🔍 执行下拉列表检测（详细模式）...`);
          
          // 字段值映射表（处理文本变体）
          const valueMapping = {
            // 证件类型映射
            '港澳通行证': ['港澳居民来往内地通行证', '港澳通行证'],
            '台湾通行证': ['台湾居民来往大陆通行证', '台湾通行证'],
            '身份证': ['身份证', '中华人民共和国居民身份证', '居民身份证'],
            '护照': ['护照', '中华人民共和国护照'],
            '军官证': ['军官证'],
            '社保': ['社保'],
            '其他': ['其他'],
            
            // 国家/地区映射
            '中国': ['中国', '中国大陆', '中华人民共和国'],
            '中国大陆': ['中国大陆', '中国', '中华人民共和国'],
            '中国香港': ['中国香港', '香港', '中国 香港'],
            '中国澳门': ['中国澳门', '澳门', '中国 澳门'],
            '中国台湾': ['中国台湾', '台湾', '中国 台湾'],
            '香港': ['中国香港', '香港', '中国 香港'],
            '澳门': ['中国澳门', '澳门', '中国 澳门'],
            '台湾': ['中国台湾', '台湾', '中国 台湾']
          };
          
          // 获取所有可能的匹配值
          const possibleValues = valueMapping[value] || [value];
          console.log(`   🎯 目标值: "${value}", 可能的匹配项:`, possibleValues);
          
          // 提示文本关键词黑名单（防止匹配到说明文字）
          const blacklistKeywords = [
            '提示', '请填写', '作为', '识别', '重要依据', '信息',
            '请注意', '说明', '注意事项', '填写说明', '温馨提示',
            '确保', '务必', '请确认', '请选择', '点击', '上传'
          ];
          
          // 检查是否为提示文本
          const isHintText = (text, tagName) => {
            // 1. 以数字列表开头（如"1、"、"2、"）
            if (text.match(/^\d+[、.]/)) return true;
            
            // 2. 包含黑名单关键词
            for (const keyword of blacklistKeywords) {
              if (text.includes(keyword)) return true;
            }
            
            // 3. 文本过长（超过30字符）且不是列表项标签
            if (text.length > 30 && !['LI', 'OPTION'].includes(tagName)) {
              return true;
            }
            
            // 4. 特定标签的长文本
            if (['P', 'DIV', 'SPAN'].includes(tagName) && text.length > 20) {
              return true;
            }
            
            return false;
          };
          
          // 智能匹配函数（更严格）
          const isMatch = (text, element) => {
            const cleanText = text.replace(/\s+/g, '');
            
            // 先检查是否为提示文本
            if (isHintText(text, element.tagName)) {
              return false;
            }
            
            // 1. 精确匹配（优先级最高）
            for (const val of possibleValues) {
              const cleanVal = val.replace(/\s+/g, '');
              if (cleanText === cleanVal || text === val) {
                return { type: 'exact', confidence: 100 };
              }
            }
            
            // 2. 文本长度相近的包含匹配（±5字符）
            for (const val of possibleValues) {
              const lengthDiff = Math.abs(text.length - val.length);
              if (lengthDiff <= 5) {
                if (text.includes(val) || val.includes(text)) {
                  return { type: 'contains', confidence: 80 };
                }
              }
            }
            
            // 3. 关键词匹配（至少2个关键词，且是列表项标签）
            if (['LI', 'OPTION', 'A'].includes(element.tagName)) {
              const keywords = value.match(/[\u4e00-\u9fa5]{2,}/g) || [];
              if (keywords.length >= 2) {
                const matchCount = keywords.filter(kw => text.includes(kw)).length;
                if (matchCount >= 2) {
                  return { type: 'keyword', confidence: 60 };
                }
              }
            }
            
            return false;
          };
          
          // 策略1：直接查找包含目标值的可见元素（最精确）
          console.log(`   💡 策略1：智能搜索可见元素（带过滤）`);
          const allElements = document.querySelectorAll('*');
          const matchingElements = [];
          
          for (const el of allElements) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              const text = el.textContent.trim();
              
              // 只看短文本（下拉选项通常很短）
              if (text.length > 0 && text.length <= 50) {
                const matchResult = isMatch(text, el);
                if (matchResult) {
                  matchingElements.push({
                    element: el,
                    text: text,
                    tagName: el.tagName,
                    className: el.className,
                    id: el.id,
                    parent: el.parentElement ? el.parentElement.tagName : 'none',
                    confidence: matchResult.confidence,
                    matchType: matchResult.type
                  });
                }
              }
            }
          }
          
          // 按置信度排序（高到低）
          matchingElements.sort((a, b) => b.confidence - a.confidence);
          
          if (matchingElements.length > 0) {
            console.log(`   ✅ 策略1成功！找到 ${matchingElements.length} 个匹配元素（已按置信度排序）:`);
            console.table(matchingElements.slice(0, 10).map(m => ({
              文本: m.text,
              标签: m.tagName,
              置信度: m.confidence + '%',
              类型: m.matchType,
              class: m.className.substring(0, 20)
            })));
            
            // 点击第一个匹配项
            const target = matchingElements[0];
            console.log(`   → 点击元素: <${target.tagName}> "${target.text}" (置信度:${target.confidence}%)`);
            target.element.click();
            
            // 多次验证结果（Vue需要时间更新）
            const verifyClickSuccess = async () => {
              console.log(`   ⏳ 开始多次验证（最多5次，每次300ms）...`);
              
              for (let i = 1; i <= 5; i++) {
                await this.sleep(300);
                const currentValue = input.value.trim();
                console.log(`   第${i}次验证 - 输入框值: "${currentValue}"`);
                
                // 扩展验证：检查是否匹配任何可能的值
                let isSuccess = false;
                
                if (currentValue) {
                  // 1. 匹配原始值
                  if (currentValue.includes(value) || value.includes(currentValue)) {
                    isSuccess = true;
                  }
                  
                  // 2. 匹配映射表中的任何值
                  for (const possibleValue of possibleValues) {
                    if (currentValue.includes(possibleValue) || possibleValue.includes(currentValue)) {
                      isSuccess = true;
                      break;
                    }
                  }
                  
                  // 3. 匹配点击的元素文本
                  if (currentValue.includes(target.text) || target.text.includes(currentValue)) {
                    isSuccess = true;
                  }
                }
                
                if (isSuccess) {
                  console.log(`   ✅ 第${i}次验证成功！策略1完全成功！`);
                  resolved = true;
                  if (observer) observer.disconnect();
                  resolve(true);
                  return;
                }
              }
              
              // 5次验证都失败
              console.log(`   ⚠️  5次验证均失败，点击可能无效`);
              console.log(`   → 尝试点击其他匹配项...`);
              
              // 尝试点击第二个匹配项
              if (matchingElements.length > 1) {
                const secondTarget = matchingElements[1];
                console.log(`   → 点击第2个匹配项: <${secondTarget.tagName}> "${secondTarget.text}"`);
                secondTarget.element.click();
                
                // 再验证一次
                await this.sleep(500);
                const finalValue = input.value.trim();
                if (finalValue && possibleValues.some(v => finalValue.includes(v) || v.includes(finalValue))) {
                  console.log(`   ✅ 第2个匹配项成功！`);
                  resolved = true;
                  if (observer) observer.disconnect();
                  resolve(true);
                  return;
                }
              }
              
              // 全部失败，不resolve，让它继续尝试或超时
              console.log(`   ⚠️  策略1所有尝试均失败，等待Observer或超时`);
            };
            
            verifyClickSuccess();
            return true;
          }
          
          console.log(`   ⚠️  策略1未找到精确匹配`);
          
          // 策略2：使用选择器查找（兼容模式）
          console.log(`   💡 策略2：使用选择器查找下拉列表`);
          
          const dropdownSelectors = [
            '.el-select-dropdown__item',
            'li[role="option"]',
            'div[role="option"]',
            'li',
            'div[class*="item"]',
          ];
          
          let allVisibleItems = [];
          
          for (const selector of dropdownSelectors) {
            const items = document.querySelectorAll(selector);
            console.log(`   → 选择器 "${selector}" 找到 ${items.length} 个元素`);
            
            for (const item of items) {
              const rect = item.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0) {
                const text = item.textContent.trim();
                
                // ⭐ 关键过滤：排除明显的非下拉选项
                // 1. 文本太长（超过50字符）
                if (text.length > 50) continue;
                // 2. 包含多个换行或表单标题关键词
                if (text.includes('基本资料') || 
                    text.includes('教育背景') || 
                    text.includes('工作经历') ||
                    text.includes('提示：') ||
                    text.match(/\n.*\n/)) {
                  continue;
                }
                
                if (text.length > 0) {
                  allVisibleItems.push({ 
                    element: item, 
                    text: text,
                    tagName: item.tagName,
                    className: item.className,
                    selector: selector 
                  });
                }
              }
            }
          }
          
          // 去重
          const uniqueTexts = new Set();
          allVisibleItems = allVisibleItems.filter(item => {
            if (uniqueTexts.has(item.text)) return false;
            uniqueTexts.add(item.text);
            return true;
          });
          
          console.log(`   📊 策略2找到 ${allVisibleItems.length} 个候选项`);
          
          // 输出详细信息（前10个）
          if (allVisibleItems.length > 0) {
            console.log(`   📋 候选项详细信息（前10个）:`);
            console.table(allVisibleItems.slice(0, 10).map(i => ({
              文本: i.text.substring(0, 20),
              长度: i.text.length,
              标签: i.tagName,
              class: i.className.substring(0, 30)
            })));
          }
          
          // 尝试匹配
          for (const item of allVisibleItems) {
            const cleanValue = value.replace(/\s+/g, '');
            const cleanText = item.text.replace(/\s+/g, '');
            
            if (cleanText.includes(cleanValue) || cleanValue.includes(cleanText)) {
              console.log(`   ✅ 策略2找到匹配项: "${item.text}"`);
              resolved = true;
              if (observer) observer.disconnect();
              
              item.element.click();
              
              setTimeout(() => {
                const finalValue = input.value.trim();
                if (finalValue && (finalValue.includes(value) || value.includes(finalValue))) {
                  console.log(`   ✅ 策略2成功！`);
                  resolve(true);
                } else {
                  console.log(`   ⚠️  点击后值未更新`);
                  resolve(false);
                }
              }, 500);
              
              return true;
            }
          }
          
          console.log(`   ❌ 策略2也未找到匹配项！目标值: "${value}"`);
          return false;
        };
        
        // 步骤1：设置MutationObserver（在打开下拉列表之前）
        console.log(`   1️⃣ 设置MutationObserver监听（childList + attributes）`);
        
        observer = new MutationObserver((mutations) => {
          mutationCount++;
          console.log(`   🔔 MutationObserver触发第 ${mutationCount} 次`);
          checkForDropdownItems();
        });
        
        // 开始监听（同时监听DOM变化和属性变化）
        observer.observe(document.body, {
          childList: true,      // 监听子节点添加/删除
          subtree: true,        // 监听所有后代节点
          attributes: true,     // ⭐ 监听属性变化（关键！）
          attributeFilter: ['class', 'style'], // 只监听class和style
          characterData: false
        });
        
        console.log(`   ✓ MutationObserver已启动（监听DOM和属性变化）`);
        
        // 步骤2：点击输入框触发下拉列表
        console.log(`   2️⃣ 点击输入框触发下拉列表`);
        input.focus();
        await this.sleep(100);
        input.click();
        
        console.log(`   3️⃣ 开始多次主动检测...`);
        
        // 第1次检测（300ms后）
        await this.sleep(300);
        console.log(`   → 第1次主动检测（300ms后）`);
        if (checkForDropdownItems()) return;
        
        // 第2次检测（600ms后）
        await this.sleep(300);
        console.log(`   → 第2次主动检测（600ms后）`);
        if (checkForDropdownItems()) return;
        
        // 第3次检测（1000ms后）
        await this.sleep(400);
        console.log(`   → 第3次主动检测（1000ms后）`);
        if (checkForDropdownItems()) return;
        
        // 最终统计
        console.log(`   📈 MutationObserver总共触发了 ${mutationCount} 次`);
        
        // 设置3秒超时保护（优化后的超时时间）
        setTimeout(() => {
          if (!resolved) {
            console.log(`   ⚠️  3秒超时，未检测到下拉列表，将使用策略2`);
            console.log(`   📈 最终统计: MutationObserver触发了 ${mutationCount} 次`);
            if (observer) observer.disconnect();
            resolve(false);
          }
        }, 3000);
        
      } catch (error) {
        console.error(`   ❌ MutationObserver方案执行出错:`, error);
        if (observer) observer.disconnect();
        resolve(false);
      }
    });
  }
  
  /**
   * 策略2：Tab键方案（备用）
   */
  async trySelectWithFilter(input, value, fieldName) {
    try {
      console.log(`   📌 使用Tab键方案（备用）`);
      
      // 步骤1：输入文字
      console.log(`   1️⃣ 输入文字: ${value}`);
      input.value = '';
      input.focus();
      await this.sleep(100);
      
      for (let char of value) {
        input.value += char;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await this.sleep(50);
      }
      
      console.log(`   ✓ 输入完成: "${input.value}"`);
      await this.sleep(300);
      
      // 步骤2：按Tab键确认
      console.log(`   2️⃣ 按Tab键确认`);
      input.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Tab',
        keyCode: 9,
        which: 9,
        bubbles: true,
        cancelable: true
      }));
      await this.sleep(300);
      
      // 步骤3：验证
      console.log(`   3️⃣ 验证结果...`);
      for (let i = 1; i <= 3; i++) {
        await this.sleep(300);
        const finalValue = input.value.trim();
        console.log(`   第${i}次验证 - 输入框值: "${finalValue}"`);
        
        if (finalValue && finalValue.length > 0) {
          console.log(`   ✅ Tab键方案成功！`);
          return true;
        }
      }
      
      console.log(`   ⚠️  Tab键方案未生效`);
      return false;
      
    } catch (error) {
      console.error(`   ❌ 策略2执行出错:`, error);
      return false;
    }
  }

  /**
   * 查找输入框对应的标签文本
   * @param {Element} input 输入框元素
   * @returns {String} 标签文本
   */
  findLabelForInput(input) {
    if (!input) return '';
    
    // 方法1：查找 label[for="id"]
    if (input.id) {
      const label = document.querySelector(`label[for="${input.id}"]`);
      if (label) return label.textContent.trim();
    }
    
    // 方法2：查找父级 label
    const parentLabel = input.closest('label');
    if (parentLabel) return parentLabel.textContent.trim();
    
    // 方法3：查找前面的兄弟元素（label/span/div）
    let prev = input.previousElementSibling;
    let attempts = 0;
    while (prev && attempts < 5) {
      if (prev.tagName === 'LABEL' || prev.tagName === 'SPAN' || prev.tagName === 'DIV') {
        const text = prev.textContent.trim();
        if (text && text.length < 50) { // 避免获取过长的文本
          return text;
        }
      }
      prev = prev.previousElementSibling;
      attempts++;
    }
    
    // 方法4：查找父级容器中的标签
    const container = input.closest('.form-group, .form-item, [class*="field"], [class*="control"]');
    if (container) {
      const labelEl = container.querySelector('label, span[class*="label"], div[class*="label"]');
      if (labelEl) {
        const text = labelEl.textContent.trim();
        if (text && text.length < 50) {
          return text;
        }
      }
    }
    
    // 方法5：查找同级前面的元素
    const parent = input.parentElement;
    if (parent) {
      const firstChild = parent.firstElementChild;
      if (firstChild && firstChild !== input) {
        const text = firstChild.textContent.trim();
        if (text && text.length < 50) {
          return text;
        }
      }
    }
    
    return '';
  }

  /**
   * 生成元素的唯一选择器
   * @param {Element} element 
   * @returns {String}
   */
  generateUniqueSelector(element) {
    if (!element) return '';
    
    if (element.id) return `#${element.id}`;
    if (element.name) return `[name="${element.name}"]`;
    if (element.placeholder) return `[placeholder="${element.placeholder.substring(0, 20)}"]`;
    
    // 生成CSS路径
    const path = [];
    let current = element;
    let depth = 0;
    
    while (current && current !== document.body && depth < 5) {
      let selector = current.tagName.toLowerCase();
      
      if (current.id) {
        selector = `#${current.id}`;
        path.unshift(selector);
        break;
      }
      
      if (current.className && typeof current.className === 'string') {
        const classes = current.className.split(' ').filter(c => c && c.length < 20);
        if (classes.length > 0) {
          selector += `.${classes[0]}`;
        }
      }
      
      path.unshift(selector);
      current = current.parentElement;
      depth++;
    }
    
    return path.join(' > ');
  }

  /**
   * 调试模式：显示页面所有表单字段
   */
  debugShowAllFields() {
    console.log('🔍 ========== 页面表单字段分析 ==========');
    
    const allInputs = document.querySelectorAll('input, select, textarea');
    const fieldInfo = [];
    
    allInputs.forEach((input, index) => {
      // 跳过隐藏字段
      if (input.type === 'hidden' || input.type === 'submit' || input.type === 'button') {
        return;
      }
      
      const info = {
        '序号': index + 1,
        '类型': input.type || input.tagName.toLowerCase(),
        'name': input.name || '-',
        'id': input.id || '-',
        'placeholder': input.placeholder || '-',
        '当前值': input.value || '-',
        '标签': this.findLabelForInput(input) || '-',
        '选择器': this.generateUniqueSelector(input)
      };
      
      fieldInfo.push(info);
      
      // 高亮显示字段
      const originalOutline = input.style.outline;
      const originalOutlineOffset = input.style.outlineOffset;
      
      input.style.outline = '3px solid #ff6b6b';
      input.style.outlineOffset = '2px';
      
      // 3秒后移除高亮
      setTimeout(() => {
        input.style.outline = originalOutline;
        input.style.outlineOffset = originalOutlineOffset;
      }, 3000);
    });
    
    console.table(fieldInfo);
    console.log('🔍 ========== 分析完成 ==========');
    
    // 显示通知
    this.showNotification(
      `🔍 找到 ${fieldInfo.length} 个表单字段\n请打开控制台(F12)查看详细信息`, 
      'info'
    );
    
    return fieldInfo;
  }
}

// 等待页面加载完成
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new SimpleContentScript();
  });
} else {
  new SimpleContentScript();
}