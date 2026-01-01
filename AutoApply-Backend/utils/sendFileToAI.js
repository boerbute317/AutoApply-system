const OpenAI = require("openai");
const fs = require("fs");

const client = new OpenAI({
  apiKey: "sk-IAcH78xWAn6BDxn5TuOAyswdc9hNp7knmsgSY1RnFK6ruyy8",
  baseURL: "https://api.moonshot.cn/v1",
});

async function sendFileToAI(filename, fields) {
  // xlnet.pdf 是一个示例文件, 我们支持 pdf, doc 以及图片等格式, 对于图片和 pdf 文件，提供 ocr 相关能力
  let file_object = await client.files.create({
    // file: fs.createReadStream("xlnet.pdf"),
    file: fs.createReadStream(filename),
    purpose: "file-extract",
  });
  // 获取结果
  // file_content = client.files.retrieve_content(file_id=file_object.id)
  // 注意，之前 retrieve_content api 在最新版本标记了 warning, 可以用下面这行代替
  // 如果是旧版本，可以用 retrieve_content
  let file_content = await (await client.files.content(file_object.id)).text();

  let Prompt_word = `请结合我给你的文件中简历的内容，填写${fields}中各个字段的信息，并用json格式的形式返回给我， 注意简历中没有的信息，只需要把字段赋值为空字符串即可，不要乱填`;

  // 把它放进请求中
  let messages = [
    {
      role: "system",
      content:
        "你是 Kimi，由 Moonshot AI 提供的人工智能助手，你更擅长中文和英文的对话。你会为用户提供安全，有帮助，准确的回答。同时，你会拒绝一切涉及恐怖主义，种族歧视，黄色暴力等问题的回答。Moonshot AI 为专有名词，不可翻译成其他语言。",
    },
    {
      role: "system",
      content: file_content,
    },
    { role: "user", content: Prompt_word },
  ];

  const completion = await client.chat.completions.create({
    model: "kimi-k2-turbo-preview",
    messages: messages,
    temperature: 0.6,
  });
  console.log(completion.choices[0].message.content);
  return completion.choices[0].message.content;
}

/**
 * 🆕 AI智能填写表单
 * @param {string} filename - 简历文件路径
 * @param {Array} formFields - 表单字段列表（包含字段名称、类型、选项等）
 * @param {Object} fieldsTemplate - 字段模板（字段名：空字符串）
 * @param {Object|null} manualData - 用户手动填写的数据（可选）
 * @returns {Promise<Object>} AI填写的字段数据（JSON对象）
 */
