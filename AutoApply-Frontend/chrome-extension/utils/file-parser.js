// 简历文件解析工具
// 支持PDF和Word文档解析

class FileParser {
    constructor() {
        this.supportedTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain'
        ];
    }

    // 检查文件类型是否支持
    isSupportedFile(file) {
        return this.supportedTypes.includes(file.type);
    }

    // 解析文件
    async parseFile(file) {
        if (!this.isSupportedFile(file)) {
            throw new Error('不支持的文件类型。请上传PDF、Word或文本文件。');
        }

        try {
            let content = '';
            
            switch (file.type) {
                case 'application/pdf':
                    content = await this.parsePDF(file);
                    break;
                case 'application/msword':
                case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
                    content = await this.parseWord(file);
                    break;
                case 'text/plain':
                    content = await this.parseText(file);
                    break;
                default:
                    throw new Error('未知文件类型');
            }

            // 存储原始文件信息
            const fileInfo = {
                id: this.generateId(),
                name: file.name,
                type: file.type,
                size: file.size,
                uploadDate: new Date().toISOString(),
                content: await this.fileToBase64(file),
                extractedText: content
            };

            return fileInfo;
        } catch (error) {
            console.error('文件解析失败:', error);
            throw new Error(`文件解析失败: ${error.message}`);
        }
    }

    // 解析PDF文件
    async parsePDF(file) {
        return new Promise((resolve, reject) => {
            const fileReader = new FileReader();
            
            fileReader.onload = async (e) => {
                try {
                    // 这里需要使用PDF.js库来解析PDF
                    // 由于Chrome扩展的限制，我们先返回基本信息
                    // 后续可以集成PDF.js或使用服务器端解析
                    
                    const text = `PDF文件已上传: ${file.name}
文件大小: ${(file.size / 1024).toFixed(2)} KB
上传时间: ${new Date().toLocaleString()}

注意: PDF内容解析功能正在开发中，请手动填写简历信息。
或者您可以将PDF内容复制粘贴到文本框中。`;
                    
                    resolve(text);
                } catch (error) {
                    reject(error);
                }
            };
            
            fileReader.onerror = () => reject(new Error('PDF文件读取失败'));
            fileReader.readAsArrayBuffer(file);
        });
    }

    // 解析Word文件
    async parseWord(file) {
        return new Promise((resolve, reject) => {
            const fileReader = new FileReader();
            
            fileReader.onload = async (e) => {
                try {
                    // 这里需要使用mammoth.js或类似库来解析Word文档
                    // 同样，先返回基本信息
                    
                    const text = `Word文档已上传: ${file.name}
文件大小: ${(file.size / 1024).toFixed(2)} KB
上传时间: ${new Date().toLocaleString()}

注意: Word文档内容解析功能正在开发中，请手动填写简历信息。
或者您可以将文档内容复制粘贴到文本框中。`;
                    
                    resolve(text);
                } catch (error) {
                    reject(error);
                }
            };
            
            fileReader.onerror = () => reject(new Error('Word文件读取失败'));
            fileReader.readAsArrayBuffer(file);
        });
    }

    // 解析文本文件
    async parseText(file) {
        return new Promise((resolve, reject) => {
            const fileReader = new FileReader();
            
            fileReader.onload = (e) => {
                resolve(e.target.result);
            };
            
            fileReader.onerror = () => reject(new Error('文本文件读取失败'));
            fileReader.readAsText(file, 'utf-8');
        });
    }

    // 文件转Base64
    async fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const fileReader = new FileReader();
            
            fileReader.onload = (e) => {
                resolve(e.target.result);
            };
            
            fileReader.onerror = () => reject(new Error('文件转换失败'));
            fileReader.readAsDataURL(file);
        });
    }

    // 生成唯一ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // 智能提取简历信息（基础版本）
    extractResumeInfo(text) {
        const resumeInfo = {
            personalInfo: {},
            workExperience: [],
            education: [],
            skills: [],
            extractedText: text
        };

        // 提取邮箱
        const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (emailMatch) {
            resumeInfo.personalInfo.email = emailMatch[0];
        }

        // 提取手机号
        const phoneMatch = text.match(/1[3-9]\d{9}|(\+86)?[\s-]?1[3-9]\d{9}/);
        if (phoneMatch) {
            resumeInfo.personalInfo.phone = phoneMatch[0].replace(/[\s-]/g, '');
        }

        // 提取姓名（简单匹配，可能需要改进）
        const namePatterns = [
            /姓名[：:]\s*([^\s\n]+)/,
            /^([^\s\n]{2,4})\s/m,
            /Name[：:]\s*([^\s\n]+)/i
        ];
        
        for (const pattern of namePatterns) {
            const nameMatch = text.match(pattern);
            if (nameMatch && nameMatch[1]) {
                resumeInfo.personalInfo.fullName = nameMatch[1];
                break;
            }
        }

        // 提取技能关键词
        const skillKeywords = [
            'JavaScript', 'Python', 'Java', 'React', 'Vue', 'Node.js',
            'HTML', 'CSS', 'SQL', 'Git', 'Docker', 'AWS', 'Linux'
        ];
        
        skillKeywords.forEach(skill => {
            if (text.toLowerCase().includes(skill.toLowerCase())) {
                resumeInfo.skills.push({
                    name: skill,
                    level: '',
                    experience: '',
                    description: ''
                });
            }
        });

        return resumeInfo;
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FileParser;
} else {
    window.FileParser = FileParser;
}
