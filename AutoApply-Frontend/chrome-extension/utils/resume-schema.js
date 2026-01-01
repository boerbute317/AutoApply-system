// 完整的简历数据结构定义
// AutoApply AI Resume Schema v1.0

const RESUME_SCHEMA = {
    // 基本信息
    personalInfo: {
        fullName: '',           // 姓名
        email: '',              // 邮箱
        phone: '',              // 电话
        address: '',            // 地址
        city: '',               // 城市
        country: '',            // 国家
        postalCode: '',         // 邮编
        dateOfBirth: '',        // 出生日期
        gender: '',             // 性别
        nationality: '',        // 国籍
        maritalStatus: '',      // 婚姻状况
        linkedIn: '',           // LinkedIn
        github: '',             // GitHub
        website: '',            // 个人网站
        portfolio: '',          // 作品集
        avatar: ''              // 头像URL
    },

    // 求职意向
    jobIntention: {
        targetPosition: '',     // 目标职位
        targetIndustry: '',     // 目标行业
        targetSalary: '',       // 期望薪资
        targetLocation: '',     // 工作地点
        jobType: '',            // 工作类型(全职/兼职/实习)
        availableDate: '',      // 到岗时间
        workStatus: ''          // 工作状态(在职/离职)
    },

    // 教育背景
    education: [
        {
            id: '',                 // 唯一ID
            school: '',             // 学校名称
            degree: '',             // 学位(本科/硕士/博士)
            major: '',              // 专业
            startDate: '',          // 开始时间
            endDate: '',            // 结束时间
            gpa: '',                // GPA
            ranking: '',            // 排名
            courses: [],            // 主要课程
            achievements: [],       // 获奖情况
            thesis: '',             // 毕业论文
            location: ''            // 学校位置
        }
    ],

    // 工作经历
    workExperience: [
        {
            id: '',                 // 唯一ID
            company: '',            // 公司名称
            position: '',           // 职位
            department: '',         // 部门
            startDate: '',          // 开始时间
            endDate: '',            // 结束时间
            location: '',           // 工作地点
            salary: '',             // 薪资
            reportTo: '',           // 汇报对象
            teamSize: '',           // 团队规模
            responsibilities: [],   // 工作职责
            achievements: [],       // 工作成果
            technologies: [],       // 使用技术
            reason: ''              // 离职原因
        }
    ],

    // 项目经验
    projects: [
        {
            id: '',                 // 唯一ID
            name: '',               // 项目名称
            description: '',        // 项目描述
            role: '',               // 担任角色
            startDate: '',          // 开始时间
            endDate: '',            // 结束时间
            teamSize: '',           // 团队规模
            technologies: [],       // 技术栈
            responsibilities: [],   // 负责内容
            achievements: [],       // 项目成果
            url: '',                // 项目链接
            github: '',             // 代码仓库
            screenshots: []         // 项目截图
        }
    ],

    // 技能特长
    skills: {
        // 编程语言
        programmingLanguages: [
            {
                name: '',           // 技能名称
                level: '',          // 熟练程度(1-5星)
                experience: '',     // 使用年限
                description: ''     // 详细描述
            }
        ],
        // 框架工具
        frameworks: [],
        // 数据库
        databases: [],
        // 其他技能
        others: [],
        // 软技能
        softSkills: []
    },

    // 语言能力
    languages: [
        {
            name: '',               // 语言名称
            level: '',              // 水平(母语/流利/良好/一般)
            certificate: '',        // 证书(如雅思7.0)
            description: ''         // 详细说明
        }
    ],

    // 证书资质
    certificates: [
        {
            id: '',                 // 唯一ID
            name: '',               // 证书名称
            issuer: '',             // 颁发机构
            date: '',               // 获得时间
            expiryDate: '',         // 过期时间
            credentialId: '',       // 证书编号
            url: ''                 // 验证链接
        }
    ],

    // 获奖荣誉
    awards: [
        {
            id: '',                 // 唯一ID
            name: '',               // 奖项名称
            issuer: '',             // 颁发机构
            date: '',               // 获奖时间
            level: '',              // 奖项级别
            description: ''         // 详细描述
        }
    ],

    // 发表作品
    publications: [
        {
            id: '',                 // 唯一ID
            title: '',              // 标题
            type: '',               // 类型(论文/文章/书籍)
            publisher: '',          // 发表平台
            date: '',               // 发表时间
            url: '',                // 链接
            description: ''         // 描述
        }
    ],

    // 志愿活动
    volunteer: [
        {
            id: '',                 // 唯一ID
            organization: '',       // 组织名称
            role: '',               // 担任角色
            startDate: '',          // 开始时间
            endDate: '',            // 结束时间
            description: '',        // 活动描述
            achievements: []        // 取得成果
        }
    ],

    // 兴趣爱好
    interests: [],

    // 自我评价
    selfEvaluation: '',

    // 求职信模板
    coverLetterTemplates: [
        {
            id: '',                 // 唯一ID
            name: '',               // 模板名称
            content: '',            // 模板内容
            industry: '',           // 适用行业
            position: '',           // 适用职位
            lastUsed: ''            // 最后使用时间
        }
    ],

    // 简历文件
    resumeFiles: [
        {
            id: '',                 // 唯一ID
            name: '',               // 文件名
            type: '',               // 文件类型(PDF/Word)
            size: 0,                // 文件大小
            uploadDate: '',         // 上传时间
            content: '',            // Base64编码内容
            version: '',            // 版本号
            description: ''         // 描述
        }
    ],

    // 元数据
    metadata: {
        version: '1.0',             // 数据结构版本
        createdAt: '',              // 创建时间
        updatedAt: '',              // 更新时间
        totalExperience: '',        // 总工作经验
        currentStatus: '',          // 当前状态
        completeness: 0,            // 完整度百分比
        tags: []                    // 标签
    }
};

