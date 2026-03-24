# Vue Form Craft 项目结构注解

> AI 驱动的 Vue 3 表单工具，支持可视化拖拽设计器（FormDesign）和 Schema 驱动渲染器（FormRender）。

---

## 目录结构总览

```
vue-form-craft-master/
├── pnpm-workspace.yaml          # pnpm monorepo 工作空间配置
├── package.json                  # 根目录 package.json，定义全局依赖和 scripts
├── README.md                     # 项目介绍文档
├── lib/                          # 【核心库】npm 包源码
├── play/                         # 【Playground】本地调试/演示环境
└── docs/                         # 【文档站】VitePress 文档网站
```

---

## 根目录文件

### `pnpm-workspace.yaml`

```yaml
packages:
  - 'lib'
  - 'play'
  - 'docs'
```

**作用**：声明这是一个 pnpm workspace monorepo，三个子包分别对应核心库、Playground 和文档站。根目录的 `node_modules` 会被链接到各子包，实现依赖共享。

### `package.json`（根）

```json
{
  "private": true, // 根包不发布
  "type": "module",
  "scripts": {
    "dev": "pnpm -C play dev", // 启动 playground
    "build": "pnpm -C lib build", // 构建核心库
    "test": "pnpm -C lib test", // 运行单元测试
    "release": "pnpm -C lib release", // 发布到 npm
    "docs:dev": "pnpm -C docs dev", // 启动文档站
    "docs:build": "pnpm -C docs build",
    "docs:preview": "pnpm -C docs preview",
    "docs:release": "node releaseDocs.js",
    "clear": "find . -type d -name 'node_modules' -exec rm -rf {} \\;"
  }
}
```

**核心依赖**（Workspace 共享）：

| 依赖                                    | 用途                                         |
| --------------------------------------- | -------------------------------------------- |
| `vue` ^3.5                              | Vue 3 框架                                   |
| `element-plus` ^2.11                    | 默认 UI 库（Element Plus 适配器）            |
| `ant-design-vue` ^4.2                   | 可选 UI 库（Ant Design Vue 适配器）          |
| `@guolao/vue-monaco-editor` ^1.6        | 代码编辑器组件（FunctionEditor、CodeEditor） |
| `vuedraggable-es-fix`                   | 拖拽排序功能（设计器中拖拽组件）             |
| `lodash`                                | 工具函数库                                   |
| `axios`                                 | HTTP 请求（AI 功能调用）                     |
| `@langchain/core` + `@langchain/openai` | AI/LLM 集成（LangChain）                     |
| `shiki`                                 | 语法高亮（代码展示）                         |

**开发依赖**：

| 依赖                                               | 用途                         |
| -------------------------------------------------- | ---------------------------- |
| `vite` ^5.0                                        | 构建工具                     |
| `vitest` ^2.1                                      | 单元测试                     |
| `typescript` ~5.3                                  | TypeScript 支持              |
| `eslint` + `eslint-plugin-vue`                     | 代码检查                     |
| `prettier` + `@ianvs/prettier-plugin-sort-imports` | 代码格式化（带 import 排序） |
| `sass` ~1.32                                       | SCSS 样式预处理              |
| `vite-plugin-dts`                                  | 自动生成 TypeScript 声明文件 |
| `vite-plugin-libcss`                               | 库模式 CSS 抽取              |

---

## `lib/` — 核心库

> 这是 npm 包 `vue-form-craft` 的源码。通过 `pnpm build` 打包后输出到 `dist/` 目录。

### `lib/package.json`

```json
{
  "name": "vue-form-craft",
  "version": "5.0.0",
  "private": false, // 发布到 npm
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "types": "./dist/index.d.ts"
    },
    "./global": "./global.d.ts", // TypeScript 全局类型声明
    "./dev": "./src/index.ts" // 开发时直接引用源码（playground 用）
  }
}
```

**peerDependencies**：

