# 组件索引

<!-- 此文件由 pnpm kb:build 生成，请勿手改；内容来自 knowledge/index.json 与 content/ 下的文档 -->

共 173 个组件。「id」同时是安装名（`npx reborn-ui@latest add <id>`）与知识库条目名（MCP 的 `get_component`）。
这里只有一句话用途，用于选型；props、事件、插槽、ui 键与使用边界以组件文档或 MCP 返回为准，不要按其它组件库的印象推断。

## 基础

| id | 名称 | 适用端 | 用途 |
| :--- | :--- | :--- | :--- |
| [`gradient-button`](https://reborn-ui.com/components/button/gradient-button) | GradientButton 渐变按钮 | Web | 用于带旋转圆锥渐变发光边框的动效按钮组件。 |
| [`interactive-hover-button`](https://reborn-ui.com/components/button/interactive-hover-button) | InteractiveHoverButton 交互悬停按钮 | Web | 用于悬停时产生动态过渡效果的文字按钮组件，文字经 text prop 传入。 |
| [`rainbow-button`](https://reborn-ui.com/components/button/rainbow-button) | RainbowButton 彩虹按钮 | Web | 用于呈现彩虹渐变流动发光效果的按钮组件，内容经默认插槽传入。 |
| [`reborn-badge`](https://reborn-ui.com/components/button/reborn-badge) | Badge 徽章 | Web / UniApp | 双端状态标签（即 Element / Ant 的 Tag、MUI 的 Chip）：四种风格、胶囊、可关闭与可选中；Web 另有圆形。 |
| [`reborn-button`](https://reborn-ui.com/components/button/reborn-button) | Button 按钮 | Web / UniApp | 双端基础按钮：7 种语义色，Web 支持 5 种风格与独立胶囊、圆形参数，以及加载与禁用状态。 |
| [`reborn-chip`](https://reborn-ui.com/components/button/reborn-chip) | Chip 角标 | Web / UniApp | 角标（即 Element / Ant / Vuetify 的 Badge）：挂在图标、头像右上角的红点或数字标记，双端可用。 |
| [`reborn-guide`](https://reborn-ui.com/components/button/reborn-guide) | Guide 引导 | Web | Web 分步引导：自动居中并锁定目标，支持父子步骤、数字或点状进度、封面与整步组件替换。 |
| [`ripple-button`](https://reborn-ui.com/components/button/ripple-button) | RippleButton 波纹按钮 | Web | 用于点击时产生可自定义颜色与时长波纹反馈的按钮组件。 |
| [`shimmer-button`](https://reborn-ui.com/components/button/shimmer-button) | ShimmerButton 闪光按钮 | Web | 用于呈现环绕闪光流动动画的按钮组件，闪光颜色、速度与背景可配置。 |

## 表单

| id | 名称 | 适用端 | 用途 |
| :--- | :--- | :--- | :--- |
| [`balance-slider`](https://reborn-ui.com/components/input-and-forms/balance-slider) | BalanceSlider 平衡滑块 | Web | 用于在左右两侧间拖动分配比例的双色平衡滑块展示组件。 |
| [`color-picker`](https://reborn-ui.com/components/input-and-forms/color-picker) | ColorPicker 取色器 | Web | 用于弹层中选取颜色的取色器组件，支持 hex/hsl/rgb 等格式与预设色板。 |
| [`file-upload`](https://reborn-ui.com/components/input-and-forms/file-upload) | FileUpload 文件上传 | Web | 用于拖放或点击选择文件、带动效展示区的文件上传入口组件。 |
| [`halo-search`](https://reborn-ui.com/components/input-and-forms/halo-search) | HaloSearch 光晕搜索框 | Web | 发光光环搜索输入框：悬停与聚焦时光环旋转，支持 v-model 绑定关键词与回车 search 事件。 |
| [`input`](https://reborn-ui.com/components/input-and-forms/input) | IInput 输入框 | Web | 用于带鼠标径向渐变悬停高亮效果的单行文本输入组件。 |
| [`reborn-cascader`](https://reborn-ui.com/components/input-and-forms/reborn-cascader) | Cascader 级联选择器 | Web / UniApp | 多层级数据的逐级选择器：Web 端多列面板、父子关联勾选与搜索，UniApp 端底部弹窗。 |
| [`reborn-checkbox`](https://reborn-ui.com/components/input-and-forms/reborn-checkbox) | Checkbox 多选框 | Web / UniApp | 用于开关单项或组合多选的多选框组件，双端可用，支持布尔与数组两种绑定，并提供半选态与数据驱动的复选框组。 |
| [`reborn-color-picker`](https://reborn-ui.com/components/input-and-forms/reborn-color-picker) | ColorPicker 取色器 | Web / UniApp | 用于弹出面板选取颜色并以 v-model 绑定色值字符串的取色器组件，双端可用。 |
| [`reborn-date-picker`](https://reborn-ui.com/components/input-and-forms/reborn-date-picker) | DatePicker 日期选择器 | Web / UniApp | 双端日期选择器：web 下拉日期面板支持 16 种类型，uniapp 底部弹出滚轮选年月日时分秒与范围。 |
| [`reborn-date-picker-panel`](https://reborn-ui.com/components/input-and-forms/reborn-date-picker-panel) | DatePickerPanel 日期选择面板 | Web | 用于内嵌展示的日期/月份/年份选择面板组件，支持范围选择与视图切换，仅 web 端。 |
| [`reborn-dropdown-select`](https://reborn-ui.com/components/input-and-forms/reborn-dropdown-select) | DropdownSelect 下拉选择 | UniApp | 用于从 options 列表下拉选择单个值的选择器组件，仅 uniapp 端。 |
| [`reborn-form`](https://reborn-ui.com/components/input-and-forms/reborn-form) | Form 表单 | Web / UniApp | 用于组织表单项并基于 zod schema 校验数据的表单容器组件，双端可用。 |
| [`reborn-input`](https://reborn-ui.com/components/input-and-forms/reborn-input) | Input 输入框 | Web / UniApp | 用于文本录入的双端输入框组件，支持圆角胶囊样式、多尺寸、清除与密码态。 |
| [`reborn-input-number`](https://reborn-ui.com/components/input-and-forms/reborn-input-number) | InputNumber 数字输入框 | Web / UniApp | 用于在最小最大值范围内按步进增减数值的双端数字输入组件，支持四种形态变体、精度控制、步进倍数约束、键盘与滚轮增减、前后缀插槽与自定义增减图标。 |
| [`reborn-input-otp`](https://reborn-ui.com/components/input-and-forms/reborn-input-otp) | InputOtp 验证码输入 | Web / UniApp | 用于短信验证码、OTP 等固定位数分格输入的双端组件。 |
| [`reborn-mention`](https://reborn-ui.com/components/input-and-forms/reborn-mention) | Mention 提及 | Web | 输入前缀唤起等宽候选列表，支持多前缀、远程搜索、退格整体删除与光标行定位。 |
| [`reborn-picker-view`](https://reborn-ui.com/components/input-and-forms/reborn-picker-view) | PickerView 选择器视图 | UniApp | 用于内嵌页面滚动选择多列选项的 uniapp 选择器视图组件。 |
| [`reborn-radio`](https://reborn-ui.com/components/input-and-forms/reborn-radio) | Radio 单选框 | Web / UniApp | 互斥单选：支持圆点、分段按钮与实体按钮拼接三种形态，提供七种语义色与两种选中填充方式。 |
| [`reborn-rate`](https://reborn-ui.com/components/input-and-forms/reborn-rate) | Rate 评分 | Web / UniApp | 用于星级评分录入与展示的双端组件，支持半星与悬停预览。 |
| [`reborn-search-box`](https://reborn-ui.com/components/input-and-forms/reborn-search-box) | SearchBox 搜索框 | Web / UniApp | 用于带下拉面板的双端搜索框组件，web 端为纯插槽基元：选择器/后置区/面板全部由插槽组合。 |
| [`reborn-segmented`](https://reborn-ui.com/components/input-and-forms/reborn-segmented) | Segmented 分段控制器 | Web | 一组互斥选项排成一条、选中块滑动切换的分段控制器，三档尺寸，可带图标、撑满宽度或竖排，参与表单校验。 |
| [`reborn-select`](https://reborn-ui.com/components/input-and-forms/reborn-select) | Select 下拉选择 | Web / UniApp | 用于从选项列表中单选或多选的双端下拉选择组件，uniapp 端为弹层滚动选择。 |
| [`reborn-signature`](https://reborn-ui.com/components/input-and-forms/reborn-signature) | Signature 签名 | UniApp | 用于手写签名并导出图片的画布组件，支持笔锋模拟、撤销恢复与透明背景导出。 |
| [`reborn-sku`](https://reborn-ui.com/components/input-and-forms/reborn-sku) | Sku 商品规格 | Web | 用于商品规格（SKU）选择的选项组件，按 options 渲染规格项并以对象形式双向绑定选中结果。 |
| [`reborn-slider`](https://reborn-ui.com/components/input-and-forms/reborn-slider) | Slider 滑块 | Web / UniApp | 用于在数值区间内拖动取值的滑块组件，支持单值与范围两种模式。 |
| [`reborn-switch`](https://reborn-ui.com/components/input-and-forms/reborn-switch) | Switch 开关 | Web / UniApp | 用于在两种状态间切换的开关组件，支持自定义开关值、加载态与切换前拦截。 |
| [`reborn-textarea`](https://reborn-ui.com/components/input-and-forms/reborn-textarea) | Textarea 多行输入框 | Web / UniApp | 用于多行文本输入的输入框组件，支持自动增高、字数统计与键盘行为配置。 |
| [`reborn-time-picker`](https://reborn-ui.com/components/input-and-forms/reborn-time-picker) | TimePicker 时间选择器 | Web | Web 单点时间录入：支持时分秒六种组合、手动输入、两种中心选中样式，并保留范围与毫秒选择。 |
| [`reborn-tree-select`](https://reborn-ui.com/components/input-and-forms/reborn-tree-select) | TreeSelect 树选择器 | Web | Web 层级选值：沿用 select 的三档尺寸与四种形态，下拉复用 tree，支持单选、父子联动或独立勾选的多选，以及清空。 |
| [`reborn-upload`](https://reborn-ui.com/components/input-and-forms/reborn-upload) | Upload 上传 | Web | Web 文件上传组件：负责选择文件、发起上传并展示每个文件的进度与结果，提供 text / picture / picture-card 三种列表形态，支持拖拽、选择文件夹、手动上传、自定义请求与分片断点续传，图片与视频均可显示缩略图；参数、钩子与实例方法对齐 Element Plus 的 el-upload。 |
| [`vanishing-input`](https://reborn-ui.com/components/input-and-forms/placeholders-and-vanish-input) | VanishingInput 占位符滚动与消失输入框 | Web | 用于占位符轮换滚动、提交时文字呈消失动画的单行输入组件。 |

## 导航

| id | 名称 | 适用端 | 用途 |
| :--- | :--- | :--- | :--- |
| [`reborn-affix`](https://reborn-ui.com/components/navigation/reborn-affix) | Affix 悬浮 | Web / UniApp | 用于固定悬浮元素并支持拖拽、自动吸附屏幕边缘的跨端悬浮组件。 |
| [`reborn-anchor`](https://reborn-ui.com/components/navigation/reborn-anchor) | Anchor 锚点 | Web | 跟随滚动高亮的目录导航：container 指定滚动层，offset / bound 控制落点与触发线，marker 选标记形态（竖条 / 实心圆 / 空心圆 / 不显示），支持水平排布与子链接嵌套。 |
| [`reborn-back-top`](https://reborn-ui.com/components/navigation/reborn-back-top) | BackTop 返回顶部 | Web / UniApp | 双端返回顶部按钮：滚动超过阈值后淡入；Web 端另有去底部、方形与顺/逆时针滚动进度环。 |
| [`reborn-breadcrumb`](https://reborn-ui.com/components/navigation/reborn-breadcrumb) | Breadcrumb 面包屑 | Web / UniApp | 用于展示当前页面层级路径并可逐级返回的面包屑导航组件，支持手写条目与 routes 数据驱动两种用法，双端可用。 |
| [`reborn-carousel`](https://reborn-ui.com/components/navigation/reborn-carousel) | Carousel 走马灯 | Web | 用于循环展示多个内容项的轮播组件，支持多项显示、卡片模式与纵向布局，仅 web 端。 |
| [`reborn-container`](https://reborn-ui.com/components/navigation/reborn-container) | Container 布局容器 | Web | 用于将页面内容水平居中并按屏幕断点限制最大宽度的布局容器组件，仅 web 端。 |
| [`reborn-context-menu`](https://reborn-ui.com/components/navigation/reborn-context-menu) | ContextMenu 右键菜单 | Web | 用于在目标区域右键、点击、悬浮或划词后弹出操作面板的上下文菜单组件，仅 web 端。 |
| [`reborn-drawer`](https://reborn-ui.com/components/navigation/reborn-drawer) | Drawer 抽屉 | Web | Web 边缘滑入抽屉，支持四向展开、关闭拦截、局部挂载、焦点管理与尺寸调整。 |
| [`reborn-fab`](https://reborn-ui.com/components/navigation/reborn-fab) | Fab 悬浮按钮 | Web / UniApp | 用于固定位置悬浮操作入口的按钮组件，支持拖拽吸边与展开动作面板，双端可用。 |
| [`reborn-footer`](https://reborn-ui.com/components/navigation/reborn-footer) | Footer 底部栏 | Web / UniApp | 用于固定在页面底部放置操作按钮的容器组件，自动占位并适配安全区，目前仅 uniapp 端实现。 |
| [`reborn-header`](https://reborn-ui.com/components/navigation/reborn-header) | Header 顶栏 | Web | 用于站点顶部导航的响应式头部组件，移动端可切换为弹窗菜单。 |
| [`reborn-main`](https://reborn-ui.com/components/navigation/reborn-main) | Main 主体布局 | Web | 用于渲染语义化 main 页面主体区域、默认最小高度撑满一屏的布局组件，仅 web 端。 |
| [`reborn-notice-bar`](https://reborn-ui.com/components/navigation/reborn-notice-bar) | NoticeBar 通知栏 | Web / UniApp | 用于循环播放一组消息通知的通告栏组件，支持水平滚动与垂直轮播。 |
| [`reborn-page-header`](https://reborn-ui.com/components/navigation/reborn-page-header) | PageHeader 页头 | Web | 页面顶部的返回区 + 标题 + 内容 + 操作栏，可在上方叠面包屑；路径较浅时代替面包屑提供返回入口。 |
| [`reborn-pagination`](https://reborn-ui.com/components/navigation/reborn-pagination) | Pagination 分页 | Web / UniApp | 用于数据列表分页切换的分页组件，支持布局组合、简洁模式、页码折叠与完整插槽定制。 |
| [`reborn-popover`](https://reborn-ui.com/components/navigation/reborn-popover) | Popover 气泡卡片 | Web / UniApp | 用于点击或悬停触发气泡浮层的双端组件，可配置定位方向、箭头与遮罩。 |
| [`reborn-popup`](https://reborn-ui.com/components/navigation/reborn-popup) | Popup 弹出层 | UniApp | UniApp 弹出层，支持四向或居中显示、底部手势关闭、圆角与安全区适配。 |
| [`reborn-steps`](https://reborn-ui.com/components/navigation/reborn-steps) | Steps 步骤条 | Web | Web 流程步骤条：横纵排列、四向内容位置与三档尺寸，支持进度圆环、单步状态和内容插槽。 |
| [`reborn-sticky`](https://reborn-ui.com/components/navigation/reborn-sticky) | Sticky 吸顶 | Web / UniApp | 用于页面滚动时将内容吸附在顶部或底部的吸顶组件。 |
| [`reborn-tabbar`](https://reborn-ui.com/components/navigation/reborn-tabbar) | Tabbar 底部标签栏 | UniApp | 用于 uniapp 页面底部导航切换的自定义标签栏组件，需配合 RebornTabbarTrigger 子项使用。 |
| [`reborn-tabs`](https://reborn-ui.com/components/navigation/reborn-tabs) | Tabs 标签页 | Web / UniApp | 双端标签页：RebornTabs + RebornTabPane 组合，paneKey 驱动切换，7 种类型 × 4 种尺寸，支持可编辑、懒加载与滚动定位。 |
| [`reborn-tooltip`](https://reborn-ui.com/components/navigation/reborn-tooltip) | Tooltip 文字提示 | Web | 文字提示气泡组件：多触发行为、自动翻转与贴边偏移、自定义背景色、可控显隐。 |

## 数据展示

| id | 名称 | 适用端 | 用途 |
| :--- | :--- | :--- | :--- |
| [`apple-card-carousel`](https://reborn-ui.com/components/cards/apple-card-carousel) | AppleCardCarousel 卡片轮播 | Web | 用于以 Apple 官网风格横向滚动卡片、点击展开为模态详情的轮播组件。 |
| [`card-3d`](https://reborn-ui.com/components/cards/3d-card) | Card3D 3D 卡片 | Web | 用于悬停时随鼠标产生透视倾斜、子元素分层浮起的 3D 卡片组件。 |
| [`direction-aware-hover`](https://reborn-ui.com/components/cards/direction-aware-hover) | DirectionAwareHover 方向感知悬停卡片 | Web | 用于根据鼠标进入方向滑入内容覆盖层的图片悬停卡片组件。 |
| [`flip-card`](https://reborn-ui.com/components/cards/flip-card) | FlipCard 翻转卡片 | Web | 用于沿 X 或 Y 轴 180 度翻转、展示正反两面内容的卡片组件。 |
| [`glare-card`](https://reborn-ui.com/components/cards/glare-card) | GlareCard 高光卡片 | Web | 用于悬停时表面扫过高光光泽的展示卡片组件，风格源自 Linear。 |
| [`reborn-avatar`](https://reborn-ui.com/components/data/reborn-avatar) | Avatar 头像 | Web | 展示图片、图标或文字头像，支持三档固定尺寸、自定义像素尺寸、图片失败回退和头像组继承。 |
| [`reborn-avatar-group`](https://reborn-ui.com/components/data/reborn-avatar-group) | AvatarGroup 头像组 | Web | 重叠展示成员头像，支持尺寸形状继承、数量折叠、隐藏头像浮层与结构化样式覆盖。 |
| [`reborn-calendar`](https://reborn-ui.com/components/data/reborn-calendar) | Calendar 日历 | Web | 按月或按年展示事项的日历：支持公农历、直角边框、日期格插槽、时区与字符串绑定值。 |
| [`reborn-card`](https://reborn-ui.com/components/cards/reborn-card) | Card 卡片 | UniApp | 用于分组展示内容区块的基础卡片容器组件，带可选标题，仅 uniapp 端。 |
| [`reborn-countdown`](https://reborn-ui.com/components/data/reborn-countdown) | Countdown 倒计时 | Web | 基于目标时间的倒计时，支持天数与毫秒格式、标题及前后缀插槽，回传剩余毫秒并在结束时通知。 |
| [`reborn-statistic`](https://reborn-ui.com/components/data/reborn-statistic) | Statistic 统计 | Web | 数字指标展示：支持连续计数动画、精度、分隔符、自定义格式化，以及标题和前后缀插槽。 |
| [`reborn-table`](https://reborn-ui.com/components/data/reborn-table) | Table 表格 | Web | Web 数据表格：支持声明列、固定与分组表头、行选择、排序筛选、远程分页、树形数据及合并合计。 |
| [`reborn-timeline`](https://reborn-ui.com/components/data/reborn-timeline) | Timeline 时间线 | Web | 按时间顺序展示事件节点：支持竖向与横向、倒序、左右交替、自定义节点图标与时间戳落位。 |
| [`reborn-tree`](https://reborn-ui.com/components/data/reborn-tree) | Tree 树形控件 | Web | 层级数据展示：展开/点选/勾选三组受控 keys，支持父子联动、异步加载、拖拽与虚拟滚动。 |
| [`reborn-watermark`](https://reborn-ui.com/components/data/reborn-watermark) | Watermark 水印 | Web / UniApp | 用于在内容容器上平铺文本或图片水印的组件。 |

## 布局

| id | 名称 | 适用端 | 用途 |
| :--- | :--- | :--- | :--- |
| [`reborn-layout`](https://reborn-ui.com/components/layout/reborn-layout) | Layout 布局 | Web | 由顶栏、侧边栏、主区域、底栏拼装后台页面骨架的 flex 布局容器，排列方向可自动推断。 |
| [`reborn-page`](https://reborn-ui.com/components/layout/reborn-page) | Page 页面容器 | UniApp | 用于 uniapp 页面最外层的页面容器组件，可配置页面标题与描述文案。 |
| [`reborn-splitter`](https://reborn-ui.com/components/layout/reborn-splitter) | Splitter 分隔面板 | Web | 用于将区域按水平或垂直方向分隔、可拖动调整各面板大小的布局组件。 |
| [`reborn-waterfall`](https://reborn-ui.com/components/layout/reborn-waterfall) | Waterfall 瀑布流 | UniApp | 用于 uniapp 中按列分流渲染瀑布流布局的容器组件，数据经实例方法维护、每项由 item 插槽渲染。 |
| [`scrollbar`](https://reborn-ui.com/components/layout/scrollbar) | Scrollbar 滚动条 | Web | 不挤压布局的浮层滚动条，支持粗细与颜色定制、固定头部避让、双轴动画及静默定位。 |

## 媒体

| id | 名称 | 适用端 | 用途 |
| :--- | :--- | :--- | :--- |
| [`iphone-mockup`](https://reborn-ui.com/components/device-mocks/iphone-mockup) | iPhoneMockup iPhone 模型 | Web | 用于以 iPhone SVG 外壳包裹展示截图的设备模型组件。 |
| [`safari-mockup`](https://reborn-ui.com/components/device-mocks/safari-mockup) | SafariMockup Safari 模型 | Web | 用于以 Safari 浏览器外框展示产品截图的 SVG 设备模型组件。 |

## 动效与特效

| id | 名称 | 适用端 | 用途 |
| :--- | :--- | :--- | :--- |
| [`blur-reveal`](https://reborn-ui.com/components/text-animations/blur-reveal) | BlurReveal 模糊揭示 | Web | 用于让子元素依次从模糊状态淡入上移进场的揭示动画组件。 |
| [`box-reveal`](https://reborn-ui.com/components/text-animations/box-reveal) | BoxReveal 盒子揭示 | Web | 用于内容被色块滑开后显现的揭示入场动画组件。 |
| [`colourful-text`](https://reborn-ui.com/components/text-animations/colorful-text) | ColourfulText 彩色文字 | Web | 用于让文字逐字符循环变换颜色并动画的标题点缀组件。 |
| [`container-text-flip`](https://reborn-ui.com/components/text-animations/container-text-flip) | ContainerTextFlip 容器文字翻转 | Web | 用于循环翻转一组单词、容器宽度随词宽平滑过渡的文字组件。 |
| [`dither-shader`](https://reborn-ui.com/components/special-effects/dither-shader) | DitherShader 抖动着色器 | Web | 用于对图片实时应用有序抖动与像素化处理的复古风着色器组件。 |
| [`flip-words`](https://reborn-ui.com/components/text-animations/flip-words) | FlipWords 翻转单词 | Web | 用于句子中一组单词循环翻转切换的内联文字动画组件。 |
| [`focus`](https://reborn-ui.com/components/text-animations/focus) | Focus 聚焦 | Web | 用于句子逐词聚焦、其余单词模糊并带边框动画的文字强调组件。 |
| [`hyper-text`](https://reborn-ui.com/components/text-animations/hyper-text) | HyperText 超能文字 | Web | 用于文字以字符快速乱序滚动后定格显现的动画组件，悬停可重播。 |
| [`letter-pullup`](https://reborn-ui.com/components/text-animations/letter-pullup) | LetterPullup 字符上提 | Web | 用于让一段文字逐字符错落上提进场的文字动画组件。 |
| [`line-shadow-text`](https://reborn-ui.com/components/text-animations/line-shadow-text) | LineShadowText 线条阴影文字 | Web | 用于给插槽文字添加斜线条纹阴影装饰的静态文字效果组件。 |
| [`liquid-glass`](https://reborn-ui.com/components/special-effects/liquid-glass) | LiquidGlass 液态玻璃 | Web | 用于以 SVG 位移贴图与通道偏移模拟液态玻璃折射的容器组件。 |
| [`meteors`](https://reborn-ui.com/components/special-effects/meteors) | Meteors 流星雨 | Web | 用于在卡片等容器内渲染划过的流星雨背景动画的装饰组件。 |
| [`morphing-text`](https://reborn-ui.com/components/text-animations/morphing-text) | MorphingText 文字变形 | Web | 用于在一组文本间以模糊渐变变形循环切换的文字动画组件。 |
| [`neon-border`](https://reborn-ui.com/components/special-effects/neon-border) | NeonBorder 霓虹边框 | Web | 用于给插槽内容包裹双色霓虹流转边框的装饰容器组件。 |
| [`number-ticker`](https://reborn-ui.com/components/text-animations/number-ticker) | NumberTicker 数字滚动 | Web | 用于让数字从起点平滑滚动到目标值的数值动画组件。 |
| [`pattern-background`](https://reborn-ui.com/components/special-effects/pattern-background) | PatternBackground 图案背景 | Web | 用于为区块提供图案纹理背景的容器组件，内容经默认插槽传入。 |
| [`radiant-text`](https://reborn-ui.com/components/text-animations/radiant-text) | RadiantText 光辉文字 | Web | 用于让高光沿插槽文字循环扫过的文字高亮动画组件。 |
| [`reborn-crowd`](https://reborn-ui.com/components/special-effects/reborn-crowd) | Crowd 人群漫步 | Web | 把人物精灵图切格后在 2D 画布上左右随机走过，边走边颠、前后分层，可控人数与速度，用作页脚装饰。 |
| [`reborn-depth-image`](https://reborn-ui.com/components/special-effects/reborn-depth-image) | DepthImage 深度视差图 | Web | 按深度图对透明背景图片做跟随指针的 2.5D 视差与补光，WebGL 渲染，失败时退回静态图。 |
| [`reborn-typewriter`](https://reborn-ui.com/components/text-animations/reborn-typewriter) | Typewriter 打字机效果 | Web | 用于让文本以打字机方式逐字输入与删除的文字动画组件。 |
| [`reui-launch`](https://reborn-ui.com/components/special-effects/reui-launch) | Launch 电脑动画 | Web | 可设置品牌文字和屏幕动效的复古电脑动画，支持悬停展开、点击固定与紧凑取景，仅 Web 端。 |
| [`ripple`](https://reborn-ui.com/components/special-effects/ripple) | Ripple 水波纹 | Web | 用于渲染多圈同心圆扩散水波背景的装饰效果组件。 |
| [`scratch-to-reveal`](https://reborn-ui.com/components/special-effects/scratch-to-reveal) | ScratchToReveal 刮刮乐揭示 | Web | 用于刮开渐变涂层后显示隐藏内容的互动刮刮乐组件。 |
| [`sparkles`](https://reborn-ui.com/components/special-effects/sparkles) | Sparkles 闪烁粒子 | Web | 用于渲染可配置密度、大小与颜色的闪烁粒子背景层组件。 |
| [`sparkles-text`](https://reborn-ui.com/components/text-animations/sparkles-text) | SparklesText 闪光文字 | Web | 用于在文字周围持续生成双色闪光点缀的标题装饰组件。 |
| [`spinning-text`](https://reborn-ui.com/components/text-animations/spinning-text) | SpinningText 旋转文字 | Web | 用于让一段文字沿圆形路径持续环绕旋转的动画组件。 |
| [`spring-calendar`](https://reborn-ui.com/components/special-effects/spring-calendar) | SpringCalendar 弹性日历 | Web | 用于横向选择日期并以弹簧动画展开当日事件的日历条组件。 |
| [`text-3d`](https://reborn-ui.com/components/text-animations/3d-text) | Text3D 3D 文字 | Web | 用于以描边加双层阴影模拟 3D 立体字并可选晃动动画的文字组件。 |
| [`text-generate-effect`](https://reborn-ui.com/components/text-animations/text-generate-effect) | TextGenerateEffect 文字生成效果 | Web | 用于让段落文字逐字渐显、可带模糊过渡的入场动画组件。 |
| [`text-glitch`](https://reborn-ui.com/components/text-animations/text-glitch) | TextGlitch 文字故障 | Web | 用于给文字叠加彩色错位故障（glitch）动画的文字效果组件。 |
| [`text-highlight`](https://reborn-ui.com/components/text-animations/text-highlight) | TextHighlight 文字高亮 | Web | 用于以背景填充动画突出句中重点文字的高亮组件。 |
| [`text-hover-effect`](https://reborn-ui.com/components/text-animations/text-hover-effect) | TextHoverEffect 文字悬停效果 | Web | 用于悬停时跟随鼠标以渐变描边揭示文字的悬停效果组件。 |
| [`text-reveal`](https://reborn-ui.com/components/text-animations/text-reveal) | TextReveal 文字揭示 | Web | 用于基于 GSAP SplitText 将段落按行依次入场的文字动画组件。 |
| [`text-reveal-card`](https://reborn-ui.com/components/text-animations/text-reveal-card) | TextRevealCard 文字揭示卡片 | Web | 用于鼠标滑过卡片时揭示另一段隐藏文字、带星星粒子的卡片组件。 |
| [`text-scroll-reveal`](https://reborn-ui.com/components/text-animations/text-scroll-reveal) | TextScrollReveal 滚动文字揭示 | Web | 用于随页面滚动进度将一句话逐词由淡变实显现的文字组件。 |
| [`variable-letter-text`](https://reborn-ui.com/components/text-animations/variable-letter-text) | VariableLetterText 逐字变轴文字 | Web | 悬停时按顺序改变每个字符的可变字体轴，移出后恢复初始设置。 |

## 展示型组件（社区移植）

| id | 名称 | 适用端 | 用途 |
| :--- | :--- | :--- | :--- |
| [`animate-grid`](https://reborn-ui.com/components/miscellaneous/animate-grid) | AnimateGrid 动画网格 | Web | 用于以 3D 倾斜透视和发光投影展示 logo 卡片阵列的网格组件。 |
| [`animated-circular-progressbar`](https://reborn-ui.com/components/miscellaneous/animated-circular-progressbar) | AnimatedCircularProgressBar 动画圆形进度条 | Web | 用于以圆形仪表盘动画展示当前数值百分比的进度条组件。 |
| [`animated-list`](https://reborn-ui.com/components/miscellaneous/animated-list) | AnimatedList 动画列表 | Web | 用于让列表项按固定延迟逐条进场的通知流列表组件。 |
| [`animated-testimonials`](https://reborn-ui.com/components/miscellaneous/animated-testimonials) | AnimatedTestimonials 动态评价 | Web | 用于轮播展示用户评价（头像、姓名、职称、引言）并支持自动播放的组件。 |
| [`animated-tooltip`](https://reborn-ui.com/components/miscellaneous/animated-tooltip) | AnimatedTooltip 动画提示 | Web | 用于悬停头像时弹出姓名与职称气泡并跟随鼠标位置的提示组件。 |
| [`bento-grid`](https://reborn-ui.com/components/miscellaneous/bento-grid) | BentoGrid Bento 网格 | Web | 用于以不等宽卡片拼贴展示功能特性的 Bento 风格网格布局组件。 |
| [`book`](https://reborn-ui.com/components/miscellaneous/book) | Book 书本 | Web | 用于展示 3D 书本封面并在悬停时播放动画的展示组件。 |
| [`compare`](https://reborn-ui.com/components/miscellaneous/compare) | Compare 对比 | Web | 用于以滑动分割线对比两张图片或两块自定义内容的对比组件。 |
| [`container-scroll`](https://reborn-ui.com/components/miscellaneous/container-scroll) | ContainerScroll 容器滚动 | Web | 用于随页面滚动对卡片内容做旋转缩放过渡的首屏展示组件。 |
| [`dock`](https://reborn-ui.com/components/miscellaneous/dock) | Dock 程序坞 | Web | 用于悬停时邻近图标放大的 macOS 风格 Dock 图标栏组件。 |
| [`expandable-gallery`](https://reborn-ui.com/components/miscellaneous/expandable-gallery) | ExpandableGallery 可扩展画廊 | Web | 用于一行图片悬停时放大当前项的可扩展横向画廊组件。 |
| [`icon-cloud`](https://reborn-ui.com/components/miscellaneous/icon-cloud) | IconCloud 图标云 | Web | 用于以可拖拽旋转的 Canvas 3D 球面展示一组图标的展示组件。 |
| [`images-slider`](https://reborn-ui.com/components/miscellaneous/images-slider) | ImagesSlider 图片滑块 | Web | 用于全屏轮播一组背景图并叠加覆盖层内容的图片滑块组件。 |
| [`lens`](https://reborn-ui.com/components/miscellaneous/lens) | Lens 放大镜 | Web | 用于在图片等插槽内容上叠加圆形放大镜的局部放大组件。 |
| [`link-preview`](https://reborn-ui.com/components/miscellaneous/link-preview) | LinkPreview 链接预览 | Web | 用于悬停链接文字时弹出目标网页预览图的行内链接组件。 |
| [`morphing-tabs`](https://reborn-ui.com/components/miscellaneous/morphing-tabs) | MorphingTabs 变形标签页 | Web | 用于在切换标签时呈现胶体粘连变形效果的字符串标签页组件。 |
| [`multi-step-loader`](https://reborn-ui.com/components/miscellaneous/multi-step-loader) | MultiStepLoader 多步加载器 | Web | 用于按步骤序列展示加载进度、支持异步等待步骤的全屏加载组件。 |
| [`photo-gallery`](https://reborn-ui.com/components/miscellaneous/photo-gallery) | PhotoGallery 照片画廊 | Web | 用于以动画展开一组照片的画廊展示组件，图片经 items 传入。 |
| [`reborn-alert`](https://reborn-ui.com/components/miscellaneous/reborn-alert) | Alert 警告提示 | Web / UniApp | 静态警告提示条：四种消息类型、六种视觉变体、顶部公告模式与消息轮播通知栏，支持 Web 与 UniApp。 |
| [`reborn-collapse`](https://reborn-ui.com/components/miscellaneous/reborn-collapse) | Collapse 折叠面板 | Web / UniApp | 用于点击触发区展开或收起内容区域的折叠组件，带高度过渡动画，双端可用。 |
| [`reborn-coupon`](https://reborn-ui.com/components/miscellaneous/reborn-coupon) | Coupon 卡券 | Web | 用于渲染缺口、撕线、邮票等形态优惠券外观的卡券组件，仅 web 端。 |
| [`reborn-descriptions`](https://reborn-ui.com/components/miscellaneous/reborn-descriptions) | Descriptions 描述列表 | Web | 以键值对展示只读信息，支持边框、尺寸、水平或垂直布局、响应式列数及跨行跨列，仅 Web 端。 |
| [`reborn-dialog`](https://reborn-ui.com/components/miscellaneous/reborn-dialog) | Dialog 对话框 | Web | 用于模态确认与内容展示的对话框组件，属性对齐 Element Plus Dialog，附 Modal 命令式确认框（info/success/warning/error/confirm + destroyAll），仅 web 端。 |
| [`reborn-draggable`](https://reborn-ui.com/components/miscellaneous/reborn-draggable) | Draggable 拖拽排序 | Web / UniApp | 用于列表项拖拽排序并同步 v-model 数据顺序的容器组件，双端可用。 |
| [`reborn-dropdown`](https://reborn-ui.com/components/miscellaneous/reborn-dropdown) | Dropdown 下拉菜单 | Web | 当页面上的操作命令过多时用于收纳操作元素的下拉菜单，点击或移入触点展开，选择后触发 select，仅 web 端。 |
| [`reborn-empty`](https://reborn-ui.com/components/miscellaneous/reborn-empty) | Empty 空状态 | Web / UniApp | 数据为空时的占位块：图片、标题加描述、操作区三段纵向居中，段间 24px（UniApp 48rpx），标题与描述之间 4px（UniApp 8rpx）。不传 image 用内置的 48×48 灰色空箱子（base64 内联），另附 box / folder / scene 三张示例插画。 |
| `reborn-field-trigger` | reborn-field-trigger | Web | 表单类下拉组件共用的触发器盒子内部基础组件，提供输入框式外观（边框、尺寸、占位符、清空按钮、箭头）。 |
| [`reborn-fireworks`](https://reborn-ui.com/components/miscellaneous/reborn-fireworks) | Fireworks 礼花 | Web | 用于给容器内元素附加点击礼花/烟花粒子特效的组件，仅 web 端。 |
| [`reborn-image`](https://reborn-ui.com/components/miscellaneous/reborn-image) | Image 图片 | Web / UniApp | 用于展示图片并提供预览、加载/错误状态与多种裁剪模式的双端图片组件。 |
| [`reborn-loading`](https://reborn-ui.com/components/miscellaneous/reborn-loading) | Loading 加载器 | Web / UniApp | 用于给元素或整页添加加载遮罩的组件，提供 v-loading 指令与 showLoading 服务式调用。 |
| [`reborn-loadmore`](https://reborn-ui.com/components/miscellaneous/reborn-loadmore) | Loadmore 加载更多 | UniApp | 用于列表底部展示加载中、加载失败与没有更多状态的 uniapp 组件。 |
| [`reborn-marquee`](https://reborn-ui.com/components/miscellaneous/reborn-marquee) | Marquee 跑马灯 | Web | 用于横向或纵向无限循环滚动内容的跑马灯组件，支持悬停暂停与渐隐遮罩。 |
| [`reborn-menu`](https://reborn-ui.com/components/miscellaneous/reborn-menu) | Menu 菜单 | Web | 用于站点侧边或顶部导航的菜单组件，支持垂直/水平模式、折叠、多级子菜单与配置式数据驱动。 |
| [`reborn-notification`](https://reborn-ui.com/components/miscellaneous/reborn-notification) | Notification 通知 | Web | 屏幕四角弹出的全局通知：标题 + 正文 + 底部操作区三段结构，支持倒计时进度条、悬停暂停、同 key 更新，属性基本对齐 Element Plus Notification，仅 web 端。 |
| [`reborn-overlay`](https://reborn-ui.com/components/miscellaneous/reborn-overlay) | Overlay 遮罩 | Web / UniApp | 用于弹层背后的全屏或局部遮罩组件，支持点击关闭与滚动锁定。 |
| [`reborn-popconfirm`](https://reborn-ui.com/components/miscellaneous/reborn-popconfirm) | Popconfirm 气泡确认框 | Web | 点击触发的轻量确认气泡，标题、描述加确认取消按钮，适合低风险操作的二次确认。 |
| [`reborn-progress`](https://reborn-ui.com/components/miscellaneous/reborn-progress) | Progress 进度条 | Web | 用于展示任务完成比例的进度组件，支持直线、圆环、仪表盘及步骤形态、渐变与分段颜色。 |
| [`reborn-qrcode`](https://reborn-ui.com/components/miscellaneous/reborn-qrcode) | Qrcode 二维码 | Web / UniApp | 用于生成二维码的双端组件，支持前景/背景色、码点样式、中央 Logo 与纠错级别。 |
| [`reborn-result`](https://reborn-ui.com/components/miscellaneous/reborn-result) | Result 结果页 | Web / UniApp | 操作结果的终态页：图标、标题加描述、操作区三段纵向居中，icon 收 info / success / warning / error 四种语义反馈加 403 / 404 / 500 三种状态码，传 null 则整段去掉图标区。 |
| [`reborn-root-portal`](https://reborn-ui.com/components/miscellaneous/reborn-root-portal) | RootPortal 根门户 | Web / UniApp | 用于把子节点渲染到页面根节点、脱离当前层级关系的双端传送组件。 |
| `reborn-select-trigger` | reborn-select-trigger | Web / UniApp | 用于各类下拉类组件复用的浮层容器内部基础组件，只负责定位、展开收起与外部点击判定。 |
| [`reborn-slide-verify`](https://reborn-ui.com/components/miscellaneous/reborn-slide-verify) | SlideVerify 滑块验证 | UniApp | 用于人机校验的滑块验证组件，向右拖动超过阈值即通过，支持失败回弹与自动重置。 |
| [`reborn-swiper-action`](https://reborn-ui.com/components/miscellaneous/reborn-swiper-action) | SwiperAction 滑动操作 | UniApp | 用于列表项左滑露出右侧操作按钮的滑动单元格组件，支持 push / overlay 模式与同组互斥。 |
| [`reborn-text`](https://reborn-ui.com/components/miscellaneous/reborn-text) | Text 文本 | Web / UniApp | 用于展示文本并内置类型格式化、脱敏与多行省略的增强文本组件。 |
| [`reborn-toast`](https://reborn-ui.com/components/miscellaneous/reborn-toast) | Toast 消息提示 | Web / UniApp | 全局命令式消息提示（Message）：按类型调用的静态方法、Promise 接口、同 key 更新与全局配置；web 端由 Toast 升级而来。 |
| [`reborn-transfer`](https://reborn-ui.com/components/miscellaneous/reborn-transfer) | Transfer 穿梭框 | Web | 用于在双列列表间移动条目的穿梭框组件，支持搜索过滤、全选、单向模式、撤回、分页、虚拟滚动，以及头部、条目、底部与操作按钮插槽。 |
| [`reborn-transition`](https://reborn-ui.com/components/miscellaneous/reborn-transition) | Transition 过渡 | Web / UniApp | 用于控制内容显隐过渡动画的容器组件，内置 fade、slide、zoom 等动画名称。 |
| [`scroll-island`](https://reborn-ui.com/components/miscellaneous/scroll-island) | ScrollIsland 滚动岛 | Web | 用于以灵动岛样式悬浮显示页面滚动进度并可展开附加内容的组件。 |
| [`shader-toy`](https://reborn-ui.com/components/miscellaneous/shader-toy) | ShaderToy 着色器 | Web | 用于在浏览器中渲染 ShaderToy GLSL 片段着色器的 WebGL 组件。 |
| [`svg-mask`](https://reborn-ui.com/components/miscellaneous/svg-mask) | SVGMask SVG 遮罩 | Web | 用于跟随鼠标以圆形遮罩在两层内容间切换揭示的 SVG 遮罩组件。 |
| [`testimonial-slider`](https://reborn-ui.com/components/miscellaneous/testimonial-slider) | TestimonialSlider 评价滑块 | Web | 用于轮播展示用户评价（头像、引言、姓名、职位）的轻量滑块组件。 |
| [`timeline`](https://reborn-ui.com/components/miscellaneous/timeline) | Timeline 时间线 | Web | 用于纵向展示条目、带粘性标签与滚动渐变动画的时间线组件。 |
| [`tracing-beam`](https://reborn-ui.com/components/miscellaneous/tracing-beam) | TracingBeam 跟踪光束 | Web | 用于在内容一侧渲染随滚动延伸的渐变光束装饰的容器组件。 |
