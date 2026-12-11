# inf{music} · 无限音乐

在浏览器里持续生成多轨乐曲，或用虚拟键盘演奏和查询和弦。选定主音、速度、风格和随机种子，就能按乐句定位、复听和调整编排。

[打开无限音乐](https://codestoler.github.io/inf-music/) · [下载离线网页](https://github.com/codestoler/inf-music/releases/latest/download/inf-music-offline.zip)

## 离线使用

下载并解压 ZIP，打开「无限音乐」文件夹中的 `index.html`，点击「开始生成」。11 种乐器和 3 套鼓组随包提供。需要更多音色时，可在「音色库」下载或导入完整的 FluidR3Mono GM。

也可以先在线打开网页。在「音色库」看到「网页和内置音色已保存」后，断网仍可用同一浏览器打开原网址。浏览器清理站点数据后需重新保存。

## 项目文件

`docs/` 是可直接打开的静态网页，也是 GitHub Pages 的发布目录。和声、节奏、旋律、主题及配器分别位于 `harmony.js`、`rhythms.js`、`melody.js`、`theme.js` 和 `orchestration.js`。

在项目根目录运行以下命令，可验证编排引擎、刷新离线缓存清单并生成 `release/inf-music-offline.zip`。更新网页后将生成的 `docs/sw.js` 一同提交。

```sh
node --test tests/*.cjs
python3 tools/package.py
```

音色及圣咏数据的来源和许可见[音色授权](docs/assets/音色授权.html)和[巴赫作品说明](docs/bach-credits.html)。
