// AutoApply AI Options Page JavaScript

function saveSettings() {
    const userData = {
        personalInfo: {
            fullName: document.getElementById('fullName').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            address: document.getElementById('address').value,
            linkedin: document.getElementById('linkedin').value,
            github: document.getElementById('github').value,
            gender: document.getElementById('gender').value,
            birthday: document.getElementById('birthday').value,
            nationality: document.getElementById('nationality').value
        },
        education: {
            school: document.getElementById('school').value,
            major: document.getElementById('major').value,
            degree: document.getElementById('degree').value
        },
        experience: document.getElementById('experience').value,
        skills: document.getElementById('skills').value,
        coverLetter: document.getElementById('coverLetter').value,
        lastUpdated: Date.now()
    };
    
    chrome.storage.local.set({userData: userData}, function() {
        showMessage('✅ 个人信息保存成功！现在可以使用自动填写功能了。', 'success');
    });
}

function testAutoFill() {
    // 打开测试页面
    chrome.tabs.create({
        url: chrome.runtime.getURL('test-extension.html')
    }, function() {
        showMessage('🧪 测试页面已打开，请在新标签页中测试自动填写功能！', 'info');
    });
}

function showMessage(text, type) {
    const message = document.getElementById('message');
    message.textContent = text;
    message.style.display = 'block';
    
    const colors = {
        success: { bg: '#d4edda', color: '#155724', border: '#c3e6cb' },
        error: { bg: '#f8d7da', color: '#721c24', border: '#f5c6cb' },
        info: { bg: '#d1ecf1', color: '#0c5460', border: '#bee5eb' }
    };
    
    const style = colors[type] || colors.info;
    message.style.background = style.bg;
    message.style.color = style.color;
    message.style.border = `1px solid ${style.border}`;
    message.style.borderRadius = '5px';
    
    setTimeout(() => {
        message.style.display = 'none';
    }, 5000);
}

// 页面加载时加载已保存的设置
document.addEventListener('DOMContentLoaded', function() {
    // 添加事件监听器
    document.querySelector('.save-btn').addEventListener('click', saveSettings);
    document.querySelector('.test-btn').addEventListener('click', testAutoFill);
    
    // 加载已保存的数据
    chrome.storage.local.get(['userData'], function(result) {
        if (result.userData) {
            const data = result.userData;
            
            // 基本信息
            if (data.personalInfo) {
                document.getElementById('fullName').value = data.personalInfo.fullName || '';
                document.getElementById('email').value = data.personalInfo.email || '';
                document.getElementById('phone').value = data.personalInfo.phone || '';
                document.getElementById('address').value = data.personalInfo.address || '';
                document.getElementById('linkedin').value = data.personalInfo.linkedin || '';
                document.getElementById('github').value = data.personalInfo.github || '';
                document.getElementById('gender').value = data.personalInfo.gender || '';
                document.getElementById('birthday').value = data.personalInfo.birthday || '';
                document.getElementById('nationality').value = data.personalInfo.nationality || '';
            }
            
            // 教育背景
            if (data.education) {
                document.getElementById('school').value = data.education.school || '';
                document.getElementById('major').value = data.education.major || '';
                document.getElementById('degree').value = data.education.degree || '';
            }
            
            // 工作经验
            document.getElementById('experience').value = data.experience || '';
            
            // 技能和求职信
            document.getElementById('skills').value = data.skills || '';
            document.getElementById('coverLetter').value = data.coverLetter || '';
        }
    });
});
