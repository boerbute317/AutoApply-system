class FormDetector {
  constructor() {
    this.fieldMappings = this.initializeFieldMappings();
    this.siteAdapters = this.initializeSiteAdapters();
  }

  // 初始化字段映射规则
  initializeFieldMappings() {
    return {
      // 姓名相关
      fullName: [
        'name', 'fullname', 'full-name', 'full_name', 'username',
        '姓名', '全名', 'candidate-name', 'applicant-name'
      ],
      firstName: [
        'firstname', 'first-name', 'first_name', 'fname',
        '名', '名字', 'given-name'
      ],
      lastName: [
        'lastname', 'last-name', 'last_name', 'lname', 'surname',
        '姓', '姓氏', 'family-name'
      ],
      
      // 联系方式
      email: [
        'email', 'mail', 'e-mail', 'email-address', 'emailaddress',
        '邮箱', '电子邮箱', '邮件地址'
      ],
      phone: [
        'phone', 'telephone', 'mobile', 'cell', 'tel', 'phonenumber',
        '电话', '手机', '联系电话', '手机号码', '电话号码'
      ],
      
      // 地址信息
      address: [
        'address', 'street', 'location', 'residence',
        '地址', '住址', '居住地址', '联系地址'
      ],
      city: ['city', '城市', '所在城市'],
      state: ['state', 'province', '省份', '省', '州'],
      zipCode: ['zip', 'zipcode', 'postal', 'postcode', '邮编'],
      country: ['country', '国家', '国籍'],
      
      // 社交媒体
      linkedin: ['linkedin', 'linkedin-url', 'linkedin-profile'],
      github: ['github', 'github-url', 'github-profile'],
      portfolio: ['portfolio', 'website', 'personal-website', '个人网站'],
      
      // 求职相关
      position: ['position', 'job-title', 'role', '职位', '岗位'],
      salary: ['salary', 'expected-salary', 'wage', '期望薪资', '薪资要求'],
      startDate: ['start-date', 'available-date', '入职时间', '到岗时间'],
      
      // 教育背景
      school: ['school', 'university', 'college', 'education', '学校', '大学'],
      degree: ['degree', 'education-level', '学历', '学位'],
      major: ['major', 'field', 'study', '专业', '专业领域'],
      
      // 工作经验
      company: ['company', 'employer', 'organization', '公司', '雇主'],
      jobTitle: ['job-title', 'title', 'role', 'position', '职位', '岗位'],
      
      // 其他
      coverLetter: ['cover-letter', 'message', 'note', '求职信', '自我介绍'],
      resume: ['resume', 'cv', 'upload', '简历', '简历上传']
    };
  }

  // 初始化网站适配器
  initializeSiteAdapters() {
    return {
      'linkedin.com': {
        formSelectors: [
          'form[data-job-application-form]',
          '.jobs-easy-apply-form',
          '.application-form'
        ],
        skipFields: ['csrf_token', 'authenticity_token']
      },
      'zhaopin.com': {
        formSelectors: [
          '.apply-form',
          '.resume-form',
          'form[name="applyForm"]'
        ]
      },
      '51job.com': {
        formSelectors: [
          '.apply-dialog form',
          '.resume-apply-form'
        ]
      },
      'boss.com': {
        formSelectors: [
          '.apply-form',
          '.chat-form'
        ]
      }
    };
  }

  // 检测页面中的表单
  detectForms() {
    const forms = [];
    const hostname = window.location.hostname;
    
    // 获取当前网站的适配器
    const adapter = this.getSiteAdapter(hostname);
    
    // 使用适配器指定的选择器或通用选择器
    const selectors = adapter?.formSelectors || ['form'];
    
    selectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(form => {
        const detectedForm = this.analyzeForm(form, adapter);
        if (detectedForm.fields.length > 0) {
          forms.push(detectedForm);
        }
      });
    });
    
    return forms;
  }

  // 分析单个表单
  analyzeForm(formElement, adapter) {
    const fields = [];
    
    // 查找所有输入元素
    const inputs = formElement.querySelectorAll(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select'
    );
    
    inputs.forEach(input => {
      // 跳过适配器指定的字段
      if (adapter?.skipFields?.some(skip => 
        input.name?.includes(skip) || input.id?.includes(skip)
      )) {
        return;
      }
      
      const fieldInfo = this.analyzeField(input);
      if (fieldInfo) {
        fields.push(fieldInfo);
      }
    });
    
    return {
      element: formElement,
      fields: fields,
      formId: formElement.id || this.generateFormId(),
      action: formElement.action || window.location.href,
      method: formElement.method || 'POST'
    };
  }

  // 分析单个字段
  analyzeField(element) {
    const fieldType = this.identifyFieldType(element);
    
    if (!fieldType) return null;
    
    return {
      element: element,
      type: fieldType,
      name: element.name || element.id,
      id: element.id,
      selector: this.generateSelector(element),
      required: element.required || element.hasAttribute('required'),
      placeholder: element.placeholder,
      value: element.value,
      inputType: element.type,
      tagName: element.tagName.toLowerCase()
    };
  }

  // 识别字段类型
  identifyFieldType(element) {
    const identifiers = [
      element.name?.toLowerCase() || '',
      element.id?.toLowerCase() || '',
      element.placeholder?.toLowerCase() || '',
      element.className?.toLowerCase() || '',
      this.findAssociatedLabel(element)?.toLowerCase() || ''
    ];
    
    // 特殊处理文件上传
    if (element.type === 'file') {
      if (this.matchesAnyPattern(identifiers, this.fieldMappings.resume)) {
        return 'resume';
      }
      return 'file';
    }
    
    // 特殊处理邮箱类型
    if (element.type === 'email') {
      return 'email';
    }
    
    // 特殊处理电话类型
    if (element.type === 'tel') {
      return 'phone';
    }
    
    // 遍历所有字段映射
    for (const [fieldType, patterns] of Object.entries(this.fieldMappings)) {
      if (this.matchesAnyPattern(identifiers, patterns)) {
        return fieldType;
      }
    }
    
    return null;
  }

  // 检查是否匹配任何模式
  matchesAnyPattern(identifiers, patterns) {
    return identifiers.some(identifier => 
      patterns.some(pattern => 
        identifier.includes(pattern) || 
        this.fuzzyMatch(identifier, pattern)
      )
    );
  }

  // 模糊匹配
  fuzzyMatch(text, pattern) {
    // 简单的模糊匹配，可以根据需要改进
    const similarity = this.calculateSimilarity(text, pattern);
    return similarity > 0.8;
  }

  // 计算相似度
  calculateSimilarity(str1, str2) {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  // 计算编辑距离
  levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  // 查找关联的标签
  findAssociatedLabel(element) {
    // 通过for属性查找
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent.trim();
    }
    
    // 查找父级label
    const parentLabel = element.closest('label');
    if (parentLabel) return parentLabel.textContent.trim();
    
    // 查找前面的标签
    const prevElement = element.previousElementSibling;
    if (prevElement && prevElement.tagName === 'LABEL') {
      return prevElement.textContent.trim();
    }
    
    return '';
  }

  // 生成元素选择器
  generateSelector(element) {
    if (element.id) {
      return `#${element.id}`;
    }
    
    if (element.name) {
      return `[name="${element.name}"]`;
    }
    
    // 生成基于层级的选择器
    const path = [];
    let current = element;
    
    while (current && current !== document.body) {
      let selector = current.tagName.toLowerCase();
      
      if (current.className) {
        selector += '.' + current.className.split(' ').join('.');
      }
      
      path.unshift(selector);
      current = current.parentElement;
    }
    
    return path.join(' > ');
  }

  // 获取网站适配器
  getSiteAdapter(hostname) {
    for (const [site, adapter] of Object.entries(this.siteAdapters)) {
      if (hostname.includes(site)) {
        return adapter;
      }
    }
    return null;
  }

  // 生成表单ID
  generateFormId() {
    return 'form_' + Date.now().toString(36);
  }

  // 检查表单是否为求职申请表单
  isJobApplicationForm(form) {
    const formText = form.textContent.toLowerCase();
    const jobKeywords = [
      'apply', 'application', '申请', '投递', '简历',
      'resume', 'cv', 'job', 'position', '职位'
    ];
    
    return jobKeywords.some(keyword => formText.includes(keyword));
  }
}

// 创建全局实例
window.FormDetector = FormDetector;
