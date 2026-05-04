/**
 * Report Pilot Plugin
 * AI投研报告生成器 - 输入股票代码，输出结构化研报
 */

import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { Type } from "@sinclair/typebox";

// ============ Types ============

interface StockProfile {
  code: string;
  name: string;
  industry: string;
  market: string;
}

interface FinancialData {
  revenue: number;
  netProfit: number;
  totalAssets: number;
  totalEquity: number;
  roe: number;
  grossMargin: number;
  debtRatio: number;
  year: string;
}

interface PluginConfig {
  provider?: "deepseek" | "bailian";
  deepseekApiKey?: string;
  bailianApiKey?: string;
  bailianBaseUrl?: string;
  defaultModel?: string;
  reportLength?: string;
}

// ============ Config Schema ============

const ConfigSchema = Type.Object({
  provider: Type.Optional(Type.String({
    description: "AI 提供商：deepseek 或 bailian"
  })),
  deepseekApiKey: Type.Optional(Type.String({
    description: "DeepSeek API Key"
  })),
  bailianApiKey: Type.Optional(Type.String({
    description: "阿里百炼 API Key"
  })),
  bailianBaseUrl: Type.Optional(Type.String({
    description: "百炼 API 地址",
    default: "https://coding.dashscope.aliyuncs.com/v1"
  })),
  defaultModel: Type.Optional(Type.String({
    description: "AI 模型",
    default: "qwen3.5-plus"
  })),
  reportLength: Type.Optional(Type.String({
    description: "报告长度：short | medium | long",
    default: "medium"
  }))
});

// ============ Mock Data (MVP阶段) ============

async function getStockProfile(code: string): Promise<StockProfile> {
  const profiles: Record<string, StockProfile> = {
    "000001": { code: "000001", name: "平安银行", industry: "银行", market: "深圳主板" },
    "000002": { code: "000002", name: "万科A", industry: "房地产", market: "深圳主板" },
    "600036": { code: "600036", name: "招商银行", industry: "银行", market: "上海主板" },
    "600519": { code: "600519", name: "贵州茅台", industry: "白酒", market: "上海主板" },
    "000858": { code: "000858", name: "五粮液", industry: "白酒", market: "深圳主板" },
    "601318": { code: "601318", name: "中国平安", industry: "保险", market: "上海主板" },
  };
  
  if (profiles[code]) return profiles[code];
  
  return {
    code,
    name: `股票${code}`,
    industry: "未知",
    market: code.startsWith("6") ? "上海主板" : "深圳主板"
  };
}

async function getFinancialData(code: string): Promise<FinancialData[]> {
  const baseMultiplier = parseInt(code) % 100;
  const revenue = 100 + baseMultiplier * 5;
  const netProfit = 15 + baseMultiplier * 0.8;
  
  return [
    {
      year: "2025",
      revenue: revenue * 1.15,
      netProfit: netProfit * 1.12,
      totalAssets: revenue * 8.5,
      totalEquity: revenue * 3.2,
      roe: 12.5 + (baseMultiplier * 0.1),
      grossMargin: 35 + (baseMultiplier * 0.3),
      debtRatio: 88 + (baseMultiplier * 0.1),
    },
    {
      year: "2024",
      revenue: revenue * 1.08,
      netProfit: netProfit * 1.05,
      totalAssets: revenue * 7.8,
      totalEquity: revenue * 2.9,
      roe: 11.8 + (baseMultiplier * 0.1),
      grossMargin: 34 + (baseMultiplier * 0.3),
      debtRatio: 87 + (baseMultiplier * 0.1),
    },
    {
      year: "2023",
      revenue: revenue,
      netProfit: netProfit,
      totalAssets: revenue * 7.2,
      totalEquity: revenue * 2.6,
      roe: 11.2 + (baseMultiplier * 0.1),
      grossMargin: 33 + (baseMultiplier * 0.3),
      debtRatio: 86 + (baseMultiplier * 0.1),
    }
  ];
}

// ============ AI API 调用（支持多提供商） ============

interface AIProvider {
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}

function getAIProvider(config: PluginConfig | undefined): AIProvider | null {
  // 优先使用配置的提供商
  if (config?.provider === "bailian" || config?.bailianApiKey) {
    return {
      name: "bailian",
      baseUrl: config.bailianBaseUrl || "https://coding.dashscope.aliyuncs.com/v1",
      apiKey: config.bailianApiKey || process.env.BAILIAN_API_KEY || "",
      model: config.defaultModel || "qwen3.5-plus"
    };
  }
  
  if (config?.deepseekApiKey || process.env.DEEPSEEK_API_KEY) {
    return {
      name: "deepseek",
      baseUrl: "https://api.deepseek.com",
      apiKey: config?.deepseekApiKey || process.env.DEEPSEEK_API_KEY || "",
      model: config?.defaultModel || "deepseek-chat"
    };
  }
  
  return null;
}