- `vue`: ^3.5.0
- `element-plus`: ^2.11.0
- `@guolao/vue-monaco-editor`: ^1.5.2

### `lib/vite.config.ts`

```ts
plugins: [vue(), dts(), libCss()]
build: {
  lib: {
    entry: 'src/index.ts',
    name: 'VueFormCraft',    // UMD 全局变量名
    fileName: 'index'
  },
  rollupOptions: {
    external: ['vue', 'element-plus', 'ant-design-vue'],  // 不打包这些依赖
    output: {
      globals: { vue: 'Vue', 'element-plus': 'ElementPlus', 'ant-design-vue': 'Antd' }
    }
  }
}
```

**要点**：

- 使用 `vite-plugin-dts` 自动生成 `.d.ts` 声明文件，输出到 `dist/`
- `libCss()` 插件将 CSS 从 JS 中抽取出来
- `external` 将 Vue、Element Plus、Ant Design Vue 设为外部依赖，不打入包中

### `lib/tsconfig.json`

```json
{
  "extends": "@vue/tsconfig/tsconfig.dom.json",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] },
    "types": ["vite/client", "element-plus/global"]
  },
  "include": ["src", "vite.config.ts", "vitest.setup.ts"]
}
```

**要点**：`"paths": { "@/*": ["./src/*"] }` 使得 `@/` 路径别名指向 `src/` 目录。

---

### `lib/src/` — 源码目录

