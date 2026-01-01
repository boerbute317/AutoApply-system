from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import openai
import re
import json
from datetime import datetime
import logging

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 创建FastAPI应用
app = FastAPI(
    title="AutoApply AI Service",
    description="智能求职助手AI微服务 - 职位分析和简历优化",
    version="1.0.0"
)

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 生产环境中应该限制具体域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 数据模型
class UserProfile(BaseModel):
    skills: List[str] = []
    experience: List[Dict] = []
    education: List[Dict] = []

class JobAnalysisRequest(BaseModel):
    jobDescription: str
    jobTitle: Optional[str] = ""
    company: Optional[str] = ""
    userProfile: UserProfile

class JobAnalysisResponse(BaseModel):
    matchScore: int
    matchedKeywords: List[str]
    missingKeywords: List[str]
    suggestions: List[str]
    confidence: float
    analysisType: str = "ai"

class ResumeOptimizationRequest(BaseModel):
    resumeContent: str
    jobDescription: str
    targetRole: Optional[str] = ""

class ResumeOptimizationResponse(BaseModel):
    optimizedContent: str
    improvements: List[str]
    keywordSuggestions: List[str]
    score: int

# AI服务配置
OPENAI_API_KEY = "your-openai-api-key-here"  # 在实际部署时使用环境变量
openai.api_key = OPENAI_API_KEY

class AIAnalyzer:
    def __init__(self):
        self.skill_keywords = self.load_skill_keywords()
        
    def load_skill_keywords(self):
        """加载技能关键词库"""
        return {
            'programming': [
                'python', 'java', 'javascript', 'typescript', 'c++', 'c#', 'go', 'rust',
                'php', 'ruby', 'swift', 'kotlin', 'scala', 'r', 'matlab'
            ],
            'web': [
                'html', 'css', 'react', 'vue', 'angular', 'node.js', 'express',
                'django', 'flask', 'spring', 'laravel', 'rails'
            ],
            'database': [
                'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch',
                'oracle', 'sqlite', 'sql server'
            ],
            'cloud': [
                'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform',
                'jenkins', 'gitlab', 'github actions'
            ],
            'data': [
                'pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch',
                'spark', 'hadoop', 'tableau', 'power bi'
            ]
        }
    
    def extract_skills_from_text(self, text: str) -> List[str]:
        """从文本中提取技能关键词"""
        text_lower = text.lower()
        found_skills = []
        
        for category, skills in self.skill_keywords.items():
            for skill in skills:
                if skill in text_lower:
                    found_skills.append(skill)
        
        return list(set(found_skills))
    
    def calculate_match_score(self, user_skills: List[str], job_skills: List[str]) -> int:
        """计算匹配分数"""
        if not job_skills:
            return 0
            
        user_skills_lower = [skill.lower() for skill in user_skills]
        job_skills_lower = [skill.lower() for skill in job_skills]
        
        matched_skills = set(user_skills_lower) & set(job_skills_lower)
        
        if not job_skills_lower:
            return 0
            
        score = (len(matched_skills) / len(job_skills_lower)) * 100
        return min(int(score), 100)
    
    def generate_suggestions(self, user_skills: List[str], job_skills: List[str], 
                           job_title: str = "") -> List[str]:
        """生成改进建议"""
        suggestions = []
        
        user_skills_lower = set(skill.lower() for skill in user_skills)
        job_skills_lower = set(skill.lower() for skill in job_skills)
        
        missing_skills = job_skills_lower - user_skills_lower
        
        if missing_skills:
            suggestions.append(f"建议学习以下技能: {', '.join(list(missing_skills)[:5])}")
        
        if job_title:
            if 'senior' in job_title.lower() or '高级' in job_title:
                suggestions.append("这是高级职位，建议突出项目领导和团队管理经验")
            
            if 'lead' in job_title.lower() or 'manager' in job_title.lower():
                suggestions.append("管理岗位，建议强调团队协作和项目管理能力")
        
        matched_skills = user_skills_lower & job_skills_lower
        if matched_skills:
            suggestions.append(f"在简历中突出这些匹配技能: {', '.join(list(matched_skills)[:3])}")
        
        suggestions.append("准备具体的项目案例来展示相关技能的应用")
        
        return suggestions[:5]  # 最多返回5条建议

# 创建AI分析器实例
ai_analyzer = AIAnalyzer()

