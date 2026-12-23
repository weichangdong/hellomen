# Netlify 部署指南

项目使用 Vite 构建静态前端，Netlify Function 提供词库 API。词库在构建阶段从 `KyleBing/english-vocabulary` 下载并生成静态 JSON，不依赖 SQLite 或常驻 Node 服务。

## 部署配置

仓库根目录的 `netlify.toml` 已配置：

- 构建命令：`npm run build:netlify`
- 发布目录：`dist`
- Functions 目录：`netlify/functions`
- `/api/*` 到 Function 的路由

在 Netlify 中导入 Git 仓库后，通常无需额外设置。构建阶段需要能够访问 GitHub，以下载上游词库。

## 本地验证

```bash
npm install
npm run build:netlify
```

构建完成后，使用 Netlify CLI 可以本地模拟静态站点和 Functions：

```bash
npx netlify dev
```
