# 金刚经读本与动画

这里收录鸠摩罗什译《金刚般若波罗蜜经》公版原文、白话提要，以及六集故事动画。

- [金刚般若波罗蜜经.md](金刚般若波罗蜜经.md)：全文
- [解释与应用.md](解释与应用.md)：好处、智慧、公司运营与生活应用、三十二分提要
- [animation/index.html](animation/index.html)：分集动画播放页

动画分集：

1. 祇园请问
2. 降伏其心
3. 无住生心
4. 破相见真
5. 忍辱无我
6. 如梦幻泡影

本地预览：

```bash
python3 scripts/build_audio.py
python3 -m http.server 8765
```

然后打开 `http://127.0.0.1:8765/animation/index.html`。