async function fillFormWithAI(filename, formFields, fieldsTemplate, manualData = null) {
  console.log("🤖 [AI智能填写] 开始处理简历...");
  
  // 🆕 检查是否有手动数据
  const hasManualData = manualData && (
    Object.keys(manualData.personalInfo || {}).length > 0 ||
    Object.keys(manualData.education || {}).length > 0 ||
    (manualData.workExperience || []).length > 0 ||
    Object.keys(manualData.skills || {}).length > 0 ||
    (manualData.projects || []).length > 0 ||
    (manualData.certifications || []).length > 0
  );
  
  if (hasManualData) {
    console.log("✨ [AI增强模式] 检测到手动填写数据，将与简历内容综合分析");
    console.log("   📊 手动数据统计:");
    console.log(`      - 个人信息: ${Object.keys(manualData.personalInfo || {}).length} 个字段`);
    console.log(`      - 教育背景: ${Object.keys(manualData.education || {}).length} 个字段`);
    console.log(`      - 工作经验: ${(manualData.workExperience || []).length} 条`);
    console.log(`      - 项目经验: ${(manualData.projects || []).length} 条`);
    console.log(`      - 技能: ${Object.keys(manualData.skills || {}).length} 个字段`);
    console.log(`      - 证书: ${(manualData.certifications || []).length} 个`);
    
    // 检查哪些数据是空的，需要从简历中提取
    const emptyFields = [];
    if (Object.keys(manualData.personalInfo || {}).length === 0) emptyFields.push('个人信息');
    if (Object.keys(manualData.education || {}).length === 0) emptyFields.push('教育背景');
    if ((manualData.workExperience || []).length === 0) emptyFields.push('工作经验');
    if ((manualData.projects || []).length === 0) emptyFields.push('项目经验');
    if (Object.keys(manualData.skills || {}).length === 0) emptyFields.push('技能');
    
    if (emptyFields.length > 0) {
      console.log(`   🔍 以下字段为空，将从简历原文中提取: ${emptyFields.join(', ')}`);
    }
  } else {
    console.log("📄 [标准模式] 仅使用简历内容进行分析");
  }
  
  // 1. 检查本地文件
  console.log("📂 [步骤1] 检查本地文件...");
  console.log("   文件路径:", filename);
  
  if (!fs.existsSync(filename)) {
    throw new Error(`文件不存在: ${filename}`);
  }
  
  const fileStats = fs.statSync(filename);
  console.log("   ✅ 文件存在");
  console.log("   文件大小:", fileStats.size, "bytes");
  
  if (fileStats.size === 0) {
    throw new Error("文件为空");
  }
  
  // 2. 上传文件到Moonshot
  console.log("📤 [步骤2] 上传文件到Moonshot AI...");
  let file_object;
  try {
    file_object = await client.files.create({
      file: fs.createReadStream(filename),
      purpose: "file-extract",
    });
    console.log("   ✅ 上传成功");
    console.log("   文件ID:", file_object.id);
    console.log("   文件对象:", JSON.stringify(file_object, null, 2));
  } catch (error) {
    console.error("   ❌ 上传失败:", error.message);
    throw new Error(`Moonshot文件上传失败: ${error.message}`);
  }
  
  // 3. 提取文件内容
  console.log("📥 [步骤3] 从Moonshot提取文件内容...");
  let file_content;
  try {
    const contentResponse = await client.files.content(file_object.id);
    file_content = await contentResponse.text();
    console.log("   ✅ 内容提取成功");
    console.log("   📏 简历总字符数:", file_content.length);
    console.log("   📄 简历内容预览（前500字）:");
    console.log(file_content.substring(0, 500));
    console.log("   --- 简历预览结束 ---");
  } catch (error) {
    console.error("   ❌ 内容提取失败:", error.message);
    throw new Error(`Moonshot内容提取失败: ${error.message}`);
  }

  // 4. 构建表单字段信息（🎯 改进：明确区分输入框和下拉框）
  const fieldsInfo = [];
  const selectFields = []; // 记录下拉框字段，用于特殊处理
  
  formFields.forEach(field => {
    if (field.type === 'select' && field.options && field.options.length > 0) {
      // 🎯 下拉框字段：明确列出所有选项，要求AI必须从选项中选择
      const optionsList = field.options.join('、'); // 使用中文顿号分隔
      fieldsInfo.push(`${field.fieldName}（下拉框，必须从以下选项中选择一个：${optionsList}）`);
      selectFields.push(field.fieldName);
    } else if (field.type === 'radio' && field.options && field.options.length > 0) {
      // 单选框字段：同样要求从选项中选择
      const optionsList = field.options.join('、');
      fieldsInfo.push(`${field.fieldName}（单选框，必须从以下选项中选择一个：${optionsList}）`);
      selectFields.push(field.fieldName);
    } else {
      // 普通输入框
      fieldsInfo.push(field.fieldName);
    }
  });

  // 5. 🆕 构建增强的AI提示词
  const fieldsList = fieldsInfo.join('，');
  
  let Prompt_word = '';
  
  if (hasManualData) {
    // 🆕 增强模式：包含简历和手动数据
    const manualDataStr = JSON.stringify(manualData, null, 2);
    
    Prompt_word = `你是一个智能简历填表助手。请根据【用户简历原文】和【用户手动补充的信息】来填写目标表单。

【用户简历原文】
上面的文件内容就是用户的简历原文，包含了用户的完整背景信息，包括教育背景、工作经验、项目经历、技能等。

【用户手动补充的信息】
${manualDataStr}

【目标表单字段】
${fieldsList}

【填写规则】
1. **优先级原则**：用户手动补充的信息优先级最高
   - 如果手动信息中某个字段有值，直接使用手动信息的值
   - 如果手动信息中某个字段为空（空字符串、空数组、空对象），则从简历原文中查找并提取对应信息

2. **智能提取**：从简历原文中提取信息时，要全面分析
   - 个人信息：姓名、电话、邮箱、性别、生日、期望薪资、期望工作地点等
   - 教育背景：学校、专业、学历、毕业时间、GPA、课程等
   - 工作经验：公司、职位、时间段、工作内容、成就等
   - 项目经验：从"EXTRACURRICULAR ACTIVITIES"、"PROJECTS"等章节提取项目名称、时间、角色、职责、成果
   - 技能：编程语言、工具、软件、语言能力等
   - 荣誉奖项：获奖名称、时间、奖项描述等

3. **项目经验特别注意**：
   - 如果手动数据中 projects 为空或不存在，必须从简历原文的 EXTRACURRICULAR ACTIVITIES、PROJECT EXPERIENCE、PROJECTS 等章节提取
   - 提取项目时间、项目名称、责任描述、项目成果等信息
   - 确保提取的项目信息完整且准确

4. **精确匹配**：对于下拉框和单选框字段，返回的值必须与选项列表中的某个选项完全一致

5. **空值处理**：只有当手动数据和简历原文都没有相关信息时，才填写空字符串 ""

6. **返回格式**：用JSON格式返回，字段名为键，填写值为值

请仔细分析简历原文和手动数据，确保不遗漏任何有价值的信息，开始填写！`;
  } else {
    // 标准模式：仅使用简历
    Prompt_word = `根据简历内容填写以下字段：${fieldsList}。

重要要求：
1. 对于下拉框和单选框字段，返回的值必须与选项列表中的某个选项完全一致（不能有任何差异）
2. 如果简历中没有相关信息，填写空字符串 ""
3. 用JSON格式返回，字段名为键，填写值为值
4. 确保下拉框/单选框字段的值与提供的选项列表中的文本完全匹配`;
  }

  console.log("📋 下拉框字段列表:", selectFields);
  console.log("🎯 使用模式:", hasManualData ? "AI增强模式（简历+手动数据）" : "标准模式（仅简历）");

  // 6. 构建消息
  let messages = [
    {
      role: "system",
      content: "你是 Kimi，由 Moonshot AI 提供的人工智能助手，你更擅长中文和英文的对话。你会为用户提供安全，有帮助，准确的回答。你特别擅长综合分析多份信息并给出准确的填表建议。"
    },
    {
      role: "system",
      content: file_content
    },
    {
      role: "user",
      content: Prompt_word
    }
  ];

  console.log("🚀 正在调用AI进行智能分析...");
  if (hasManualData) {
    console.log("📊 Prompt（增强模式）:", Prompt_word.substring(0, 300) + "...");
  } else {
    console.log("📊 Prompt（标准模式）:", Prompt_word.substring(0, 200) + "...");
  }

  // 5. 调用AI
  const completion = await client.chat.completions.create({
    model: "kimi-k2-turbo-preview",
    messages: messages,
    temperature: 0.6,
  });

  const aiResponse = completion.choices[0].message.content;
  console.log("🤖 AI原始返回:", aiResponse);

  // 6. 解析AI返回的JSON
  let filledData = {};
  try {
    // 尝试提取JSON（AI可能返回带代码块的文本）
    const jsonMatch = aiResponse.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || 
                      aiResponse.match(/(\{[\s\S]*\})/);
    
    if (jsonMatch) {
      filledData = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      console.log("✅ JSON解析成功");
    } else {
      throw new Error("无法从AI返回中提取JSON");
    }
  } catch (error) {
    console.error("❌ JSON解析失败:", error);
    console.error("AI返回内容:", aiResponse);
    
    // 降级方案：返回空对象
    filledData = {};
    Object.keys(fieldsTemplate).forEach(key => {
      if (!key.endsWith('_options')) {
        filledData[key] = "";
      }
    });
  }

  // 7. 验证并补全缺失字段，同时验证下拉框/单选框的值
  formFields.forEach(field => {
    const fieldName = field.fieldName;
    
    // 补全缺失字段
    if (!(fieldName in filledData)) {
      filledData[fieldName] = "";
      console.log(`⚠️ 字段 "${fieldName}" 缺失，已补全为空字符串`);
    } else {
      // 🎯 验证下拉框/单选框的值是否在选项列表中
      if ((field.type === 'select' || field.type === 'radio') && field.options && field.options.length > 0) {
        const aiValue = filledData[fieldName];
        
        if (aiValue && aiValue !== '') {
          // 检查是否在选项列表中（支持精确匹配和去除空格后的匹配）
          const normalizedOptions = field.options.map(opt => opt.trim());
          const normalizedAiValue = aiValue.trim();
          
          const isExactMatch = normalizedOptions.includes(normalizedAiValue);
          const isPartialMatch = normalizedOptions.some(opt => 
            opt === normalizedAiValue || 
            opt.includes(normalizedAiValue) || 
            normalizedAiValue.includes(opt)
          );
          
          if (!isExactMatch && !isPartialMatch) {
            console.log(`⚠️ 字段 "${fieldName}" 的值 "${aiValue}" 不在选项列表中`);
            console.log(`   可用选项: ${field.options.slice(0, 10).join(', ')}${field.options.length > 10 ? '...' : ''}`);
            
            // 尝试找到最相似的选项
            let bestMatch = null;
            let bestScore = 0;
            
            normalizedOptions.forEach(option => {
              // 简单的相似度计算（共同字符数）
              const commonChars = [...normalizedAiValue].filter(char => option.includes(char)).length;
              const score = commonChars / Math.max(normalizedAiValue.length, option.length);
              
              if (score > bestScore && score > 0.5) {
                bestScore = score;
                bestMatch = option;
              }
            });
            
            if (bestMatch) {
              console.log(`   💡 自动修正为最相似的选项: "${bestMatch}"`);
              filledData[fieldName] = bestMatch;
            } else {
              console.log(`   ❌ 未找到相似选项，保持原值`);
            }
          } else if (isPartialMatch && !isExactMatch) {
            // 部分匹配，使用完全匹配的选项
            const exactOption = normalizedOptions.find(opt => 
              opt.includes(normalizedAiValue) || normalizedAiValue.includes(opt)
            );
            if (exactOption) {
              console.log(`   ✅ 部分匹配，使用选项: "${exactOption}"`);
              filledData[fieldName] = exactOption;
            }
          } else {
            console.log(`   ✅ 字段 "${fieldName}" 的值在选项列表中: "${aiValue}"`);
          }
        }
      }
    }
  });

  console.log("✅ [AI智能填写] 处理完成");
  console.log("📦 最终填写数据:", filledData);

  return filledData;
}

