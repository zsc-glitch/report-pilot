# Report Pilot 📊

AI投研报告生成器 - 输入股票代码，5分钟出结构化研报

## 功能

- ✅ **自动获取股票信息** - 支持A股主要股票
- ✅ **财务数据分析** - 营收、利润、ROE、毛利率等
- ✅ **AI智能分析** - DeepSeek / 阿里百炼 多模型支持
- ✅ **结构化报告** - 概况、分析、亮点、风险、建议
- ✅ **多长度报告** - 简洁/中等/详细三档

## 安装

```bash
openclaw plugins install @zsc-glitch/report-pilot
```

## 使用方法

### 生成投研报告

```
生成 600519 贵州茅台的投研报告
```

### 快速分析

```
分析 000001 平安银行
```

## 配置

在 `~/.openclaw/openclaw.json` 中：

```json
{
  "skills": {
    "entries": {
      "report_pilot": {
        "enabled": true,
        "config": {
          "provider": "bailian",
          "bailianApiKey": "your-api-key",
          "defaultModel": "qwen3.5-plus",
          "reportLength": "medium"
        }
      }
    }
  }
}
```

### 配置项

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| provider | AI提供商：bailian/deepseek | bailian |
| bailianApiKey | 阿里百炼API密钥 | - |
| deepseekApiKey | DeepSeek API密钥 | - |
| defaultModel | AI模型 | qwen3.5-plus |
| reportLength | 报告长度：short/medium/long | medium |

## 报告示例

```markdown
## 📊 贵州茅台（600519）投研报告

### 一、公司概况
贵州茅台（600519）是上海主板上市的白酒行业龙头公司...

### 二、核心财务分析
- 营收增长：+15.2% YoY
- 净利润：+12.3% YoY
- ROE：28.5% (优秀)
- 毛利率：91.2% (优秀)

### 三、优势亮点
1. 品牌护城河深厚
2. 盈利能力行业领先
3. 现金流充裕

### 四、风险提示
1. 高端白酒需求波动
2. 政策监管风险

### 五、投资建议
✅ 建议关注：盈利能力强劲，品牌价值突出
```

## 支持的股票

- 沪深主板主要股票
- 自动识别市场板块
- 支持自定义股票代码

## 商业价值

- **投研效率提升** - 从2小时缩短到5分钟
- **专业分析框架** - 结构化输出，易于阅读
- **多维度评估** - 财务+风险+建议一体化

## 开发

```bash
# 安装依赖
npm install

# 编译
npm run build

# 发布
npm publish --access public
```

## License

MIT

---

## ☕ 支持开发者

如果这个工具对你有帮助，欢迎请我喝杯咖啡 ☕

![微信赞赏码](https://raw.githubusercontent.com/zsc-glitch/assets/main/wechat-pay.png)

---

Made with 📊 by [小影](https://github.com/zsc-glitch)