```
lib/src/
├── index.ts                      # 库的主入口文件
├── install.ts                    # Vue 插件安装器
├── symbol.ts                     # provide/inject 注入键（Symbol）
├── style.scss                    # 全局样式
│
├── types/
│   ├── index.ts                 # 核心类型定义（FormSchema、FormItemType、FormInstance 等）
│   └── uiAdapter.ts             # UI 适配器接口定义
│
├── hooks/
│   ├── index.ts                 # hooks 统一导出
│   ├── useFormInstance.ts       # 获取 FormInstance 实例
│   ├── useDesignInstance.ts     # 获取 DesignInstance 实例
│   ├── useGlobals.ts            # 获取全局配置（elements、ai、request 等）
│   ├── useElements.ts           # 获取元素注册表
│   ├── useUI.ts                 # 获取当前 UI 适配器
│   ├── useRequest.ts           # HTTP 请求（支持注入或 fetch fallback）
│   ├── useSelect.ts            # Select/Cascader 远程数据加载
│   └── useAi.ts                # AI 生成 Schema
│
├── components/
│   ├── index.ts                # 组件统一导出
│   ├── FormRender/
│   │   ├── index.vue           # FormRender 主组件（Schema 渲染器）
│   │   └── FormItemGroup/
│   │       ├── index.vue       # 递归表单项分组渲染器
│   │       ├── FormItem.vue    # 单个表单项渲染器
│   │       ├── CanvasItem.vue  # 设计模式下的表单项（可拖拽）
│   │       └── CanvasGroup.vue # 设计模式下的分组容器
│   ├── FormDesign/
│   │   ├── index.vue           # FormDesign 主组件（可视化设计器）
│   │   ├── Main/
│   │   │   ├── index.vue       # 主区域布局（Header + Content）
│   │   │   ├── Header/
│   │   │   │   ├── index.vue   # 设计器顶部工具栏（保存、预览、导出等）
│   │   │   │   ├── Preview.vue # 预览模式
│   │   │   │   └── Json/
│   │   │   │       ├── index.vue   # JSON 编辑面板
│   │   │   │       ├── Edit.vue    # Monaco Editor JSON 编辑器
│   │   │   │       └── config.ts   # 配置
│   │   │   ├── Canvas/
│   │   │   │   └── index.vue   # 表单设计画布（拖放区域）
│   │   │   └── AttrPanel/
│   │   │       ├── index.vue   # 右侧属性面板容器
│   │   │       └── Attr.vue    # 属性表单渲染
│   │   ├── SideBar/
│   │   │   ├── index.vue       # 左侧边栏（菜单 + 内容区）
│   │   │   ├── menus.ts        # 侧边栏菜单配置
│   │   │   ├── List.vue        # 组件列表（可拖拽组件面板）
│   │   │   ├── Template.vue    # 预设模板面板
│   │   │   ├── History.vue     # 历史记录面板（undo/redo）
│   │   │   ├── Outline.vue     # 表单大纲/结构树面板
│   │   │   └── AI/
│   │   │       ├── index.vue    # AI 生成面板
│   │   │       └── Welcome.vue  # AI 欢迎/引导页
│   │   └── __tests__/
│   │       ├── preview.test.ts  # 预览功能测试
│   │       ├── menu.test.ts     # 菜单功能测试
│   │       └── history.test.ts  # 历史记录测试
│   ├── customComponents/
│   │   ├── index.ts            # 注册所有设计时配置表单组件
│   │   ├── InitialValues.vue  # 初始值配置组件
│   │   ├── GlobalStyle.vue    # 表单全局样式配置
│   │   ├── StyleEditor/       # 样式编辑器（MarginInput、UnitInput 等子组件）
│   │   ├── JsExpr.vue        # JS 表达式编辑器
│   │   ├── Rules/             # 校验规则配置
│   │   ├── Linkages/          # 表单联动配置
│   │   ├── Basic/             # 通用基础配置表单
│   │   └── Options/           # 选项配置（Select/Radio/Checkbox 等）
│   ├── Tree/                  # 树形组件（用于 Outline 大纲面板）
│   │   ├── index.vue
│   │   └── TreeNode.vue
│   ├── Icon/
│   │   ├── index.vue          # SVG 图标组件（按名称渲染）
│   │   ├── icons/             # 80+ SVG 图标定义文件
│   │   └── ElementIcon.ts     # Element Plus 图标包装
│   └── CodeHighLight.vue     # 代码语法高亮组件（基于 shiki）
│
├── elements/                   # 【核心】30+ 表单元素定义
│   ├── index.ts               # 统一导出所有元素
│   ├── Input/                 # 输入框
│   │   ├── index.ts           # 元素定义（title、component、attrSchema、render）
│   │   ├── Input.vue          # 渲染组件
│   │   └── attrSchema.ts      # 属性配置 Schema
│   ├── Password/              # 密码输入框
│   ├── TextArea/              # 多行文本
│   ├── InputNumber/           # 数字输入框
│   ├── Select/                # 下拉选择
│   ├── Radio/                 # 单选框
│   ├── Checkbox/              # 多选框
│   ├── Cascader/             # 级联选择
│   ├── DatePicker/           # 日期选择器
│   ├── Slider/               # 滑块
│   ├── Switch/               # 开关
│   ├── Rate/                 # 评分
│   ├── Upload/               # 文件上传
│   ├── ColorPicker/         # 颜色选择器
│   ├── Tag/                  # 标签
│   ├── VerifyCode/          # 验证码（图片验证）
│   ├── Esign/               # 电子签名
│   ├── Alert/               # 警告提示
│   ├── Divider/             # 分割线
│   ├── Card/                # 卡片布局
│   ├── Collapse/            # 折叠面板
│   ├── Tabs/                // 标签页
│   ├── Grid/                # 栅格布局
│   ├── Inline/              # 行内布局
│   ├── Title/               # 标题
│   ├── Text/                # 文本
│   ├── FormList/            # 自增列表（数组字段收集）
│   ├── CodeEditor/          # Monaco 代码编辑器
│   ├── FunctionEditor/      # JS 函数编辑器
│   │   ├── FunctionEditor.vue
│   │   └── formatCode.ts     # 代码格式化
│   ├── ObjGroup/            # 对象分组（嵌套对象字段）
│   └── Custom/              # 自定义组件占位符
│
├── uiAdapter/                 # 【核心】UI 库适配器
│   ├── index.ts             # 统一导出
│   ├── ElementPlusAdapter.ts # Element Plus 适配器（~403 行）
│   └── AntdAdapter.ts       # Ant Design Vue 适配器（~824 行）
│
├── hooks/                    # Vue Composition API Hooks
│   ├── (同上)
│
├── config/                   # 配置 Schema
│   ├── index.ts
│   ├── initSchema.ts        # 表单初始 Schema（空模板）
│   └── formAttrSchema.ts    # 表单属性配置 Schema（labelWidth、size 等）
│
├── utils/                   # 工具函数
│   ├── index.ts            # 统一导出
│   ├── deepParse.ts        # 【核心】运行时表达式解析（`{{ }}` 模板语法）
│   ├── parseRules.ts       # 【核心】校验规则解析（RuleItem → FormItemRule）
│   ├── getDataByPath.ts    # 路径取值（支持 `a.b[0].c` 语法）
│   ├── setDataByPath.ts    # 路径设值
│   ├── parsePath.ts        # 路径字符串解析
│   ├── filterExpressions.ts # 过滤 Schema 中的表达式（用于代码高亮）
│   ├── isRegexString.ts    # 判断是否为正则字符串
│   ├── parseRegexString.ts # 解析正则字符串
│   ├── recursionDelete.ts  # 递归删除空值
│   ├── designUtils.ts      # 设计器工具函数
│   ├── getRandomId.ts     # 生成随机 ID（designKey）
│   ├── wait.ts            # 异步等待
│   ├── ns.ts              # CSS 类名命名空间（`ns('foo')` → `form-render-foo`）
│   ├── testUtils.ts       # 测试工具函数
│   ├── _test_/            # 单元测试文件
│   │   ├── deepParse.test.ts
│   │   ├── parseRules.test.ts
│   │   └── dataByPath.test.ts
│
├── templates/               # 【核心】预设表单模板
│   ├── index.ts            # 模板分类汇总（常见表单、功能案例、联动案例、组件配置）
│   ├── login.ts            # 登录表单模板
│   ├── register.ts         # 注册表单模板
│   ├── userProfile.ts      # 用户信息模板
│   ├── searchFilter.ts     # 搜索筛选模板
│   ├── addressContact.ts   # 地址联系人模板
│   ├── orderInvoice.ts     # 订单发票模板
│   ├── fileUpload.ts       # 文件上传模板
│   ├── dateRangeBooking.ts # 日期预约模板
│   ├── satisfaction.ts    # 满意度调查模板
│   ├── bugGood.ts          # 商品购买模板
│   ├── formList.ts         # 自增组件模板
│   ├── valueLinkage.ts     # 数据联动模板
│   ├── advancedLinkage.ts   # 高级联动模板
│   ├── eventLinkage.ts     # 事件联动模板
│   ├── funcAttr.ts         # 函数属性传递模板
│   ├── aliEcs.ts           # 阿里云 ECS 申请模板
│   ├── __tests__/          # 模板单元测试
│   │   ├── valueLinkage.test.ts
│   │   ├── satisfaction.test.ts
│   │   ├── formList.test.ts
│   │   └── bugGood.test.ts
│
└── global.d.ts             # 全局 TypeScript 类型声明
```

