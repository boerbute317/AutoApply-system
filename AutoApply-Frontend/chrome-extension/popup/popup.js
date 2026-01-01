class PopupController {
  constructor() {
    this.currentTab = null;
    this.init();
  }

  async init() {
    await this.getCurrentTab();
    await this.loadToggleState();
    this.initEventListeners();
    this.checkPageStatus();
    this.loadUserStats();
  }

  async getCurrentTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    this.currentTab = tab;
  }

  initEventListeners() {
    // 一键填写按钮
    document.getElementById('autoFillBtn').addEventListener('click', () => {
      this.handleAutoFill();
    });

    // 分析职位按钮
    document.getElementById('analyzeJobBtn').addEventListener('click', () => {
      this.handleJobAnalysis();
    });

    // 编辑资料按钮
    document.getElementById('editProfileBtn').addEventListener('click', () => {
      this.openProfileEditor();
    });

    // 查看历史按钮
    document.getElementById('viewHistoryBtn').addEventListener('click', () => {
      this.openHistory();
    });

    // 设置按钮
    document.getElementById('settingsBtn').addEventListener('click', () => {
      this.openSettings();
    });

    // 开关事件监听
    document.getElementById('autoFillToggle').addEventListener('change', (e) => {
      this.handleToggleChange(e.target.checked);
    });
  }

  async loadToggleState() {
    try {
      const result = await chrome.storage.local.get(['autoFillEnabled']);
      const enabled = result.autoFillEnabled !== false;
      document.getElementById('autoFillToggle').checked = enabled;
    } catch (error) {
      console.error('加载开关状态失败:', error);
    }
  }

  async handleToggleChange(enabled) {
    try {
      await chrome.storage.local.set({ autoFillEnabled: enabled });
      this.showMessage(enabled ? '✅ 已启用自动填写' : '❌ 已关闭自动填写', 'info');
      
      const tabs = await chrome.tabs.query({});
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'toggleAutoFill',
          enabled: enabled
        }).catch(() => {});
      });
    } catch (error) {
      console.error('保存开关状态失败:', error);
    }
  }

  async checkPageStatus() {
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.getElementById('statusText');
    const autoFillBtn = document.getElementById('autoFillBtn');

    try {
      // 不再判断页面类型，始终启用填写功能
      statusDot.className = 'status-dot active';
      statusText.textContent = '就绪，可以填写表单';
      autoFillBtn.disabled = false;

    } catch (error) {
      console.error('检查页面状态失败:', error);
      statusDot.className = 'status-dot active';
      statusText.textContent = '就绪，可以填写表单';
      autoFillBtn.disabled = false;
    }
  }

  isJobRecruitmentSite(url) {
    const jobSites = [
      'linkedin.com',
      'zhaopin.com',
      '51job.com',
      'boss.com',
      'lagou.com',
      'liepin.com'
    ];
    
    return jobSites.some(site => url.includes(site));
  }

  async handleAutoFill() {
    this.showMessage('开始自动填写...', 'info');
    
    try {
      // 🆕 启用AI增强模式：同时分析简历和手动填写的数据
      chrome.tabs.sendMessage(this.currentTab.id, {
        action: 'startAutoFill',
        useAIEnhancement: true  // 🎯 标志：使用AI综合分析
      }, (response) => {
        if (response && response.success) {
          this.showMessage('表单填写完成！', 'success');
          this.updateStats('applications', 1);
        } else {
          this.showMessage(response?.message || '填写失败，请检查表单', 'error');
        }
      });
    } catch (error) {
      console.error('自动填写失败:', error);
      this.showMessage('填写失败，请重试', 'error');
    }
  }

  async handleJobAnalysis() {
    this.showMessage('正在分析职位...', 'info');
    
    try {
      chrome.tabs.sendMessage(this.currentTab.id, {
        action: 'analyzeJob'
      }, (response) => {
        if (response && response.success) {
          this.displayJobAnalysis(response.analysis);
        } else {
          this.showMessage('分析失败，请确保页面包含职位描述', 'error');
        }
      });
    } catch (error) {
      console.error('职位分析失败:', error);
      this.showMessage('分析失败，请重试', 'error');
    }
  }

  displayJobAnalysis(analysis) {
    // 这里可以显示分析结果，或者打开新页面
    chrome.tabs.create({
      url: chrome.runtime.getURL('options/analysis-result.html')
    });
    
    // 保存分析结果到storage
    chrome.storage.local.set({ 
      'lastAnalysis': analysis,
      'analysisTimestamp': Date.now()
    });
  }

  openProfileEditor() {
    chrome.runtime.openOptionsPage();
  }

  openHistory() {
    chrome.tabs.create({
      url: chrome.runtime.getURL('options/history.html')
    });
  }

  openSettings() {
    chrome.runtime.openOptionsPage();
  }

  async loadUserStats() {
    try {
      const result = await chrome.storage.local.get(['userStats']);
      const stats = result.userStats || { applications: 0, successRate: 0 };
      
      // 这里可以更新UI显示统计信息
      console.log('用户统计:', stats);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    }
  }

  async updateStats(key, increment) {
    try {
      const result = await chrome.storage.local.get(['userStats']);
      const stats = result.userStats || {};
      
      stats[key] = (stats[key] || 0) + increment;
      
      await chrome.storage.local.set({ userStats: stats });
    } catch (error) {
      console.error('更新统计数据失败:', error);
    }
  }

  showMessage(text, type = 'info') {
    const messageBox = document.getElementById('messageBox');
    const messageText = document.getElementById('messageText');
    
    messageText.textContent = text;
    messageBox.className = `message-box show ${type}`;
    
    setTimeout(() => {
      messageBox.className = 'message-box hidden';
    }, 3000);
  }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
