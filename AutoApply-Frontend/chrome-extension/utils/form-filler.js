class FormFiller {
  constructor() {
    this.storageManager = new StorageManager();
    this.userData = null;
    this.settings = null;
  }

  // 初始化，加载用户数据和设置
  async init() {
    this.userData = await this.storageManager.getUserData();
    this.settings = await this.storageManager.getSettings();
  }

  // 填写表单
  async fillForms(detectedForms) {
    if (!this.userData) {
      await this.init();
    }

    const results = [];
    
    for (const form of detectedForms) {
      try {
        const result = await this.fillSingleForm(form);
        results.push(result);
        
        // 表单间延迟
        if (detectedForms.length > 1) {
          await this.sleep(1000);
        }
      } catch (error) {
        console.error('填写表单失败:', error);
        results.push({
          formId: form.formId,
          success: false,
          error: error.message
        });
      }
    }
    
    return results;
  }

  // 填写单个表单
  async fillSingleForm(form) {
    const filledFields = [];
    const failedFields = [];
    
    for (const field of form.fields) {
      try {
        const success = await this.fillField(field);
        
        if (success) {
          filledFields.push({
            type: field.type,
            name: field.name,
            value: this.getValueForField(field.type)
          });
        } else {
          failedFields.push({
            type: field.type,
            name: field.name,
            reason: 'No matching data'
          });
        }
        
        // 字段间延迟
        await this.sleep(this.settings.autoFillDelay || 300);
        
      } catch (error) {
        console.error(`填写字段失败 (${field.type}):`, error);
        failedFields.push({
          type: field.type,
          name: field.name,
          reason: error.message
        });
      }
    }
    
    return {
      formId: form.formId,
      success: failedFields.length === 0,
      filledFields: filledFields,
      failedFields: failedFields,
      totalFields: form.fields.length
    };
  }

  // 填写单个字段
  async fillField(field) {
    const value = this.getValueForField(field.type);
    
    if (!value && value !== 0) {
      return false;
    }
    
    const element = field.element;
    
    // 确保元素可见和可编辑
    if (!this.isElementInteractable(element)) {
      console.warn(`元素不可交互: ${field.selector}`);
      return false;
    }
    
    // 根据元素类型选择填写方法
    switch (element.tagName.toLowerCase()) {
      case 'input':
        return await this.fillInputField(element, value, field);
      case 'textarea':
        return await this.fillTextareaField(element, value);
      case 'select':
        return await this.fillSelectField(element, value);
      default:
        console.warn(`不支持的元素类型: ${element.tagName}`);
        return false;
    }
  }

  // 填写input字段
  async fillInputField(element, value, field) {
    // 处理文件上传
    if (element.type === 'file') {
      return this.handleFileUpload(element, field);
    }
    
    // 处理复选框和单选框
    if (element.type === 'checkbox' || element.type === 'radio') {
      return this.handleCheckableInput(element, value);
    }
    
    // 普通文本输入
    return await this.fillTextInput(element, value.toString());
  }

  // 填写文本输入框
  async fillTextInput(element, value) {
    try {
      // 聚焦元素
      this.focusElement(element);
      await this.sleep(100);
      
      // 清空现有内容
      element.value = '';
      element.dispatchEvent(new Event('input', { bubbles: true }));
      
      // 模拟逐字符输入
      if (this.settings.debugMode) {
        await this.simulateTyping(element, value);
      } else {
        element.value = value;
      }
      
      // 触发事件
      this.triggerInputEvents(element);
      
      return true;
    } catch (error) {
      console.error('填写文本输入框失败:', error);
      return false;
    }
  }

  // 模拟打字
  async simulateTyping(element, text) {
    for (let i = 0; i < text.length; i++) {
      element.value += text[i];
      
      // 触发input事件
      element.dispatchEvent(new Event('input', { bubbles: true }));
      
      // 随机延迟模拟人工输入
      await this.sleep(Math.random() * 100 + 50);
    }
  }

  // 填写textarea
  async fillTextareaField(element, value) {
    return await this.fillTextInput(element, value.toString());
  }

  // 填写select下拉框
  async fillSelectField(element, value) {
    try {
      const options = Array.from(element.options);
      
      // 尝试精确匹配
      let matchedOption = options.find(option => 
        option.value === value || option.textContent.trim() === value
      );
      
      // 尝试模糊匹配
      if (!matchedOption) {
        matchedOption = options.find(option => 
          option.textContent.toLowerCase().includes(value.toLowerCase()) ||
          value.toLowerCase().includes(option.textContent.toLowerCase().trim())
        );
      }
      
      if (matchedOption) {
        element.selectedIndex = matchedOption.index;
        this.triggerInputEvents(element);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('填写下拉框失败:', error);
      return false;
    }
  }

  // 处理可选择输入框（复选框、单选框）
  handleCheckableInput(element, value) {
    try {
      const shouldCheck = this.shouldCheckInput(element, value);
      
      if (element.checked !== shouldCheck) {
        element.checked = shouldCheck;
        this.triggerInputEvents(element);
      }
      
      return true;
    } catch (error) {
      console.error('处理可选择输入框失败:', error);
      return false;
    }
  }

  // 判断是否应该选中
  shouldCheckInput(element, value) {
    if (typeof value === 'boolean') {
      return value;
    }
    
    const labelText = this.findLabelText(element).toLowerCase();
    const valueStr = value.toString().toLowerCase();
    
    // 简单的匹配逻辑
    return labelText.includes(valueStr) || valueStr.includes(labelText);
  }

  // 处理文件上传
  handleFileUpload(element, field) {
    // 文件上传需要用户手动操作，这里只能提示
    console.log(`检测到文件上传字段: ${field.type}`);
    
    // 可以在这里添加提示用户上传文件的逻辑
    this.showFileUploadNotification(field);
    
    return false; // 返回false表示需要用户手动操作
  }

  // 显示文件上传提示
  showFileUploadNotification(field) {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ff9800;
      color: white;
      padding: 10px 15px;
      border-radius: 5px;
      z-index: 10000;
      font-size: 14px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    `;
    notification.textContent = `请手动上传${field.type === 'resume' ? '简历' : '文件'}`;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }

  // 根据字段类型获取对应的值
  getValueForField(fieldType) {
    const mapping = {
      // 个人信息
      fullName: this.userData.personalInfo.fullName || 
                `${this.userData.personalInfo.firstName} ${this.userData.personalInfo.lastName}`.trim(),
      firstName: this.userData.personalInfo.firstName,
      lastName: this.userData.personalInfo.lastName,
      email: this.userData.personalInfo.email,
      phone: this.userData.personalInfo.phone,
      
      // 地址信息
      address: this.userData.personalInfo.address,
      city: this.userData.personalInfo.city,
      state: this.userData.personalInfo.state,
      zipCode: this.userData.personalInfo.zipCode,
      country: this.userData.personalInfo.country,
      
      // 社交媒体
      linkedin: this.userData.personalInfo.linkedin,
      github: this.userData.personalInfo.github,
      portfolio: this.userData.personalInfo.portfolio,
      
      // 教育背景（取最新的）
      school: this.userData.education[0]?.school || '',
      degree: this.userData.education[0]?.degree || '',
      major: this.userData.education[0]?.major || '',
      
      // 工作经验（取最新的）
      company: this.userData.experience[0]?.company || '',
      jobTitle: this.userData.experience[0]?.position || '',
      
      // 其他
      coverLetter: this.generateCoverLetter(),
      skills: this.userData.skills.join(', ')
    };
    
    return mapping[fieldType] || '';
  }

  // 生成求职信
  generateCoverLetter() {
    if (!this.userData.experience.length) {
      return '我对这个职位很感兴趣，希望能有机会为贵公司贡献我的技能和经验。';
    }
    
    const latestExp = this.userData.experience[0];
    return `我在${latestExp.company}担任${latestExp.position}，具有丰富的相关经验。我对这个职位很感兴趣，相信我的技能能为贵公司创造价值。`;
  }

  // 检查元素是否可交互
  isElementInteractable(element) {
    if (!element || element.disabled || element.readOnly) {
      return false;
    }
    
    const style = window.getComputedStyle(element);
    
    if (style.display === 'none' || 
        style.visibility === 'hidden' || 
        style.opacity === '0') {
      return false;
    }
    
    return true;
  }

  // 聚焦元素
  focusElement(element) {
    element.focus();
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // 触发输入事件
  triggerInputEvents(element) {
    const events = [
      new Event('input', { bubbles: true }),
      new Event('change', { bubbles: true }),
      new Event('blur', { bubbles: true })
    ];
    
    events.forEach(event => {
      element.dispatchEvent(event);
    });
  }

  // 查找标签文本
  findLabelText(element) {
    // 查找关联标签
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent.trim();
    }
    
    // 查找父级标签
    const parentLabel = element.closest('label');
    if (parentLabel) return parentLabel.textContent.trim();
    
    return '';
  }

  // 延迟函数
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 记录填写结果
  async logFillResult(results) {
    const summary = {
      timestamp: Date.now(),
      url: window.location.href,
      hostname: window.location.hostname,
      totalForms: results.length,
      successfulForms: results.filter(r => r.success).length,
      totalFields: results.reduce((sum, r) => sum + r.totalFields, 0),
      filledFields: results.reduce((sum, r) => sum + r.filledFields.length, 0)
    };
    
    // 保存到申请历史
    await this.storageManager.saveApplicationHistory({
      type: 'auto_fill',
      summary: summary,
      details: results
    });
    
    return summary;
  }
}

// 创建全局实例
window.FormFiller = FormFiller;
