// AutoApply AI Background Script
console.log('AutoApply AI Background Script loaded');

// 监听插件安装
chrome.runtime.onInstalled.addListener((details) => {
  console.log('AutoApply AI installed:', details.reason);
  
  if (details.reason === 'install') {
    // 首次安装
    console.log('First time installation');
  }
});

// 监听消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Received message:', request);
  
  switch (request.action) {
    case 'test':
      sendResponse({ success: true, message: 'Background script is working!' });
      break;
      
    default:
      sendResponse({ success: false, message: 'Unknown action' });
  }
  
  return true; // 保持消息通道开放
});

// 监听标签页更新
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // 检查是否为招聘网站
    const jobSites = ['linkedin.com', 'zhaopin.com', '51job.com'];
    const isJobSite = jobSites.some(site => tab.url.includes(site));
    
    if (isJobSite) {
      console.log('Job site detected:', tab.url);
      // 可以在这里更新插件图标状态
    }
  }
});