class StorageManager {
  constructor() {
    this.storageKey = 'autoApplyUserData';
    this.historyKey = 'autoApplyHistory';
    this.settingsKey = 'autoApplySettings';
  }

  // 获取默认用户数据结构
  getDefaultUserData() {
    return {
      personalInfo: {
        firstName: '',
        lastName: '',
        fullName: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        zipCode: '',
        country: '',
        linkedin: '',
        github: '',
        portfolio: ''
      },
      education: [],
      experience: [],
      skills: [],
      languages: [],
      certifications: [],
      customFields: {},
      lastUpdated: Date.now()
    };
  }

  // 获取默认设置
  getDefaultSettings() {
    return {
      autoFillDelay: 500,
      enableAI: true,
      apiKey: '',
      preferredLanguage: 'zh-CN',
      notifications: true,
      autoSubmit: false,
      debugMode: false
    };
  }

  // 保存用户数据
  async saveUserData(userData) {
    try {
      const dataToSave = {
        ...userData,
        lastUpdated: Date.now()
      };
      
      await chrome.storage.local.set({
        [this.storageKey]: dataToSave
      });
      
      console.log('用户数据保存成功');
      return true;
    } catch (error) {
      console.error('保存用户数据失败:', error);
      return false;
    }
  }

  // 获取用户数据
  async getUserData() {
    try {
      const result = await chrome.storage.local.get([this.storageKey]);
      return result[this.storageKey] || this.getDefaultUserData();
    } catch (error) {
      console.error('获取用户数据失败:', error);
      return this.getDefaultUserData();
    }
  }

  // 更新特定字段
  async updateUserField(fieldPath, value) {
    try {
      const userData = await this.getUserData();
      
      // 支持嵌套字段路径，如 'personalInfo.email'
      const keys = fieldPath.split('.');
      let current = userData;
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) {
          current[keys[i]] = {};
        }
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      
      return await this.saveUserData(userData);
    } catch (error) {
      console.error('更新字段失败:', error);
      return false;
    }
  }

  // 保存申请历史
  async saveApplicationHistory(application) {
    try {
      const history = await this.getApplicationHistory();
      
      const newApplication = {
        id: this.generateId(),
        ...application,
        timestamp: Date.now(),
        date: new Date().toLocaleDateString('zh-CN')
      };
      
      history.unshift(newApplication); // 最新的在前面
      
      // 保持历史记录不超过1000条
      if (history.length > 1000) {
        history.splice(1000);
      }
      
      await chrome.storage.local.set({
        [this.historyKey]: history
      });
      
      return newApplication;
    } catch (error) {
      console.error('保存申请历史失败:', error);
      return null;
    }
  }

  // 获取申请历史
  async getApplicationHistory() {
    try {
      const result = await chrome.storage.local.get([this.historyKey]);
      return result[this.historyKey] || [];
    } catch (error) {
      console.error('获取申请历史失败:', error);
      return [];
    }
  }

  // 保存设置
  async saveSettings(settings) {
    try {
      await chrome.storage.local.set({
        [this.settingsKey]: {
          ...settings,
          lastUpdated: Date.now()
        }
      });
      return true;
    } catch (error) {
      console.error('保存设置失败:', error);
      return false;
    }
  }

  // 获取设置
  async getSettings() {
    try {
      const result = await chrome.storage.local.get([this.settingsKey]);
      return { ...this.getDefaultSettings(), ...result[this.settingsKey] };
    } catch (error) {
      console.error('获取设置失败:', error);
      return this.getDefaultSettings();
    }
  }

  // 导出数据
  async exportData() {
    try {
      const userData = await this.getUserData();
      const history = await this.getApplicationHistory();
      const settings = await this.getSettings();
      
      return {
        userData,
        history,
        settings,
        exportDate: new Date().toISOString(),
        version: '1.0.0'
      };
    } catch (error) {
      console.error('导出数据失败:', error);
      return null;
    }
  }

  // 导入数据
  async importData(data) {
    try {
      if (data.userData) {
        await this.saveUserData(data.userData);
      }
      
      if (data.settings) {
        await this.saveSettings(data.settings);
      }
      
      if (data.history) {
        await chrome.storage.local.set({
          [this.historyKey]: data.history
        });
      }
      
      return true;
    } catch (error) {
      console.error('导入数据失败:', error);
      return false;
    }
  }

  // 清除所有数据
  async clearAllData() {
    try {
      await chrome.storage.local.remove([
        this.storageKey,
        this.historyKey,
        this.settingsKey
      ]);
      return true;
    } catch (error) {
      console.error('清除数据失败:', error);
      return false;
    }
  }

  // 获取存储使用情况
  async getStorageUsage() {
    try {
      const result = await chrome.storage.local.getBytesInUse();
      return {
        used: result,
        quota: chrome.storage.local.QUOTA_BYTES,
        percentage: (result / chrome.storage.local.QUOTA_BYTES * 100).toFixed(2)
      };
    } catch (error) {
      console.error('获取存储使用情况失败:', error);
      return null;
    }
  }

  // 生成唯一ID
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // 监听存储变化
  onStorageChanged(callback) {
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'local') {
        callback(changes);
      }
    });
  }
}

// 创建全局实例
window.StorageManager = StorageManager;