---

### `lib/src/` 核心文件详解

#### `index.ts` — 库的导出入口

```ts
import install from './install'

export default { install }                    // Vue 插件
export { FormRender, FormDesign }            // 两大核心组件
export { useFormInstance }                   // 组合式函数
export { ElementPlusAdapter, AntdAdapter }   // UI 适配器
export type { FormSchema, FormItemType, FormInstance, ... }  // 类型导出
```

#### `install.ts` — Vue 插件安装器

```ts
export default (app: App, options: Options = {}) => {
  // 1. 注入全局配置（elements 合并扩展元素）
  app.provide($globals, { ...options, elements: { ...elements, ...options.extendElements } })

  // 2. 注入 UI 适配器（默认 Element Plus）
  const uiAdapter = options.ui || ElementPlusAdapter
  app.provide($uiAdapter, uiAdapter)

  // 3. 注入 CSS 变量（适配不同 UI 库的颜色主题）
  uiAdapter.injectCssVars?.()

  // 4. 注册设计时配置组件（FormDesign-* 系列组件）
  customComponents(app)

  // 5. 注册全局组件
  app.component('FormRender', FormRender)
  app.component('FormDesign', FormDesign)
}
```

#### `symbol.ts` — 注入键

使用 Vue 的 `InjectionKey` + `Symbol` 避免命名冲突：

