# 星星游乐园

[在线游戏](https://game.ihaiu.com/) · [部署记录](https://github.com/ihaiucom/zeng_game_web/actions/workflows/pages.yml) · [玩法调研](./baby-game-references.md) · [美术素材](./art.md)

## 玩法

家长在大厅选择游戏。按住游戏右上角的小锁 2 秒打开设置，松开或移出会中止。点「返回大厅」换游戏。音效和全屏偏好保存在当前浏览器。

| 游戏 | 轻拍 | 滑动 |
| --- | --- | --- |
| 手指涂鸦 | 印出表情星星 | 留下变色彩线，约 8 秒后淡去 |
| 锦鲤池 | 激起水波，引鱼过来 | 鱼群追随手指，多点可分散鱼群 |
| 戳泡泡 | 戳破泡泡，点空处生成一个 | 连续戳破路径上的泡泡 |

建议由成人陪同。游戏区限制了页面平移、缩放、长按菜单和滚动传播。系统手势、浏览器返回键和设备防掌触仍可能生效。家长可在设备端使用 [引导式访问](https://support.apple.com/zh-cn/111795) 或 [固定应用](https://support.google.com/android/answer/9455138?hl=zh-Hans)。

## 开发与发布

使用 Node.js 22.17 或更新的 22.x 版本。在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

`src/main.ts` 注册游戏、分发多点触摸、控制动画和音效。新增游戏时实现 `src/common.ts` 的 `Game` 接口，在大厅数组挂上对应入口和封面。游戏以 CSS 像素处理触点，渲染分辨率单独控制。

`src/renderer.ts` 将静态素材和程序绘制的精灵合成图集，运行时用 WebGPU 提交三角形，无法初始化时回退到 WebGL 2。优先用 HTTPS 或 localhost 测试 WebGPU。打开游戏内的家长面板可确认当前后端。渲染帧率上限目标为 60 FPS，持续掉帧时降低分辨率。页面隐藏、设置打开、涂鸦画布清空后暂停渲染。不同手机上的帧率和温升仍需实测。

推送 `main` 后 GitHub Actions 先测试和构建，再将 `dist/` 部署到 Pages。自定义域名由仓库的 Pages 设置管理。网站使用相对路径，兼容项目子目录。发布后应在手机横竖屏下检查长按退出、连续触点、后台恢复及音效开关。