// 数据验证函数
function validateResumeData(data) {
    const errors = [];
    
    // 基本信息验证
    if (!data.personalInfo?.fullName) {
        errors.push('姓名不能为空');
    }
    if (!data.personalInfo?.email) {
        errors.push('邮箱不能为空');
    }
    if (!data.personalInfo?.phone) {
        errors.push('电话不能为空');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

// 计算简历完整度
function calculateCompleteness(data) {
    let totalFields = 0;
    let filledFields = 0;
    
    // 基本信息权重
    const personalFields = ['fullName', 'email', 'phone', 'address'];
    totalFields += personalFields.length * 2; // 基本信息权重更高
    personalFields.forEach(field => {
        if (data.personalInfo?.[field]) filledFields += 2;
    });
    
    // 教育背景
    totalFields += 5;
    if (data.education?.length > 0) filledFields += 5;
    
    // 工作经历
    totalFields += 10;
    if (data.workExperience?.length > 0) filledFields += 10;
    
    // 技能
    totalFields += 5;
    if (data.skills && Object.keys(data.skills).some(key => data.skills[key]?.length > 0)) {
        filledFields += 5;
    }
    
    // 其他字段
    const otherSections = ['projects', 'certificates', 'languages'];
    otherSections.forEach(section => {
        totalFields += 2;
        if (data[section]?.length > 0) filledFields += 2;
    });
    
    return Math.round((filledFields / totalFields) * 100);
}

// 生成默认简历数据
function createDefaultResumeData() {
    const now = new Date().toISOString();
    return {
        ...RESUME_SCHEMA,
        metadata: {
            ...RESUME_SCHEMA.metadata,
            createdAt: now,
            updatedAt: now,
            completeness: 0
        }
    };
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        RESUME_SCHEMA,
        validateResumeData,
        calculateCompleteness,
        createDefaultResumeData
    };
} else {
    window.ResumeSchema = {
        RESUME_SCHEMA,
        validateResumeData,
        calculateCompleteness,
        createDefaultResumeData
    };
}