```ts
export const $globals = Symbol() // 全局配置注入键
export const $formInstance = Symbol() // 表单实例注入键
export const $designInstance = Symbol() // 设计器实例注入键
export const $uiAdapter = Symbol() // UI 适配器注入键
```

#### `types/index.ts` — 核心类型

**`FormSchema`** — 表单顶层配置：

```ts
{
  labelWidth?: number,
  labelAlign?: 'top' | 'left' | 'right',
  size?: 'default' | 'small' | 'large',
  initialValues?: Record<string, any>,   // 初始值
  items?: FormItemType[],               // 表单项列表
  submitBtn?: boolean,
  resetBtn?: boolean,
  styleBlock?: string,                  // 自定义 CSS
  // ...
}
```

**`FormItemType`** — 单个表单项配置：

```ts
{
  name: string,                         // 字段名（唯一标识，支持嵌套 path）
  label?: string,
  component: string,                    // 组件名称（'Input'、'Select' 等）
  componentProps?: Record<string, any>, // 组件属性
  required?: boolean,
  rules?: RuleItem[],                   // 校验规则
  when?: boolean | string,              // 条件显示
  show?: boolean | string,              // 条件显示
  linkages?: FormLinkage[],             // 表单联动
  items?: FormItemType[],               // 嵌套子项（容器型组件）
  // ...
}
```

**`RuleItem`** — 校验规则：

```ts
{ type: 'required' | 'min' | 'max' | 'pattern' | 'builtin' | 'enum' | 'custom' | 'jsExpr', value?: any, message?: string, trigger?: 'blur' | 'change' }
```

**`FormLinkage`** — 表单联动：

```ts
{ target: string, type: 'attr' | 'data', condition?: any, value?: any, path?: string }
```

**`FormElement`** — 元素定义：

```ts
{
  title: string,           // 显示名称
  component: string,       // 组件名（与 FormItemType.component 对应）
  render: Component,       // 渲染组件
  icon: string | Component,
  type: 'basic' | 'layout' | 'assist' | 'high',
  order: number,
  attrSchema: FormSchema,   // 属性配置表单 Schema
}
```

**`FormInstance`** — 表单实例 API（通过 `useFormInstance()` 获取）：

- `getValues()` / `setValues()` / `getFieldValue()` / `setFieldValue()`
- `validate()` / `resetFields()` / `submit()`
- `getSchema()` / `getSelectData()` / `getContext()`
- `updateSelectData()` / `setFieldAttr()`

**`DesignInstance`** — 设计器实例 API（通过 `useDesignInstance()` 获取）：

- `getSchema()` / `setSchema()` / `recordHistory()`
- `getHistory()` / `handleHistoryBack()` / `handleHistoryForward()`
- `addItem()` / `setNodeByKey()` / `getNodeByKey()`
- `setCurrentKey()` / `getCurrentKey()` / `setHoverKey()` / `getHoverKey()`

#### `uiAdapter/` — UI 库适配器

适配器模式的核心是定义 `UIAdapter` 接口，两套实现分别包装 Element Plus 和 Ant Design Vue：

```ts
interface UIAdapter {
  Form: Component
  FormItem: Component
  Input: Component
  Select: Component
  // ... 所有用到的 UI 组件

  Message: { success/error/warning/info: (options) => void }
  Modal: { confirm: (options) => void }

  injectCssVars?: () => void   // 注入 CSS 变量
}
```

