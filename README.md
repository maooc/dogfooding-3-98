# Markdown Notes

一个轻量级的桌面 Markdown 笔记应用，基于 Electron 30 + React 18 构建。

## 功能特性

- 左侧文件树展示笔记目录结构，支持新建/重命名/删除笔记文件和文件夹
- 中间编辑器区域支持 Markdown 实时预览，分屏编辑和预览两个面板
- 右侧可选显示当前笔记的大纲（根据标题层级生成）
- 本地文件系统持久化，数据存储在用户目录下的 `.markdown-notes` 文件夹
- 自动保存，切换笔记时无感保存当前内容

## 技术栈

- Electron 30+ (主进程使用 ES Module)
- React 18 + TypeScript
- 状态管理：React Context + useReducer
- Markdown 解析：marked
- 文件监听：chokidar

## 项目结构

```
markdown-notes/
├── main/                 # 主进程代码
│   ├── index.ts          # 主进程入口
│   ├── file-handlers.ts  # 文件操作 IPC 处理
│   └── watcher.ts        # 文件变更监听
├── renderer/             # 渲染进程代码
│   ├── App.tsx           # 应用主组件
│   ├── FileTree.tsx      # 文件树组件
│   ├── Editor.tsx        # 编辑器组件
│   ├── Preview.tsx       # 预览组件
│   ├── Outline.tsx       # 大纲组件
│   ├── context.tsx       # React Context
│   ├── store.ts          # 状态定义和 reducer
│   ├── styles.css        # 样式文件
│   ├── main.tsx          # 渲染进程入口
│   └── index.html        # HTML 模板
├── preload/              # 预加载脚本
│   └── index.ts          # preload 脚本
├── shared/               # 共享类型定义
│   ├── types.ts          # 类型定义
│   └── api.ts            # API 类型声明
├── package.json
├── tsconfig.json         # 渲染进程 TS 配置
├── tsconfig.main.json    # 主进程 TS 配置
├── tsconfig.node.json    # Vite TS 配置
└── vite.config.ts        # Vite 配置
```

## 安装依赖

```bash
npm install
```

## 开发模式

需要两个终端：

终端 1 - 启动主进程编译监听：
```bash
npm run dev:main
```

终端 2 - 启动渲染进程开发服务器：
```bash
npm run dev:renderer
```

然后启动 Electron：
```bash
npm run start
```

或者使用一条命令（需要安装 concurrently）：
```bash
npm run dev
```

等待编译完成后，在新终端运行：
```bash
npm run start
```

## 生产构建

```bash
npm run build
npm run start
```

## 测试用例

### 创建笔记

1. 点击左侧文件树顶部的 `➕` 按钮
2. 输入笔记名称（默认为"新建笔记.md"）
3. 新笔记自动打开，内容为默认模板

### 编辑内容

1. 在左侧编辑器面板输入 Markdown 内容
2. 右侧预览面板实时显示渲染结果
3. 输入标题（如 `# 标题`），右侧大纲面板自动更新

### 切换笔记

1. 点击左侧文件树中的其他笔记
2. 当前笔记自动保存
3. 选中的笔记打开并显示内容

### 重启验证

1. 关闭应用
2. 重新启动应用
3. 之前创建和编辑的笔记内容仍然存在

### 文件夹操作

1. 点击左侧文件树顶部的 `📁` 按钮创建文件夹
2. 右键点击文件夹，可以：
   - 在文件夹内新建笔记
   - 在文件夹内新建子文件夹
   - 重命名文件夹
   - 删除文件夹

### 大纲导航

1. 打开包含多个标题的笔记
2. 右侧大纲面板显示标题层级
3. 点击大纲项，编辑器自动滚动到对应位置

## 数据存储位置

笔记数据存储在用户主目录下的 `.markdown-notes` 文件夹：

- macOS: `~/.markdown-notes`
- Windows: `C:\Users\<用户名>\.markdown-notes`
- Linux: `~/.markdown-notes`

可以直接在文件管理器中访问和管理这些文件。

## 安全说明

- 主进程与渲染进程通过 preload 脚本通信，不直接暴露 Node.js API
- 文件 I/O 操作全部在主进程完成
- 渲染进程只负责 UI 渲染和用户交互
- 启用 contextIsolation，禁用 nodeIntegration
