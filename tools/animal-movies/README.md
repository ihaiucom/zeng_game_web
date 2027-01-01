# 动物小短片

在仓库根目录运行下列命令可重新制作短片。需要 Node.js 和带有 libx264 的 FFmpeg。若 FFmpeg 不在 PATH 中，可通过环境变量 `FFMPEG` 指定可执行文件的路径。绘图依赖只在制作素材时使用。

```sh
npm install --prefix tools/animal-movies --no-save --no-package-lock @napi-rs/canvas@0.1.80
node tools/animal-movies/render.cjs sheet 0,24,56 0.55 3
node tools/animal-movies/render.cjs encode 0,24,56
```

`sheet` 在仓库根目录输出预览图 `animal-sheet.png`。参数依次为编号列表、片中位置（0 到 1 之间）和每行张数。编号从 0 开始，见 `src/animal-scenes.js` 顶部的 `names`。`encode` 会覆盖指定编号的 MP4，省略编号时处理全部动物。

视频为 800 × 500、24 帧每秒、6 秒的无声循环动画。每个文件的名字与 `src/picture-book.ts` 的 `movie` 字段对应。游戏独立控制朗读和声音，可切换音色、静音和名称重复次数。