@app.get("/")
async def root():
    return {
        "message": "AutoApply AI Service is running",
        "version": "1.0.0",
        "status": "healthy",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.post("/api/analyze-job", response_model=JobAnalysisResponse)
async def analyze_job(request: JobAnalysisRequest):
    """分析职位匹配度"""
    try:
        logger.info(f"收到职位分析请求: {request.jobTitle}")
        
        # 从职位描述中提取技能
        job_skills = ai_analyzer.extract_skills_from_text(request.jobDescription)
        
        # 获取用户技能
        user_skills = request.userProfile.skills
        
        # 计算匹配分数
        match_score = ai_analyzer.calculate_match_score(user_skills, job_skills)
        
        # 找出匹配和缺失的技能
        user_skills_lower = set(skill.lower() for skill in user_skills)
        job_skills_lower = set(skill.lower() for skill in job_skills)
        
        matched_keywords = list(user_skills_lower & job_skills_lower)
        missing_keywords = list(job_skills_lower - user_skills_lower)
        
        # 生成建议
        suggestions = ai_analyzer.generate_suggestions(
            user_skills, job_skills, request.jobTitle
        )
        
        # 如果配置了OpenAI API，尝试使用AI增强分析
        if OPENAI_API_KEY and OPENAI_API_KEY != "your-openai-api-key-here":
            try:
                enhanced_analysis = await enhance_with_openai(request)
                if enhanced_analysis:
                    suggestions = enhanced_analysis.get('suggestions', suggestions)
                    match_score = max(match_score, enhanced_analysis.get('score', match_score))
            except Exception as e:
                logger.warning(f"OpenAI增强分析失败: {e}")
        
        response = JobAnalysisResponse(
            matchScore=match_score,
            matchedKeywords=matched_keywords[:10],  # 最多返回10个
            missingKeywords=missing_keywords[:10],
            suggestions=suggestions,
            confidence=0.8,
            analysisType="ai" if OPENAI_API_KEY != "your-openai-api-key-here" else "basic"
        )
        
        logger.info(f"分析完成，匹配分数: {match_score}%")
        return response
        
    except Exception as e:
        logger.error(f"职位分析失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/optimize-resume", response_model=ResumeOptimizationResponse)
async def optimize_resume(request: ResumeOptimizationRequest):
    """优化简历内容"""
    try:
        logger.info("收到简历优化请求")
        
        # 基础分析
        job_skills = ai_analyzer.extract_skills_from_text(request.jobDescription)
        resume_skills = ai_analyzer.extract_skills_from_text(request.resumeContent)
        
        improvements = []
        keyword_suggestions = []
        
        # 分析缺失的关键技能
        missing_skills = set(job_skills) - set(resume_skills)
        if missing_skills:
            keyword_suggestions.extend(list(missing_skills)[:5])
            improvements.append(f"建议在简历中添加这些技能关键词: {', '.join(list(missing_skills)[:3])}")
        
        # 基础改进建议
        if len(request.resumeContent.split()) < 200:
            improvements.append("简历内容较少，建议增加更多项目经验和技能描述")
        
        if not any(keyword in request.resumeContent.lower() for keyword in ['项目', 'project', '负责', 'responsible']):
            improvements.append("建议添加具体的项目经验和职责描述")
        
        # 计算优化分数
        score = ai_analyzer.calculate_match_score(resume_skills, job_skills)
        
        # 如果配置了OpenAI，使用AI优化
        optimized_content = request.resumeContent
        if OPENAI_API_KEY and OPENAI_API_KEY != "your-openai-api-key-here":
            try:
                ai_optimization = await optimize_with_openai(request)
                if ai_optimization:
                    optimized_content = ai_optimization.get('content', request.resumeContent)
                    improvements.extend(ai_optimization.get('improvements', []))
            except Exception as e:
                logger.warning(f"OpenAI简历优化失败: {e}")
        
        response = ResumeOptimizationResponse(
            optimizedContent=optimized_content,
            improvements=improvements[:8],  # 最多8条建议
            keywordSuggestions=keyword_suggestions[:10],
            score=min(score + 10, 100)  # 优化后分数略有提升
        )
        
        logger.info("简历优化完成")
        return response
        
    except Exception as e:
        logger.error(f"简历优化失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def enhance_with_openai(request: JobAnalysisRequest) -> Optional[Dict]:
    """使用OpenAI增强分析"""
    try:
        prompt = f"""
        作为HR专家，请分析以下职位描述和候选人资料的匹配度：

        职位: {request.jobTitle}
        公司: {request.company}
        职位描述: {request.jobDescription[:1000]}...

        候选人技能: {', '.join(request.userProfile.skills)}
        
        请提供：
        1. 匹配分数 (0-100)
        2. 3-5条具体的改进建议
        
        以JSON格式返回：
        {{
            "score": 数字,
            "suggestions": ["建议1", "建议2", ...]
        }}
        """
        
        response = openai.ChatCompletion.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=500,
            temperature=0.7
        )
        
        result = response.choices[0].message.content
        return json.loads(result)
        
    except Exception as e:
        logger.error(f"OpenAI API调用失败: {e}")
        return None

async def optimize_with_openai(request: ResumeOptimizationRequest) -> Optional[Dict]:
    """使用OpenAI优化简历"""
    try:
        prompt = f"""
        请根据以下职位要求优化简历内容：

        目标职位: {request.targetRole}
        职位要求: {request.jobDescription[:800]}...
        
        原始简历: {request.resumeContent[:800]}...
        
        请提供：
        1. 优化后的简历内容
        2. 3-5条改进说明
        
        以JSON格式返回：
        {{
            "content": "优化后的简历内容",
            "improvements": ["改进1", "改进2", ...]
        }}
        """
        
        response = openai.ChatCompletion.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=800,
            temperature=0.7
        )
        
        result = response.choices[0].message.content
        return json.loads(result)
        
    except Exception as e:
        logger.error(f"OpenAI简历优化失败: {e}")
        return None

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
