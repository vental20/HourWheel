<div align="center">

<img src="assets/icon-sizes/icon-128.png" alt="时针日程图标" width="96" />

# 时针日程 HourWheel

**用时钟表盘直观展示一天安排的 Windows 桌面日程应用**

一眼看懂"我今天几点该干什么"——任务像彩色蛋糕块一样铺在表盘上。

</div>

---

## ✨ 功能亮点

- 🕐 **双表盘设计**：上午（AM）/ 下午（PM）两块表盘一键翻转切换，AM/PM 标识印在表盘 12 点下方的"品牌位"
- 🖱️ **点击即建任务**：单击表盘任意时间位置，自动吸附到最近的整点/半点并弹出新建窗口
- 🍰 **扇形任务块**：任务以彩色扇形从盘心向外铺开，覆盖对应时间段，扇形上直接显示任务名（文字颜色自动适配底色，保证看得清）
- 🎨 **类别管理**：任务可归类（工作/学习/休息/运动，也可自建），每个类别一种颜色
- 🔁 **重复规则**：支持不重复 / 每天 / 每周 / 每月
- ⏰ **到点提醒**：系统通知 + 应用内横幅 + 提示音（滴滴声 / 叮～ / 布谷鸟 / 系统提示音，均为程序实时合成，无音频文件）
- 🕰️ **两种指针模式**：普通模式只显示时针；真实时钟模式时分秒针与系统时间同步实时走动
- 💅 **三种表盘款式**：简约黑白 / 木质纹理 / 时尚（罗马数字 + 云朵点缀）
- 💾 **数据安全**：数据存放于用户目录并自动保存，卸载重装不丢失；完全离线运行

## 📸 界面预览

| 主界面 | 一天的安排 |
|:---:|:---:|
| ![主界面](docs/screenshot-main.png) | ![带任务的表盘](docs/screenshot-tasks.png) |

| 新建任务 | 木质表盘 | 时尚表盘 |
|:---:|:---:|:---:|
| ![新建任务](docs/screenshot-create.png) | ![木质表盘](docs/screenshot-wood.png) | ![时尚表盘](docs/screenshot-fancy.png) |

## 📥 安装使用

前往 [Releases](../../releases) 页面下载最新的 `HourWheel-Setup-x.x.x.exe` 安装包，双击安装即可。

> ⚠️ 由于没有购买代码签名证书，首次运行安装包时 Windows 可能弹出蓝色的 SmartScreen 警告，点击 **"更多信息" → "仍要运行"** 即可，软件本身安全无害。

## 🛠️ 从源码运行 / 打包

环境要求：[Node.js](https://nodejs.org/) 18+

```bash
# 安装依赖
npm install

# 开发模式运行
npm start

# 打包生成 Windows 安装包（输出到 release/ 目录）
npm run dist
```

## 🧩 技术栈

- [Electron](https://www.electronjs.org/) — 桌面应用框架
- 原生 SVG 绘制表盘与任务扇形（无图表库依赖）
- Web Audio API 实时合成提示音（无音频文件）
- [electron-builder](https://www.electron.build/) + NSIS — 打包安装程序

## 📂 项目结构

```
HourWheel/
├── main.js          # 主进程：窗口、数据读写、系统通知
├── preload.js       # 安全桥接层
├── src/
│   ├── index.html   # 界面结构
│   ├── css/style.css
│   └── js/
│       ├── app.js    # 总调度：启动、AM/PM 切换、走针、提醒
│       ├── dial.js   # SVG 表盘绘制（三款主题、任务扇形、指针）
│       ├── ui.js     # 弹窗与交互（滚轮时间选择器、类别管理、设置）
│       ├── store.js  # 数据管理（任务、类别、重复规则、自动保存）
│       └── sounds.js # Web Audio 合成提示音
└── assets/          # 应用图标
```

## 📄 许可证

[MIT](LICENSE) — 可自由使用、修改、分发。