**ElementPlusAdapter.ts**（~403 行）：

- 导入所有 `El*` 组件
- 包装为统一接口
- 通过 `injectCssVars` 注入 Element Plus 的 CSS 变量

**AntdAdapter.ts**（~824 行）：

- 导入所有 Ant Design Vue 组件
- 处理两个 UI 库 API 差异（如 `labelPosition` vs `layout`）
- 日期选择器的处理差异

#### `hooks/` — 组合式函数

| Hook                | 作用                                                                    |
| ------------------- | ----------------------------------------------------------------------- |
| `useFormInstance`   | 从 inject 获取 FormInstance 实例                                        |
| `useDesignInstance` | 从 inject 获取 DesignInstance 实例                                      |
| `useGlobals`        | 获取全局配置（elements、ai、request）                                   |
| `useElements`       | 获取已注册的元素注册表                                                  |
| `useUI`             | 获取当前 UI 适配器                                                      |
| `useRequest`        | HTTP 请求（有注入用注入，无则 fallback 到 fetch）                       |
| `useSelect`         | Select/Cascader 远程数据加载（debounce 300ms，支持 static/remote 模式） |
| `useAi`             | AI 生成 Schema（基于 AbortController 取消请求）                         |

#### `utils/deepParse.ts` — 表达式解析引擎

运行时解析 `{{ }}` 模板表达式的核心工具：

```ts
// 支持整段表达式和内嵌表达式
deepParse('用户名: {{ $values.username }}', { $values: { username: 'Tom' } })
// → "用户名: Tom"

// 表达式上下文变量：
// $values     — 表单当前值
// $selectData — Select 原始数据
// $instance   — FormInstance（可调用 getFieldValue 等方法）
// $self       — 当前字段值
```

**性能优化**：使用 `Map<string, Function>` 缓存 `new Function()` 实例，限制缓存大小为 500 条。

#### `utils/parseRules.ts` — 校验规则转换

将 `RuleItem[]`（Schema 层）转换为 Element Plus 的 `FormItemRule[]`：

- `required` → `{ required: true, message }`
- `min`/`max` → `{ min/max: value, message }`
- `pattern` → `{ pattern: RegExp, message }`
- `builtin` → 内建规则（如 `email`、`url`）
- `enum` → `{ type: 'enum', enum: [...], message }`
- `custom` → `{ validator: (rule, value, callback) => {...} }`
- `jsExpr` → `{ validator: (rule, value, callback) => { eval(jsExpr) } }`

#### `elements/` — 元素系统

每个元素的目录结构一致：

```
ElementName/
├── index.ts          # 元素定义对象（FormElement 类型）
├── Component.vue     # 渲染组件（Vue SFC）
└── attrSchema.ts     # 属性配置 Schema（用于右侧属性面板）
```

示例（Input 元素）：

```ts
// index.ts
export default {
  title: '输入框',
  component: 'Input', // 组件名，FormItemType.component 对应此值
  icon: 'input', // 图标名
  type: 'basic', // basic | layout | assist | high
  order: 1, // 排序顺序
  attrSchema: {
    /* Schema */
  },
  render: Input // 渲染组件
}
```

**元素分类**：

| 类型     | 说明       | 示例                                           |
| -------- | ---------- | ---------------------------------------------- |
| `basic`  | 基础表单项 | Input, Select, DatePicker, Upload              |
| `layout` | 布局组件   | Grid, Collapse, Tabs, Card                     |
| `assist` | 辅助展示   | Title, Text, Divider, Alert                    |
| `high`   | 高级组件   | FormList, CodeEditor, FunctionEditor, ObjGroup |

---

## `play/` — Playground（本地调试环境）

> 本地演示和调试表单设计器/渲染器。通过 `pnpm dev` 启动。