/**
 * 🆕 动态架构：AI智能解析（基于页面字段动态分析）
 * @param {string} filename - 简历文件路径
 * @param {Array} pageFields - 动态提取的页面字段
 * @returns {Promise<Object>} 包含 personalInfo、fieldMappings 等的结果对象
 */
async function parseDynamicFieldsWithAI(filename, pageFields) {
  console.log("🤖 [动态架构] 开始AI智能动态解析...");
  console.log(`📋 页面字段数量: ${pageFields.length}`);

  // 1. 检查本地文件
  console.log("📂 [步骤1] 检查本地文件...");
  if (!fs.existsSync(filename)) {
    throw new Error(`文件不存在: ${filename}`);
  }
  
  const fileStats = fs.statSync(filename);
  console.log("   ✅ 文件存在，大小:", fileStats.size, "bytes");
  
  if (fileStats.size === 0) {
    throw new Error("文件为空");
  }
  
  // 2. 上传文件到Moonshot
  console.log("📤 [步骤2] 上传文件到Moonshot AI...");
  let file_object;
  try {
    file_object = await client.files.create({
      file: fs.createReadStream(filename),
      purpose: "file-extract",
    });
    console.log("   ✅ 上传成功，文件ID:", file_object.id);
  } catch (error) {
    console.error("   ❌ 上传失败:", error.message);
    throw new Error(`Moonshot文件上传失败: ${error.message}`);
  }
  
  // 3. 提取文件内容
  console.log("📥 [步骤3] 从Moonshot提取文件内容...");
  let file_content;
  try {
    const contentResponse = await client.files.content(file_object.id);
    file_content = await contentResponse.text();
    console.log("   ✅ 内容提取成功");
    console.log("   📏 简历总字符数:", file_content.length);
  } catch (error) {
    console.error("   ❌ 内容提取失败:", error.message);
    throw new Error(`Moonshot内容提取失败: ${error.message}`);
  }

  // 4. 构建智能Prompt（让AI理解字段含义）
  console.log("🧠 [步骤4] 构建动态智能Prompt...");
  
  // 生成字段描述
  const fieldDescriptions = pageFields.map((field, index) => {
    let desc = `${index + 1}. 字段ID: "${field.id || field.name}"`;
    
    if (field.label) {
      desc += `\n   标签: "${field.label}"`;
    }
    
    desc += `\n   类型: ${field.type}`;
    
    if (field.placeholder) {
      desc += `\n   提示: "${field.placeholder}"`;
    }
    
    if (field.options && field.options.length > 0) {
      const optionsList = field.options.slice(0, 5).map(opt => opt.text || opt.value).join('、');
      desc += `\n   可选项: ${optionsList}${field.options.length > 5 ? '...' : ''}`;
    }
    
    return desc;
  }).join('\n\n');

  const Prompt_word = `你是一个智能简历填表助手。我给你提供了一份简历和一个需要填写的表单，请你根据简历内容智能填写表单的每个字段。

【简历内容】
上面的文件内容就是用户的完整简历。

【表单字段信息】
以下是页面上动态提取的所有表单字段，共 ${pageFields.length} 个：

${fieldDescriptions}

【你的任务】
1. **理解字段含义**：根据字段的标签（label）、提示（placeholder）、类型（type）等信息，理解每个字段想要什么信息
2. **智能匹配**：从简历中找到对应的信息
   - 个人信息：姓名、邮箱、电话、生日、性别、国籍、地址等
   - 教育背景：学校、专业、学历、毕业时间、GPA等
   - 工作经验：公司、职位、时间段、工作内容、成就等
   - 技能：编程语言、工具、软件、语言能力等
3. **精确匹配选项**：对于下拉框（select）、单选框（radio），填写的值必须与可选项列表中的某一个完全一致
4. **处理日期格式**：
   - 如果字段类型是 "date"，返回 YYYY-MM-DD 格式（如 "1998-09-03"）
   - 如果简历中日期格式是 "Sep, 3, 1998" 或 "September 3, 1998"，请转换为 "1998-09-03"
5. **空值处理**：如果简历中没有对应信息，填写空字符串 ""

【返回格式】
请返回一个JSON对象，包含以下结构：
{
  "personalInfo": {
    "fullName": "从简历中提取的姓名",
    "email": "邮箱",
    "phone": "电话",
    "birthday": "生日（YYYY-MM-DD格式）",
    "gender": "性别",
    "nationality": "国籍",
    "address": "地址"
  },
  "education": {
    "school": "学校",
    "major": "专业",
    "degree": "学历",
    "graduationYear": "毕业年份"
  },
  "workExperience": "工作经验文本",
  "skills": "技能文本",
  "fieldMappings": {
    "字段ID1": "对应的填写值",
    "字段ID2": "对应的填写值",
    ...为每个页面字段都生成一个映射
  }
}

⚠️ **重点**：fieldMappings 中的键必须是字段的 id 或 name，值是根据简历内容智能匹配的结果。

现在请开始分析并填写！`;

  console.log("🎯 Prompt 预览:", Prompt_word.substring(0, 300) + "...");

  // 5. 构建消息
  let messages = [
    {
      role: "system",
      content: "你是 Kimi，由 Moonshot AI 提供的人工智能助手。你擅长理解表单字段的含义，并根据简历内容智能填写表单。你特别擅长处理各种日期格式转换和选项匹配。"
    },
    {
      role: "system",
      content: file_content
    },
    {
      role: "user",
      content: Prompt_word
    }
  ];

  // 6. 调用AI
  console.log("🚀 [步骤5] 调用AI进行智能分析...");
  const completion = await client.chat.completions.create({
    model: "kimi-k2-turbo-preview",
    messages: messages,
    temperature: 0.6,
  });

  const aiResponse = completion.choices[0].message.content;
  console.log("🤖 AI原始返回:", aiResponse);

  // 7. 解析AI返回的JSON
  let result = {};
  try {
    const jsonMatch = aiResponse.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || 
                      aiResponse.match(/(\{[\s\S]*\})/);
    
    if (jsonMatch) {
      result = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      console.log("✅ JSON解析成功");
    } else {
      throw new Error("无法从AI返回中提取JSON");
    }
  } catch (error) {
    console.error("❌ JSON解析失败:", error);
    console.error("AI返回内容:", aiResponse);
    
    // 降级方案：返回基础结构
    result = {
      personalInfo: {},
      education: {},
      workExperience: "",
      skills: "",
      fieldMappings: {}
    };
  }

  // 8. 验证 fieldMappings
  if (!result.fieldMappings) {
    console.warn("⚠️ AI未返回 fieldMappings，创建空对象");
    result.fieldMappings = {};
  }

  // 补全缺失的字段映射
  pageFields.forEach(field => {
    const fieldId = field.id || field.name;
    if (!(fieldId in result.fieldMappings)) {
      result.fieldMappings[fieldId] = "";
      console.log(`⚠️ 字段 "${fieldId}" 缺失映射，已补全为空字符串`);
    }
  });

  console.log("✅ [动态架构] AI解析完成");
  console.log("📦 最终结果:");
  console.log("   - personalInfo:", result.personalInfo);
  console.log("   - fieldMappings 数量:", Object.keys(result.fieldMappings).length);

  return result;
}

