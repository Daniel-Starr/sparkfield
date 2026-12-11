# 星火 · Hello Kitty 圣诞树

64 只戴着红蝴蝶结的 Hello Kitty 沿螺旋树架排列，你可以在树枝之间挂上本机照片。对着镜头慢慢张开五指，挂件会随着手掌展开的幅度向外散成烟花。手停在半开，烟花也停在那里。握紧拳头，它们便重新聚成圣诞树。

**[打开圣诞树](https://daniel-starr.github.io/sparkfield/)**

## 怎么玩

打开页面后，拖动可以旋转圣诞树，轻点一只 Hello Kitty 会让它弹动。在手机上用双指缩放，在电脑上用鼠标滚轮缩放。也可以直接点底部的「圣诞树」「烟花」「星环」试演三种队形。

想用手势控制时，点「开启摄像头」并允许访问，先让一只手完整入镜，掌心朝向镜头。

| 手势 | 画面变化 |
| --- | --- |
| 慢慢张开五指 | 挂件向外扩散，张得越开，烟花越大 |
| 慢慢收拢手指，握成拳头 | 挂件逐渐回到树上 |
| 拇指与食指捏合，其余手指自然展开 | 精细识别就绪后，挂件会排成星环 |

首次开启时，轻量模式先支持张掌和握拳，单色背景下更容易识别。精细识别模型在后台加载，如果下载中断，可以点「重试精细识别」。摄像头画面仅在本机处理。

## 看照片和挂照片

初次打开时相册为空。点击「＋ 挂照片」→「从相册选择」，可以把多张照片挂到树上。轻点小相框查看大图，点「从树上取下」即可移除。

照片保存在当前设备、当前浏览器的 IndexedDB 中，刷新后仍可看到。朋友打开同一网址时会看到自己浏览器中的相册。

## 本地运行

项目使用 HTML、CSS 和 JavaScript，克隆仓库后可直接用 Python 3 启动静态服务器。

```sh
git clone https://github.com/Daniel-Starr/sparkfield.git
cd sparkfield
python -m http.server 8000 --bind 127.0.0.1
```

在支持 WebGL 的浏览器中打开 [本机预览](http://127.0.0.1:8000/)。要在手机上测试摄像头，可以直接使用上方的 HTTPS 在线体验链接。

## 项目结构

| 文件或目录 | 用途 |
| --- | --- |
| `index.html`、`studio.css`、`kitty-tree.css` | 网页入口、控件与移动端布局 |
| `kitty-model.js`、`kitty-tree.js` | Hello Kitty 模型、Three.js 场景、挂件动画与队形 |
| `studio.js`、`quick-hand.js`、`hand-loader.js` | 摄像头控制、轻量手势识别与 MediaPipe 模型加载 |
| `tree-photos.js` | 相框交互与本机相册存储 |
| `vendor/` | Three.js、MediaPipe 运行文件、手势模型及第三方许可 |

GitHub Pages 从 `main` 分支根目录发布。圣诞树的螺旋挂件造型参考了 [MochiTree](https://github.com/chong1113/mochi-tree)。
