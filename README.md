# Markdown Notes

轻量级桌面 Markdown 笔记应用，基于 Electron 30 + React 18 + TypeScript 构建。

## 功能特性

- 📁 **左侧文件树**：展示笔记目录，支持新建/重命名/删除笔记
- 📝 **Markdown 编辑器**：分屏实时预览，左边编辑右边预览
- 📑 **大纲视图**：根据标题层级自动生成笔记目录
- 💾 **本地持久化**：数据存储在用户目录下的 `.markdown-notes` 文件夹
- ⚡ **自动保存**：500ms 防抖自动保存，切换笔记时无感保存

## 技术栈

- **主进程**：Electron 30+，ES Module 规范
- **渲染进程**：React 18 + TypeScript
- **状态管理**：React Context + useReducer（无外部状态库）
- **进程通信**：Preload 脚本显式暴露 API，安全隔离
- **Markdown 渲染**：react-markdown + remark-gfm

## 项目结构

```
├── src/
│   ├── main/          # Electron 主进程
│   │   └── index.ts   # 主进程入口 + 文件 I/O 操作
│   ├── preload/       # 预加载脚本
│   │   └── index.ts   # contextBridge 安全暴露 API
│   ├── shared/        # 共享类型定义
│   │   └── types.ts   # TypeScript 类型定义
│   └── renderer/      # React 渲染进程
│       ├── index.html
│       └── src/
│           ├── App.tsx
│           ├── context/       # Context + useReducer 状态管理
│           └── components/    # React 组件
├── package.json
├── tsconfig.json
├── tsconfig.main.json
└── vite.config.ts
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发环境

```bash
npm run dev
```

该命令会同时启动：
- Vite 开发服务器（http://localhost:5173）
- Electron 应用窗口

### 构建生产版本

```bash
npm run build
```

## 测试用例

### 基本功能测试

1. **创建笔记**
   - 点击左侧文件树顶部的 "+" 按钮
   - 输入笔记名称（如 "测试笔记"），按 Enter 确认
   - 验证：新笔记出现在文件树列表中，右侧编辑器显示默认内容

2. **编辑内容**
   - 在左侧编辑面板输入 Markdown 内容：
     ```markdown
     # 标题一
     ## 标题二
     - 列表项 1
     - 列表项 2
     ```
   - 验证：右侧预览面板实时渲染，右侧大纲显示层级标题

3. **切换笔记**
   - 创建第二篇笔记
   - 在文件树中点击第一篇笔记
   - 验证：第一篇笔记内容正确加载，之前编辑的内容未丢失

4. **持久化验证**
   - 关闭应用
   - 重新运行 `npm run dev`
   - 验证：所有笔记和内容仍然存在，数据已持久化到本地

5. **重命名/删除**
   - 鼠标悬停在笔记上，点击铅笔图标重命名
   - 点击垃圾桶图标删除笔记（有确认提示）
   - 验证：文件系统同步更新

## 数据存储位置

笔记文件存储位置：
- macOS: `~/Library/Application Support/markdown-notes/.markdown-notes`
- Windows: `%APPDATA%\markdown-notes\.markdown-notes`
- Linux: `~/.config/markdown-notes/.markdown-notes`

## 技术约束合规性

✅ Electron 30+ 版本，主进程使用 ES Module
✅ React 18 + TypeScript 构建
✅ 仅使用 React Context + useReducer 进行状态管理
✅ 通过 Preload 脚本显式暴露 API，无 full Node.js 访问
✅ 所有文件 I/O 在主进程执行，渲染进程仅负责 UI
✅ 代码分层清晰：main / preload / renderer / shared