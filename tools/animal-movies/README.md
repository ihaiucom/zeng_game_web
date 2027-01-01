# 动物小短片

## 绘本版

在仓库根目录运行下列命令可重新制作短片。需要 Node.js 和带有 libx264 的 FFmpeg。若 FFmpeg 不在 PATH 中，可通过环境变量 `FFMPEG` 指定可执行文件的路径。绘图依赖只在制作素材时使用。

```sh
npm install --prefix tools/animal-movies --no-save --no-package-lock @napi-rs/canvas@0.1.80
node tools/animal-movies/render.cjs sheet 0,24,56 0.55 3
node tools/animal-movies/render.cjs encode 0,24,56
```

`sheet` 在仓库根目录输出预览图 `animal-sheet.png`。参数依次为编号列表、片中位置（0 到 1 之间）和每行张数。编号从 0 开始，见 `src/animal-scenes.js` 顶部的 `names`。`encode` 会覆盖指定编号的 MP4，省略编号时处理全部动物。

视频为 800 × 500、24 帧每秒、6 秒的无声循环动画。每个文件的名字与 `src/picture-book.ts` 的 `movie` 字段对应。游戏独立控制朗读和声音，可切换音色、静音和名称重复次数。

## 实拍版

`public/art/learn/movies/real/` 中的短片由真实动物影像剪辑而成，文件名和规格与绘本版相同。绘本版生成器不会覆盖这些文件。每部短片的原作链接、作者和许可列在 [animal-video-credits.html](../../public/animal-video-credits.html)。

更换实拍镜头时，选择符合图卡和小知识的素材，检查原作许可并同步更新署名。截取动作清楚的片段，按主体位置裁成 8∶5，去掉原声和字幕，调整到 6 秒，以 H.264 Main、yuv420p 和 faststart 输出。实拍画面需要不同解说时，在 `src/picture-book.ts` 的 `realMovieFacts` 中按视频名填写。运行 `npm test` 检查两套文件和缓存逻辑。
