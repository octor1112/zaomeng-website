# 造梦佰乐官网

蓝白主题的单页官网。纯 HTML / CSS / JavaScript，无构建步骤、无第三方依赖。

## 本地预览

```sh
python3 serve.py
```

浏览器打开 `http://127.0.0.1:8080/`（端口冲突用 `python3 serve.py --port 8081`）。上线时把整个文件夹放到任意静态网站托管即可。

## 文件

| 文件 | 用途 |
| --- | --- |
| `index.html` | 页面结构与全部中文文案 |
| `assets/site.css` | 蓝白主题样式；颜色在文件顶部 `:root` 里统一修改 |
| `assets/site.js` | 交互：作品网格/筛选/搜索/播放弹窗、前后对比、工作流切换、周边流程、滚动动画 |
| `assets/config.js` | 作品、视频、联系方式、AI 画布入口地址、首屏大字 |
| `assets/translations.js` | 英文翻译（中文原文 → 英文） |
| `assets/language.js`、`assets/contact.js` | 中英文切换、复制微信号 |
| `assets/brand/logo.svg`、`favicon.svg` | Logo 与网页图标（临时版，可替换） |
| `assets/placeholders/` | 蓝色占位图，有素材后替换 |

## 常见修改

- **作品**：在 `config.js` 的 `works` 里增删，`workOrder` 控制顺序。`video` 填 MP4 地址即可播放，`poster` 填封面。分类可用：商业广告、品牌宣传片、产品视频、演唱会视觉、MV、创意影片、自媒体。
- **页面里的演示视频**：`config.js` 的 `mediaSlots`，`id` 对应 `index.html` 中的 `data-media-slot`。media-01/02 是案例对比的处理前/后，media-03/04 是能力卡片里的对比，media-05/06 能力卡片，media-07~11 工作流五个标签。
- **联系方式**：`config.js` 的 `email`、`wechat`。
- **AI 画布按钮**：`applicationUrl` 填地址后顶部才会显示。
- **改文案后**：如需英文版，把新的中文句子和英文写进 `translations.js`。