/**
 * 🆕 纯AI驱动：让AI全权决策哪些字段要填、填什么
 * @param {string} filename - 简历文件路径
 * @param {Object} pageSnapshot - 完整的页面快照（原始数据）
 * @returns {Promise<Object>} 包含 fillInstructions 的结果对象
 */
async function aiDecideAndFill(filename, pageSnapshot) {
  console.log("🤖 [纯AI驱动] 开始AI全权决策...");
  console.log(`📸 页面信息: ${pageSnapshot.url}`);
  console.log(`📋 表单元素数量: ${pageSnapshot.formElements.length}`);

  // 1. 检查本地文件
  console.log("📂 [步骤1] 检查本地文件...");
  if (!fs.existsSync(filename)) {
    throw new Error(`文件不存在: ${filename}`);
  }
  
  const fileStats = fs.statSync(filename);
  console.log("   ✅ 文件存在，大小:", fileStats.size, "bytes");
  
  if (fileStats.size === 0) {
    throw new Error("文件为空");
  }
  
  // 2. 上传文件到Moonshot
  console.log("📤 [步骤2] 上传文件到Moonshot AI...");
  let file_object;
  try {
    file_object = await client.files.create({
      file: fs.createReadStream(filename),
      purpose: "file-extract",
    });
    console.log("   ✅ 上传成功，文件ID:", file_object.id);
  } catch (error) {
    console.error("   ❌ 上传失败:", error.message);
    throw new Error(`Moonshot文件上传失败: ${error.message}`);
  }
  
  // 3. 提取文件内容
  console.log("📥 [步骤3] 从Moonshot提取文件内容...");
  let file_content;
  try {
    const contentResponse = await client.files.content(file_object.id);
    file_content = await contentResponse.text();
    console.log("   ✅ 内容提取成功");
    console.log("   📏 简历总字符数:", file_content.length);
  } catch (error) {
    console.error("   ❌ 内容提取失败:", error.message);
    throw new Error(`Moonshot内容提取失败: ${error.message}`);
  }

  // 4. 构建完整的页面信息描述（给AI看）
  console.log("🧠 [步骤4] 构建页面完整描述...");
  
  const formElementsDescription = pageSnapshot.formElements.map((element, index) => {
    let desc = `\n元素 ${index + 1}:`;
    desc += `\n  - 标签: ${element.tagName}`;
    desc += `\n  - 类型: ${element.type || '无'}`;
    desc += `\n  - ID: ${element.id || '无'}`;
    desc += `\n  - Name: ${element.name || '无'}`;
    desc += `\n  - Placeholder: ${element.placeholder || '无'}`;
    
    // 关联的label（重要！）
    if (element.associatedLabels && element.associatedLabels.length > 0) {
      desc += `\n  - 关联标签: ${element.associatedLabels.map(l => l.text).join(' | ')}`;
    }
    
    // 周围的文本（上下文）
    if (element.surroundingText) {
      desc += `\n  - 上下文文本: ${element.surroundingText}`;
    }
    
    // 如果是下拉框，列出选项
    if (element.options && element.options.length > 0) {
      const optionsList = element.options.slice(0, 10).map(opt => opt.text || opt.value).join('、');
      desc += `\n  - 可选项: ${optionsList}${element.options.length > 10 ? '（共' + element.options.length + '个）' : ''}`;
    }
    
    // 如果是radio/checkbox组
    if (element.groupElements && element.groupElements.length > 0) {
      desc += `\n  - 选项组: ${element.groupElements.map(g => g.label || g.value).join('、')}`;
    }
    
    desc += `\n  - 是否必填: ${element.required ? '是' : '否'}`;
    desc += `\n  - 当前值: ${element.value || '空'}`;
    
    return desc;
  }).join('\n');

  // 5. 构建纯AI驱动的Prompt
  const Prompt_word = `你是一个智能简历自动填表助手。我给你提供了：
1. 用户的完整简历（上面的文件内容）
2. 一个网页表单的完整信息（下面详细描述）

【网页信息】
- 网站URL: ${pageSnapshot.url}
- 页面标题: ${pageSnapshot.title}
- 页面可见文本（前500字）:
${pageSnapshot.pageText.substring(0, 500)}

【表单元素详细信息】（共 ${pageSnapshot.formElements.length} 个元素）
${formElementsDescription}

【你的任务】
作为AI，你需要**全权决策**：
1. **分析每个表单元素**
   - 通过元素的 label（关联标签）、placeholder（提示文本）、上下文文本来理解这个字段想要什么信息
   - 例如：label是"Date of Birth"，你应该理解这是生日字段
   - 例如：placeholder是"请输入手机号"，你应该理解这是电话字段

2. **决策是否填充**
   - 如果简历中有对应信息，决定填充
   - 如果简历中没有对应信息，决定不填充（跳过）
   - 不要乱填、不要编造信息

3. **决策填充内容**
   - 从简历中提取对应的信息
   - 根据字段类型做格式转换：
     * 如果type是"date"，转换为 YYYY-MM-DD 格式（如 "1998-09-03"）
     * 如果type是"email"，提取邮箱地址
     * 如果type是"tel"或"phone"，提取电话号码
     * 如果type是"number"，提取数字
   
4. **决策如何填充**
   - 对于普通输入框（input type="text/email/tel/date/number"等），使用 "fill" 操作
   - 对于下拉框（select），使用 "select" 操作，并从可选项中选择最匹配的一个
   - 对于单选框/复选框（radio/checkbox），使用 "check" 操作

【返回格式】
请返回一个JSON对象，格式如下：
{
  "analysis": "你对这个表单的整体分析（简短说明）",
  "fillInstructions": [
    {
      "selector": "元素的ID或name（优先使用ID）",
      "action": "操作类型：fill | select | check",
      "value": "要填充的值（从简历中提取）",
      "reason": "你为什么这样决策（简短说明，用于调试）"
    },
    // ... 更多指令
  ]
}

【重要规则】
1. ⚠️ **只返回需要填充的字段**，不要为空值生成指令
2. ⚠️ **selector必须是元素的id或name**，如果都没有就跳过
3. ⚠️ **对于下拉框，value必须是可选项中的一个**（完全匹配或包含匹配）
4. ⚠️ **对于日期字段，必须转换为YYYY-MM-DD格式**
5. ⚠️ **不要为submit、button、hidden类型的元素生成指令**
6. ⚠️ **只根据简历中实际有的信息填写，不要编造**

现在，请仔细分析简历和表单，生成填充指令！`;

  console.log("🎯 Prompt 预览（前500字）:", Prompt_word.substring(0, 500) + "...");

  // 6. 构建消息
  let messages = [
    {
      role: "system",
      content: "你是 Kimi，由 Moonshot AI 提供的人工智能助手。你擅长理解网页表单的结构和含义，能够智能地将简历内容填入合适的表单字段。你特别擅长处理各种日期格式转换、下拉框选项匹配等复杂场景。你会仔细分析每个字段的含义，只填充有把握的信息，不会乱填或编造。"
    },
    {
      role: "system",
      content: file_content
    },
    {
      role: "user",
      content: Prompt_word
    }
  ];

  // 7. 调用AI
  console.log("🚀 [步骤5] 调用AI进行全权决策...");
  const completion = await client.chat.completions.create({
    model: "kimi-k2-turbo-preview",
    messages: messages,
    temperature: 0.6,
  });

  const aiResponse = completion.choices[0].message.content;
  console.log("🤖 AI原始返回:");
  console.log(aiResponse);

  // 8. 解析AI返回的JSON
  let result = {};
  try {
    const jsonMatch = aiResponse.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || 
                      aiResponse.match(/(\{[\s\S]*\})/);
    
    if (jsonMatch) {
      result = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      console.log("✅ JSON解析成功");
    } else {
      throw new Error("无法从AI返回中提取JSON");
    }
  } catch (error) {
    console.error("❌ JSON解析失败:", error);
    console.error("AI返回内容:", aiResponse);
    
    // 降级方案：返回空指令
    result = {
      analysis: "JSON解析失败",
      fillInstructions: []
    };
  }

  // 9. 验证 fillInstructions
  if (!result.fillInstructions || !Array.isArray(result.fillInstructions)) {
    console.warn("⚠️ AI未返回 fillInstructions 或格式错误，创建空数组");
    result.fillInstructions = [];
  }

  // 10. 验证每条指令的完整性
  result.fillInstructions = result.fillInstructions.filter(instruction => {
    if (!instruction.selector) {
      console.warn("⚠️ 指令缺少selector，已过滤:", instruction);
      return false;
    }
    if (!instruction.action) {
      console.warn("⚠️ 指令缺少action，已过滤:", instruction);
      return false;
    }
    if (instruction.value === undefined || instruction.value === null) {
      console.warn("⚠️ 指令缺少value，已过滤:", instruction);
      return false;
    }
    return true;
  });

  console.log("✅ [纯AI驱动] AI决策完成");
  console.log(`📊 AI分析: ${result.analysis || '无'}`);
  console.log(`📦 有效指令数量: ${result.fillInstructions.length}`);
  
  // 打印前5条指令（用于调试）
  if (result.fillInstructions.length > 0) {
    console.log("📋 指令预览（前5条）:");
    result.fillInstructions.slice(0, 5).forEach((inst, index) => {
      console.log(`   ${index + 1}. ${inst.selector} -> ${inst.action} -> ${inst.value}`);
      console.log(`      理由: ${inst.reason}`);
    });
  }

  return result;
}

module.exports = { sendFileToAI, fillFormWithAI, parseDynamicFieldsWithAI, aiDecideAndFill };