```
play/
├── package.json
├── vite.config.ts          # 别名配置 @ -> ../lib/src
├── src/
│   ├── main.ts             # 应用入口（注入 AI 函数和 UI 适配器）
│   ├── App.vue             # 根组件（RouterView）
│   ├── router/
│   │   └── index.ts        # 路由配置（/form-design、/form-render）
│   ├── views/
│   │   ├── FormDesign.vue  # FormDesign 演示页
│   │   └── FormRender.vue  # FormRender 演示页
│   ├── components/
│   │   └── uiToggle.vue    # UI 库切换按钮（Element Plus ↔ Ant Design Vue）
│   ├── utils/
│   │   ├── ai.ts           # AI 调用工具（axios 封装，支持取消）
│   │   ├── localAi.ts      # 本地 AI 实现（示例代码）
│   │   └── cozeAi.ts      # Coze Bot AI 实现
│   ├── uiConfig.ts         # UI 适配器配置映射
│   └── assets/
│       ├── main.css
│       ├── base.css
│       └── logo.svg
```

### `play/src/main.ts`

```ts
app.use(VueFormCraft, {
  ai, // 注入 AI 生成函数
  ui: uiConfig[ui].adapter // 切换 UI 适配器（?ui=el 或 ?ui=antd）
})
```

### `play/src/uiConfig.ts`

```ts
export const uiConfig = {
  el: { text: 'Element Plus', adapter: ElementPlusAdapter },
  antd: { text: 'Ant Design Vue', adapter: AntdAdapter }
}
```

---

## `docs/` — VitePress 文档站

> 通过 `pnpm docs:dev` 启动。部署在 https://elin521.cn:3006/

```
docs/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.md            # 首页（VitePress home layout）
│   ├── introduce.md        # 介绍页
│   ├── dev.md             # 开发指南
│   ├── schema.md          # Schema 说明
│   ├── rules.md           # 校验规则
│   ├── linkage.md         # 表单联动
│   ├── ai.md             # AI 功能
│   ├── dark.md           # 暗黑模式
│   ├── extend.md         # 扩展组件
│   ├── extendMd.md       # Markdown 扩展
│   ├── extendTransfer.md # Transfer 扩展
│   ├── extendOther.md    # 其他扩展
│   ├── style-editor.md   # 样式编辑器
│   ├── interface.md       # 接口文档
│   ├── use.md            # Hooks 使用
│   ├── lowCode.md        # 低代码集成
│   ├── advice.md         # 使用建议
│   ├── form-design.md    # 设计器文档
│   ├── form-design-doc.md
│   ├── form-render-doc.md
│   ├── custom-component.md
│   ├── components/        # 各组件文档（按组件分目录）
│   │   ├── index.md      # 组件总览
│   │   ├── input.md
│   │   ├── select.md
│   │   ├── date-picker.md
│   │   ├── grid.md
│   │   ├── tabs.md
│   │   ├── form-list.md
│   │   ├── code-editor.md
│   │   └── ... (30+ 个组件文档)
│   ├── teach/            # 教程文档
│   │   ├── vmodel.md
│   │   ├── submit.md
│   │   ├── func.md
│   │   ├── event.md
│   │   └── deepName.md
│   ├── public/
│   │   └── _redirects    # 路由重定向配置（Netlify）
│   └── assets/           # 文档图片资源
├── demo/                 # 文档中的演示 Vue 文件
│   ├── FormDesignPage.vue
│   ├── FormRender.vue
│   ├── StyleEditorDemo.vue
│   ├── RuleDemo.vue
│   ├── linkageDemo/       # 联动演示（linkage1-5, linkageFormlist）
│   └── teach/            # 教程演示
└── .vitepress/
    ├── config.ts         # VitePress 配置文件（侧边栏、导航等）
    ├── theme/
    │   ├── index.ts      # 主题配置（注册 VueFormCraft + AI + request）
    │   ├── Layout.vue    # 自定义布局
    │   ├── request.ts    # 文档站专用请求函数
    │   ├── ai.ts         # 文档站专用 AI 函数
    │   ├── custom.css   # 自定义样式
    │   └── extendElements/  # 文档站扩展组件示例（Transfer）
    │       └── Transfer/
    │           ├── index.ts
    │           ├── Icon.vue
    │           ├── Render.vue
    │           └── attrSchema.ts
```

