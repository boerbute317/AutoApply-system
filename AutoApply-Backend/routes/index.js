var express = require("express");
var router = express.Router();
const multer = require("multer");
const cors = require("cors");
const fs = require("fs");
const { sendFileToAI, fillFormWithAI } = require("../utils/sendFileToAI");

const app = express();

app.use(cors())

// 定义 File 对象
if (typeof globalThis.File === "undefined") {
  const { File } = require("node:buffer");
  globalThis.File = File;
}

const uploadDir = "uploads";
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir); // 文件保存的目录
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname); // 使用原始文件名保存文件
  },
});

const upload = multer({ storage: storage });

app.get("/", (req, res) => {
  res.send("Hello World");
});

// 健康检查路由
app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

app.post("/parse-resume", upload.single("resume"), (req, res) => {
  // 获取前端传来的需要填写的字段对象
  const fields = req.body.fields;
  if (!fields) {
    return res.status(400).json({ error: "Missing fields parameter" });
  }

  // 获取上传的简历文件
  const resumeFile = req.file;
  if (!resumeFile) {
    return res.status(400).json({ error: "No resume file uploaded" });
  }

  //将简历上传给AI进行解析 req.file.filename/req.file.originalname/req.file.path
  sendFileToAI(resumeFile.path, fields)
    .then((result) => {
      // 删除临时上传的文件
      fs.unlink(resumeFile.path, (err) => {
        if (err) {
          console.error("Failed to delete uploaded file", err);
        }
      });

      console.log(result);
      
      // 🔧 修复：AI返回的是JSON字符串，需要先解析
      let parsedResult = result;
      if (typeof result === 'string') {
        try {
          // 尝试提取JSON（AI可能返回带代码块的文本）
          const jsonMatch = result.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || 
                            result.match(/(\{[\s\S]*\})/);
          
          if (jsonMatch) {
            parsedResult = JSON.parse(jsonMatch[1] || jsonMatch[0]);
            console.log('✅ JSON解析成功:', parsedResult);
          } else {
            console.error('❌ 无法从AI响应中提取JSON');
            parsedResult = result; // 保持原样返回
          }
        } catch (error) {
          console.error('❌ JSON解析失败:', error);
          parsedResult = result; // 解析失败则返回原始字符串
        }
      }
      
      // 将解析结果返回给前端
      res.json(parsedResult);
    })
    .catch((error) => {
      console.error("Error calling AI service", error);
      res.status(500).json({ error: "Failed to parse resume" });
    });

  // 读取简历文件内容
  // fs.readFile(resumeFile.path, "utf8", (err, data) => {
  //   if (err) {
  //     return res.status(500).json({ error: "Failed to read resume file" });
  //   }

  // 调用AI服务解析简历内容
  //   axios
  //     .post(AI_SERVICE_URL, {
  //       resumeContent: data,
  //       fields: fields,
  //     })
  //     .then((response) => {
  // 假设AI服务返回的是一个对象，包含解析后的字段值
  //       const parsedFields = response.data;

  // 删除临时上传的文件
  //       fs.unlink(resumeFile.path, (err) => {
  //         if (err) {
  //           console.error("Failed to delete uploaded file", err);
  //         }
  //       });

  // 返回解析结果给前端
  //       res.json(parsedFields);
  //     })
  //     .catch((error) => {
  //       console.error("Error calling AI service", error);
  //       res.status(500).json({ error: "Failed to parse resume" });
  //     });
  // });
});

