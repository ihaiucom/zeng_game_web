# 1 岁宝宝的拍打与滑动游戏参考

2027-01-01 · 首款游戏选型调研 · [手机扫码试玩图](./baby-game-qr.png)

**建议先试手指涂鸦、锦鲤池和动物躲猫猫。** 每款都试着拍一下空白处，再随手划一小段。观察手掌挡住落点时，周围有没有看得见的变化。这比能否准确点中一条鱼更适合用来筛选首款玩法。

六款均在桌面浏览器打开并试过操作，部分使用了 390 × 740 的窄屏视口。下表结合试玩观察与开发者说明。手机多指、整掌、系统手势和性能尚未实测。年龄标签只用于检索。[世界卫生组织的建议](https://www.who.int/zh/news-room/detail/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more)是 1 岁儿童避免久坐看屏幕，包括玩电脑游戏。以下链接供成人评估设计。

## 六款可直接打开的网页游戏

| 试玩入口 | 建议试的动作 | 值得借鉴的地方 |
| --- | --- | --- |
| 01 [手指涂鸦](https://tools.omikuji.dev/zh-cn/yubi-oekaki/) | 点「开始」。在同一处点两次，再随手划过画布。 | 点出泡泡，划出彩线，笔迹自行淡去。游戏中看不到工具栏，也不用选颜色或清屏。最贴近现有动作。 |
| 02 [锦鲤池 · Zen Pond](https://tinyhandsplay.com/?play=zen-pond) | 点「Tap to start」。先点没有鱼的水面，再按住、慢慢移动。 | [水波先出现，鱼再靠近或跟随](https://tinyhandsplay.com/games/zen-pond/)。可观察石子上的光影、鱼尾转向和水波扩散。首版可以省去选鱼食的步骤。 |
| 03 [动物躲猫猫 · Peekaboo](https://tinyhandsplay.com/?play=peekaboo) | 点「Tap to start」。点两处藏身点之间的草地，再反复点同一片区域。 | [离触点最近的动物会探头，叫一声再躲回去](https://tinyhandsplay.com/games/peekaboo/)。这个规则能让拍偏也有回应。家长可以跟着模仿叫声。 |
| 04 [小水族馆 · Little Aquarium](https://tinypawsgames.com/?game=little-aquarium) | 点黄色播放键。一次点鱼，一次点鱼群间的空水。 | [碰鱼会让它游一圈，碰水会落下鱼食](https://tinypawsgames.com/games/little-aquarium/)。同一动作有两种结果，画面上不需要切换模式的按钮。 |
| 05 [戳泡泡 · Bubble Pop](https://tinypawsgames.com/?game=bubble-pop) | 点黄色播放键。对比单点空隙和横扫一排泡泡。 | [划过的泡泡会接连破掉](https://tinypawsgames.com/games/bubble-pop/)。目标分散时容易拍空。如果采用，建议点在空处也能生出一颗泡泡。 |
| 06 [给狮子吹风 · Lion Breeze](https://toddlerarcade.com/games/lion-breeze) | 按住并拖动，观察狮子的表情和鬃毛，松开后再拍一下。 | 适合参考 3D 角色的连续动作。短拍时表现机会较少。试玩时家长设置上出现过问卷弹层，游戏区应避免这类打断。 |

## 大厅与防误触

家长可在 [Tiny Hands Play](https://tinyhandsplay.com/) 看按年龄展示游戏的大厅，在 [Toddler Arcade](https://toddlerarcade.com/ages/1-year-olds) 看按操作介绍游戏的列表。我们的大厅可在封面下标「随处拍」「划一划」「按住玩」，让家长按孩子会做的动作挑选。进入游戏后收起导航和链接。

| 机制 | 现有产品怎么做 | 对首款的启发 |
| --- | --- | --- |
| 隐藏设置 | 手指涂鸦按住屏幕顶部约 2 秒。Lion Breeze 按住锁图标约 2 秒。两种入口均用鼠标长按验证过。 | 开始前展示退出提示。游戏内在离系统边缘有一定距离的位置长按，显示进度，松手取消。 |
| 退出确认 | Peekaboo 点左上角的 × 后还要选择离开或继续。 | 确认键与长按位置错开，避免在同一点连拍两次就退出。 |
| 区分换游戏和退出 | Tiny Paws 有单独的返回菜单按钮。电脑键入 `parent` 可打开家长面板，选「Exit & unlock」后再确认一次。按[该站说明](https://tinypawsgames.com/games/bubble-pop/)，触屏入口是同时按住左右上角 2.5 秒。 | 首款建议把返回大厅也放进家长面板。多指操作可能与系统手势冲突，需要真机验证。 |

### 网页能控制到哪一步

- **游戏画布内**可以使用 [`touch-action: none`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) 减少浏览器接管平移和捏合缩放。大厅和家长说明页保留正常缩放。游戏期间可用 [`overscroll-behavior`](https://www.w3.org/TR/css-overscroll-1/) 在支持的浏览器中减少下拉刷新和滚动到边界触发的导航。
- **系统和浏览器保留的操作**仍可能退出[全屏](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API/Guide)、返回或切换应用。可向家长说明 [iPhone / iPad 引导式访问](https://support.apple.com/zh-cn/111795)和 [Android 固定应用](https://support.google.com/android/answer/9455138?hl=zh-Hans)。固定浏览器只能限制切换应用，浏览器内仍能操作其他页面。
- **手掌可能被设备过滤。** [Pointer Events 规范](https://www.w3.org/TR/pointerevents3/#the-pointercancel-event)列出了防掌触导致输入取消的情况。收到一个有效触点就应该触发完整反馈。多指落下时合并过密的音效，收到 `pointercancel` 时及时结束跟随、清除长按状态。

## 候选方案《小鱼来啦》

首轮只验证一个场景。浅水下有几条颜色容易分辨的小鱼。拍在任何地方，水波立即扩散到手掌外，最近的小鱼转身游来。手指滑动时留下一串逐渐淡去的气泡。手指抬起后，鱼在落点附近停一下，再慢慢游开。即使手已经拿开，也能看清刚才那一拍带来的变化。

把美术投入集中在水底光斑、鱼鳞和转身摆尾上。保持画面安静，不加分数、失败、倒计时催促或自动连玩。PC 用鼠标模拟点击和拖动。后续做 WebGPU 原型时，再分别在目标手机上测试连续拍打、边缘滑动、双指捏合、切后台恢复以及持续运行时的帧率和温升。60 FPS 和低发热是待验证目标。

![六款游戏的手机试玩二维码](./baby-game-qr.png)