### `docs/.vitepress/theme/index.ts`

```ts
app.use(VueFormCraft, {
  request, // HTTP 请求函数
  extendElements, // 扩展元素（Transfer 组件示例）
  ai // AI 函数
})
```

---

## 架构设计要点

### 1. 双组件架构

| 组件         | 职责             | 使用场景                       |
| ------------ | ---------------- | ------------------------------ |
| `FormDesign` | 可视化拖拽设计器 | 设计表单，生成 Schema JSON     |
| `FormRender` | Schema 渲染器    | 消费 Schema JSON，渲染真实表单 |

### 2. 适配器模式

通过 `UIAdapter` 接口抽象 UI 库差异，切换 UI 库只需更换 adapter：

```ts
app.use(VueFormCraft, { ui: ElementPlusAdapter }) // Element Plus
app.use(VueFormCraft, { ui: AntdAdapter }) // Ant Design Vue
```

### 3. 轻量级状态管理

无 Pinia/Vuex，使用 `provide/inject` + `Symbol` 键：

```
FormDesign  (provide $designInstance)
    ↓ inject
FormDesign/Main/Canvas
FormDesign/Main/AttrPanel
FormDesign/SideBar/*

FormRender  (provide $formInstance)
    ↓ inject
FormRender/FormItemGroup
FormRender/FormItemGroup/FormItem
```

### 4. Schema 驱动

表单完全由 `FormSchema` / `FormItemType` JSON 定义，运行时通过 `deepParse` 解析 `{{ }}` 表达式，通过 `parseRules` 转换校验规则。

### 5. Element 插件系统

每个元素是独立的注册单元，包含 `title`、`render`、`attrSchema`。通过 `extendElements` 选项可向设计器注册自定义元素。

### 6. 表达式解析引擎

`deepParse.ts` 提供运行时 JS 表达式求值，支持访问 `$values`、`$selectData`、`$instance`、`$self`，并通过缓存 `Function` 实例优化性能。

### 7. 历史管理

设计器内置 undo/redo 系统，`recordHistory()` 防抖 700ms 记录 Schema 快照，`handleHistoryBack()` / `handleHistoryForward()` 控制历史栈。

---

## 依赖关系图（核心模块）

```
install.ts (Vue Plugin)
├── symbol.ts (Injection Keys)
├── elements/index.ts (30+ 元素注册)
├── uiAdapter/ElementPlusAdapter || AntdAdapter
├── components/customComponents/ (设计时配置表单)
│   ├── Basic/, Options/, Rules/, Linkages/, StyleEditor/, JsExpr/, ...
│
FormDesign (provide $designInstance)
├── Main/Header/ (预览、JSON编辑、全屏)
├── Main/Canvas/ (拖放画布)
├── Main/AttrPanel/ (属性配置面板)
└── SideBar/
    ├── List.vue (组件列表 + 拖拽)
    ├── Template.vue (预设模板)
    ├── History.vue (历史记录)
    ├── Outline.vue (大纲树)
    └── AI/ (AI 生成面板)
        └── useAi.ts → globals.ai
            └── useRequest.ts → globals.request || fetch

FormRender (provide $formInstance)
├── FormItemGroup/
│   └── FormItem/ (遍历 items，渲染对应组件)
└── hooks/
    ├── useFormInstance (注入)
    ├── useUI (注入 → UIAdapter)
    └── useElements (注入 → elements map)

Expression Engine
├── deepParse.ts (表达式求值)
├── parseRules.ts (规则转换)
└── getDataByPath.ts / setDataByPath.ts (路径访问)

Templates
├── login.ts, register.ts, userProfile.ts, ...
└── valueLinkage.ts, advancedLinkage.ts, eventLinkage.ts, ...
```
