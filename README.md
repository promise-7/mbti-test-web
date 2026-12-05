# MBTI 深度性格测评（纯本地静态版）

基于 **React + Vite + TypeScript + Tailwind CSS + ECharts** 构建的 100% 纯前端本地数据驱动单页应用（SPA），无需任何后端服务或 API Key，打开网页即可秒出深度解析报告，可直接部署至 GitHub Pages、Cloudflare Pages 或 Vercel。

## 核心特性

- **五维 50 题测评**：涵盖 `EI`、`SN`、`TF`、`JP`、`AT` 五个维度，支持 7 级李克特量表、键盘 `1~7` 快捷键及 `localStorage` 断点续答。
- **动态阵营主题与荣格八维雷达图**：随结果自动切换紫 / 绿 / 蓝 / 黄阵营主题，使用 ECharts 绘制荣格八维认知功能能量雷达图。
- **16 型人格深度解析库 + 维度动态微调**：内置全部 16 种人格的深度报告（性格底色、核心优势、潜在盲点、职场学业适配、人际相处模式），并结合实际五维得分百分比生成个性化倾向补充解读。
- **纯前端高清海报导出**：基于 HTML5 Canvas 在浏览器本地生成 `750×1334` 竖版 PNG 分享海报并一键下载。

## 本地开发与构建

```bash
cd frontend
npm install
npm run dev      # 本地预览
npm run build    # 构建静态产物至 frontend/dist
```

## 在线访问（GitHub Pages）

项目已配置 `.github/workflows/deploy.yml`，推送至 `main` 分支后自动构建并发布到：
https://promise-7.github.io/mbti-test-web/
