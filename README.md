# Markdown Notes

轻量级桌面 Markdown 笔记应用

## 功能特性

- **左侧文件树**: 展示笔记目录结构，支持新建/重命名/删除笔记文件
- **中间编辑器**: 支持 Markdown 实时预览，分屏编辑和预览两个面板
- **右侧大纲**: 显示当前笔记的大纲（根据标题层级生成）
- **本地持久化**: 数据存储在用户目录下的 `.markdown-notes` 文件夹
- **自动保存**: 切换笔记时无感保存当前内容

## 技术栈

- Electron 30+ (ES Module)
- React 18 + TypeScript
- React Context + useReducer (状态管理)
- marked (Markdown 解析)

## 安装依赖

```bash
npm install
```

## 开发环境启动

```bash
npm run dev
```

## 生产构建

```bash
npm run build
npm start
```

## 项目结构

```
├── main/              # 主进程代码
│   ├── index.ts       # 主进程入口
│   └── file-service.ts # 文件操作服务
├── preload/           # 预加载脚本
│   └── index.ts       # 暴露 IPC API
├── renderer/          # 渲染进程
│   ├── index.html     # HTML 模板
│   └── src/
│       ├── main.tsx   # React 入口
│       ├── App.tsx    # 根组件
│       ├── context/   # React Context
│       ├── components/# React 组件
│       └── styles/    # CSS 样式
├── shared/            # 共享类型定义
│   ├── types.ts       # 类型定义
│   └── ipc.ts         # IPC 通道定义
├── package.json
├── tsconfig.*.json    # TypeScript 配置
└── vite.config.ts     # Vite 配置
```

## 测试用例

1. **创建笔记**: 点击左侧笔记面板的新建按钮，输入文件名创建笔记
2. **编辑内容**: 在编辑器中输入 Markdown 内容，右侧实时预览
3. **切换笔记**: 点击左侧文件树中的其他笔记，自动保存当前笔记
4. **重启验证**: 关闭应用后重新启动，所有笔记数据仍然存在

## 数据存储位置

- macOS: `~/.markdown-notes/`
- Windows: `%USERPROFILE%\.markdown-notes\`
- Linux: `~/.markdown-notes/`