async function callAI(provider: AIProvider, prompt: string): Promise<string> {
  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${provider.apiKey}`
    },
    body: JSON.stringify({
      model: provider.model,
      messages: [
        {
          role: "system",
          content: "你是一位资深投资分析师，擅长从财务数据中提取关键信息，撰写专业、易懂的投研报告。"
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 2000
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API 错误 (${provider.name}): ${response.status} - ${errorText}`);
  }

  const data = await response.json() as { choices: Array<{ message: { content: string } }> };
  return data.choices[0]?.message?.content ?? "生成失败";
}

function buildAnalysisPrompt(profile: StockProfile, financials: FinancialData[], reportLength: string): string {
  const lenMap = { short: "简洁", medium: "中等详细", long: "非常详细" };
  const len = lenMap[reportLength as keyof typeof lenMap] || "中等详细";
  
  const latest = financials[0];
  const prev = financials[1];
  const revenueGrowth = ((latest.revenue - prev.revenue) / prev.revenue * 100).toFixed(1);
  const profitGrowth = ((latest.netProfit - prev.netProfit) / prev.netProfit * 100).toFixed(1);

  return `请为以下股票生成一份${len}的投研报告：

**股票信息**
- 代码：${profile.code}
- 名称：${profile.name}
- 行业：${profile.industry}
- 上市板块：${profile.market}

**财务数据（单位：亿元）**

| 指标 | 2025年 | 2024年 | 同比 |
|------|--------|--------|------|
| 营业收入 | ${latest.revenue.toFixed(1)} | ${prev.revenue.toFixed(1)} | ${revenueGrowth}% |
| 净利润 | ${latest.netProfit.toFixed(1)} | ${prev.netProfit.toFixed(1)} | ${profitGrowth}% |
| ROE | ${latest.roe.toFixed(1)}% | ${prev.roe.toFixed(1)}% | - |
| 毛利率 | ${latest.grossMargin.toFixed(1)}% | ${prev.grossMargin.toFixed(1)}% | - |
| 资产负债率 | ${latest.debtRatio.toFixed(1)}% | ${prev.debtRatio.toFixed(1)}% | - |

输出格式：
## 📊 ${profile.name}（${profile.code}）投研报告
### 一、公司概况
### 二、核心财务分析
### 三、优势亮点
### 四、风险提示
### 五、投资建议`;
}

function generateBasicReport(profile: StockProfile, financials: FinancialData[], reportLength: string): string {
  const latest = financials[0];
  const prev = financials[1];
  const revenueGrowth = ((latest.revenue - prev.revenue) / prev.revenue * 100).toFixed(1);
  const profitGrowth = ((latest.netProfit - prev.netProfit) / prev.netProfit * 100).toFixed(1);

  const roeStatus = latest.roe > 15 ? "⭐优秀" : latest.roe > 10 ? "✓良好" : "⚠一般";
  const debtStatus = latest.debtRatio > 80 ? "⚠较高" : latest.debtRatio > 70 ? "✓正常" : "✅低";
  const marginStatus = latest.grossMargin > 40 ? "⭐优秀" : latest.grossMargin > 25 ? "✓良好" : "⚠一般";

  let advice = "建议观望";
  if (latest.roe > 12 && parseFloat(profitGrowth) > 5) {
    advice = "✅ 建议关注：盈利能力较强，业绩增长稳健";
  } else if (parseFloat(profitGrowth) < 0) {
    advice = "⚠️ 建议谨慎：净利润同比下滑";
  }

  return `## 📊 ${profile.name}（${profile.code}）投研报告

> 🤖 基于财务数据自动生成 | ${new Date().toLocaleString("zh-CN")}

### 一、公司概况

**${profile.name}**（${profile.code}）是${profile.market}上市的${profile.industry}行业公司。

---

### 二、核心财务分析（2025年）

| 指标 | 2025年 | 2024年 | 同比 | 评价 |
|------|--------|--------|------|------|
| 营业收入 | ${latest.revenue.toFixed(1)}亿 | ${prev.revenue.toFixed(1)}亿 | 📈 ${revenueGrowth}% | ${parseFloat(revenueGrowth) > 5 ? "增长良好" : "增长放缓"} |
| 净利润 | ${latest.netProfit.toFixed(1)}亿 | ${prev.netProfit.toFixed(1)}亿 | 📈 ${profitGrowth}% | ${parseFloat(profitGrowth) > 0 ? "盈利改善" : "盈利下滑"} |
| ROE | ${latest.roe.toFixed(1)}% | ${prev.roe.toFixed(1)}% | - | ${roeStatus} |
| 毛利率 | ${latest.grossMargin.toFixed(1)}% | ${prev.grossMargin.toFixed(1)}% | - | ${marginStatus} |

**财务健康度：**
- 资产负债率：${latest.debtRatio.toFixed(1)}%（${debtStatus}）
- 总资产：${latest.totalAssets.toFixed(1)}亿
- 净资产：${latest.totalEquity.toFixed(1)}亿

---

### 三、优势亮点

${latest.roe > 12 ? `✅ **ROE表现优异**：${latest.roe.toFixed(1)}%，资本利用效率高\n` : ""}
${parseFloat(profitGrowth) > 5 ? `✅ **业绩增长稳健**：净利润同比${profitGrowth}%\n` : ""}
${latest.grossMargin > 30 ? `✅ **毛利率良好**：${latest.grossMargin.toFixed(1)}%\n` : ""}
${parseFloat(revenueGrowth) > 10 ? `✅ **营收增速快**：同比${revenueGrowth}%\n` : ""}

---

### 四、风险提示

${latest.debtRatio > 80 ? `⚠️ **负债率偏高**：${latest.debtRatio.toFixed(1)}%\n` : ""}
${parseFloat(profitGrowth) < 0 ? `⚠️ **净利润下滑**：同比${profitGrowth}%\n` : ""}
⚠️ **行业周期性**：${profile.industry}行业受宏观经济影响

---

### 五、投资建议

${advice}

---

*📌 本报告仅供参考，不构成投资建议。投资有风险，决策需谨慎。*`;
}