// 🆕 纯AI驱动路由：让AI全权决策
app.post("/ai-decide-and-fill", upload.single("resume"), async (req, res) => {
  console.log("🤖 [纯AI驱动] 收到完整页面快照");

  // 获取简历文件
  const resumeFile = req.file;
  if (!resumeFile) {
    return res.status(400).json({ error: "No resume file uploaded" });
  }

  // 获取完整页面快照
  let pageSnapshot = null;
  try {
    pageSnapshot = JSON.parse(req.body.pageSnapshot || "{}");
    console.log(`📸 页面快照信息:`);
    console.log(`   - URL: ${pageSnapshot.url}`);
    console.log(`   - 标题: ${pageSnapshot.title}`);
    console.log(`   - 表单元素: ${pageSnapshot.formElements?.length || 0} 个`);
    console.log(`   - 页面文本: ${pageSnapshot.pageText?.length || 0} 字符`);
    console.log(`   - HTML结构: ${pageSnapshot.htmlStructure?.length || 0} 个容器`);
  } catch (error) {
    console.error("解析页面快照失败:", error);
    return res.status(400).json({ error: "Invalid pageSnapshot parameter" });
  }

  if (!pageSnapshot.formElements || pageSnapshot.formElements.length === 0) {
    return res.status(400).json({ error: "Empty pageSnapshot.formElements" });
  }

  console.log("📄 简历文件:", resumeFile.originalname);

  try {
    // 调用纯AI驱动方法
    const { aiDecideAndFill } = require("../utils/sendFileToAI");
    const result = await aiDecideAndFill(resumeFile.path, pageSnapshot);

    // 删除临时文件
    fs.unlink(resumeFile.path, (err) => {
      if (err) {
        console.error("Failed to delete uploaded file", err);
      }
    });

    console.log("✅ [纯AI驱动] AI决策完成");
    console.log(`📦 返回 ${result.fillInstructions?.length || 0} 条填充指令`);

    // 返回结果
    res.json(result);
  } catch (error) {
    console.error("❌ [纯AI驱动] 失败:", error);

    // 删除临时文件
    fs.unlink(resumeFile.path, (err) => {
      if (err) {
        console.error("Failed to delete uploaded file", err);
      }
    });

    res.status(500).json({
      error: "Failed to execute AI-driven filling",
      message: error.message
    });
  }
});

// 🆕 新增路由：AI智能填写表单
app.post("/fill-form-with-ai", upload.single("resume"), (req, res) => {
  console.log("🤖 [AI智能填写] 收到请求");

  // 获取简历文件
  const resumeFile = req.file;
  if (!resumeFile) {
    return res.status(400).json({ error: "No resume file uploaded" });
  }

  // 获取表单字段列表
  let formFields = [];
  try {
    formFields = JSON.parse(req.body.formFields || "[]");
    console.log(`📋 检测到 ${formFields.length} 个表单字段`);
  } catch (error) {
    console.error("解析表单字段失败:", error);
    return res.status(400).json({ error: "Invalid formFields parameter" });
  }

  if (formFields.length === 0) {
    return res.status(400).json({ error: "Empty formFields parameter" });
  }

  // 获取字段模板
  let fieldsTemplate = {};
  try {
    fieldsTemplate = JSON.parse(req.body.fields || "{}");
  } catch (error) {
    console.error("解析字段模板失败:", error);
    return res.status(400).json({ error: "Invalid fields parameter" });
  }

  // 🆕 获取用户手动填写的数据
  let manualData = null;
  try {
    manualData = JSON.parse(req.body.manualData || "null");
    if (manualData) {
      console.log("📝 检测到手动填写数据:");
      console.log("   - 个人信息:", Object.keys(manualData.personalInfo || {}).length, "个字段");
      console.log("   - 教育背景:", Object.keys(manualData.education || {}).length, "个字段");
      console.log("   - 工作经验:", (manualData.workExperience || []).length, "条");
      console.log("   - 技能:", Object.keys(manualData.skills || {}).length, "个字段");
    }
  } catch (error) {
    console.error("解析手动数据失败:", error);
    // 不返回错误，继续处理（手动数据是可选的）
  }

  console.log("📄 简历文件:", resumeFile.originalname);
  console.log("📝 待填写字段:", Object.keys(fieldsTemplate).filter(k => !k.endsWith('_options')));

  // 🆕 调用增强的AI填写方法
  fillFormWithAI(resumeFile.path, formFields, fieldsTemplate, manualData)
    .then((result) => {
      // 删除临时文件
      fs.unlink(resumeFile.path, (err) => {
        if (err) {
          console.error("Failed to delete uploaded file", err);
        }
      });

      console.log("✅ [AI智能填写] 完成");
      console.log("📦 返回数据:", result);

      // 返回填写结果
      res.json(result);
    })
    .catch((error) => {
      console.error("❌ [AI智能填写] 失败:", error);

      // 删除临时文件
      fs.unlink(resumeFile.path, (err) => {
        if (err) {
          console.error("Failed to delete uploaded file", err);
        }
      });

      res.status(500).json({ 
        error: "Failed to fill form with AI",
        message: error.message 
      });
    });
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = router;
