# MBTI 深度性格测评（纯前端静态版）

基于 **React + Vite + TypeScript + Tailwind CSS + ECharts** 构建的纯前端静态单页应用（SPA），无需任何后端服务器，可直接部署至 Cloudflare Pages、Vercel 或 GitHub Pages。

## 核心特性

- **五维 50 题测评**：涵盖 `EI`、`SN`、`TF`、`JP`、`AT` 五个维度，支持 7 级李克特量表、键盘 `1~7` 快捷键及 `localStorage` 断点续答。
- **动态阵营主题与荣格八维雷达图**：随结果自动切换紫 / 绿 / 蓝 / 黄阵营主题，使用 ECharts 绘制荣格八维认知功能能量雷达图。
- **浏览器直连 AI 深度诊断与追问**：支持流式（SSE）打字机输出，内建「⚙️ AI 接口设置」弹窗，默认预填江苏师大模型广场（`https://model.jsnu.edu.cn/v1` / `deepseek-v4-flash`），并支持自定义任意兼容 OpenAI 格式的接口（如 DeepSeek 官方、硅基流动等），配置保存在浏览器 `localStorage` 中。
- **纯前端高清海报导出**：基于 HTML5 Canvas 在浏览器本地生成 `750×1334` 竖版 PNG 分享海报并一键下载。

## 本地开发与构建

```bash
cd frontend
npm install
npm run dev      # 本地预览
npm run build    # 构建静态产物至 frontend/dist
```

如需在构建时注入默认体验 Key（可选），可在 `frontend/.env.local` 中设置：

```env
VITE_DEFAULT_API_KEY=你的API_Key
```

## 静态托管部署指南

### 方式一：Cloudflare Pages（拖拽部署，最简单）

1. 在 `frontend/` 目录执行 `npm run build`，生成 `frontend/dist` 文件夹。
2. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Upload assets**。
3. 直接将 `frontend/dist` 文件夹拖拽上传并发布即可获得永久 HTTPS 域名。

### 方式二：Vercel（关联 GitHub 自动上线）

1. 将本仓库推送至 GitHub。
2. 登录 [Vercel](https://vercel.com/) → **Add New Project** → 导入你的 GitHub 仓库。
3. 在项目配置中设置：
   - **Root Directory**：`frontend`
   - **Build Command**：`npm run build`
   - **Output Directory**：`dist`
4. 点击 **Deploy** 即可自动构建并上线。