// ============ Plugin Definition ============

export default definePluginEntry({
  id: "report-pilot",
  name: "Report Pilot",
  description: "AI投研报告生成器 - 输入股票代码，5分钟出结构化研报",
  version: "0.1.0",
  configSchema: ConfigSchema,
  
  register(api: any) {
    const pluginConfig = api.pluginConfig as PluginConfig | undefined;

    // 报告生成工具
    api.registerTool({
      name: "generate_report",
      description: "生成股票投研报告（输入股票代码，输出结构化分析报告）",
      parameters: Type.Object({
        code: Type.String({ description: "股票代码（如：000001、600036）" }),
        reportLength: Type.Optional(Type.String({ 
          description: "报告详细程度：short/medium/long",
          default: "medium"
        }))
      }),
      async execute(_toolCallId: string, params: { code: string; reportLength?: string }) {
        const { code, reportLength = "medium" } = params;
        const provider = getAIProvider(pluginConfig);

        try {
          const profile = await getStockProfile(code);
          const financials = await getFinancialData(code);

          let reportText: string;
          let generatedBy: string;

          if (provider) {
            const prompt = buildAnalysisPrompt(profile, financials, reportLength);
            reportText = await callAI(provider, prompt);
            generatedBy = provider.name;
          } else {
            reportText = generateBasicReport(profile, financials, reportLength);
            generatedBy = "template";
          }

          return {
            content: [
              {
                type: "text",
                text: reportText
              }
            ],
            details: { code, profile, generatedBy }
          };
        } catch (error) {
          return {
            content: [
              {
                type: "text",
                text: `❌ 报告生成失败：${error}`
              }
            ],
            details: { error: true, code }
          };
        }
      }
    });

    // 股票信息查询工具
    api.registerTool({
      name: "stock_info",
      description: "查询股票基本信息和财务数据",
      parameters: Type.Object({
        code: Type.String({ description: "股票代码" })
      }),
      async execute(_toolCallId: string, params: { code: string }) {
        const { code } = params;
        const profile = await getStockProfile(code);
        const financials = await getFinancialData(code);
        const latest = financials[0];

        const infoText = `📈 **${profile.name}**（${profile.code}）

**基本信息**
- 行业：${profile.industry}
- 上市板块：${profile.market}

**2025年核心数据**
- 营业收入：${latest.revenue.toFixed(1)}亿元
- 净利润：${latest.netProfit.toFixed(1)}亿元
- ROE：${latest.roe.toFixed(1)}%
- 毛利率：${latest.grossMargin.toFixed(1)}%
- 资产负债率：${latest.debtRatio.toFixed(1)}%`;

        return {
            content: [
              {
                type: "text",
                text: infoText
              }
            ],
            details: { profile, financials }
          };
      }
    });
  }
});