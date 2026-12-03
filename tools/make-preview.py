# -*- coding: utf-8 -*-
"""
把 shots/ 里的六张截图拼成一张预览图。

截图怎么来（H5 版，跑在 5188 端口）：
    npm run build:h5
    python -m http.server 5188 --bind 127.0.0.1 -d dist/build/h5
    msedge --headless=new --window-size=750,1624 --screenshot=shots/mp-xx.png "http://127.0.0.1:5188/#/pages/xx/index"

为什么是 750 宽：小程序以 750rpx 为屏幕宽度，H5 端 rpx 会换算成 rem，
视口宽度正好 750 时 1rpx = 1px，截图就是设计稿原尺寸。
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "shots")
OUT = os.path.join(ROOT, "docs")

TILES = [
    ("mp-home.png", "首页", "统计 / 分类 / 今日一味 / 城中事"),
    ("mp-city.png", "城市导览", "郑州 / 驻马店 · 景点 · 半日路线"),
    ("mp-ask.png", "问牌牌 · 作答", "检索作答 + 依据 2 条"),
    ("mp-refuse.png", "问牌牌 · 拒答", "超出河南范围直接拒绝"),
    ("mp-me.png", "我的", "游客态 · 收藏 / 浏览 / 问答"),
    ("mp-article.png", "文章详情", "封面 · 正文 · 引文 · 收藏"),
]

PAPER = (247, 242, 231)
INK = (36, 31, 26)
MUTED = (139, 131, 120)
LINE = (226, 216, 198)


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


F_TITLE = font(r"C:\Windows\Fonts\msyhbd.ttc", 40)
F_SUB = font(r"C:\Windows\Fonts\msyh.ttc", 20)
F_NAME = font(r"C:\Windows\Fonts\msyhbd.ttc", 22)
F_NOTE = font(r"C:\Windows\Fonts\msyh.ttc", 16)

SCALE = 0.62  # 750 → 465
TW, TH = int(750 * SCALE), int(1624 * SCALE)
GAP, PAD, HEAD, LABEL, ROWGAP, FOOT = 26, 40, 150, 66, 34, 70


def build():
    cols, rows = 3, 2
    W = PAD * 2 + TW * cols + GAP * (cols - 1)
    H = HEAD + (TH + LABEL) * rows + ROWGAP * (rows - 1) + FOOT
    sheet = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(sheet)

    d.text((PAD, 34), "一城一味 · 小程序六屏", font=F_TITLE, fill=INK)
    d.text((PAD, 92), "uni-app / Vue 3 / TypeScript　·　目标端 微信 / 支付宝小程序", font=F_SUB, fill=MUTED)

    for i, (name, title, note) in enumerate(TILES):
        r, c = divmod(i, 3)
        x = PAD + c * (TW + GAP)
        y = HEAD + r * (TH + LABEL + ROWGAP)
        img = Image.open(os.path.join(SHOTS, name)).convert("RGB").resize((TW, TH), Image.LANCZOS)
        sheet.paste(img, (x, y))
        d.rectangle([x, y, x + TW - 1, y + TH - 1], outline=LINE, width=1)
        d.text((x, y + TH + 14), title, font=F_NAME, fill=INK)
        d.text((x, y + TH + 42), note, font=F_NOTE, fill=MUTED)

    d.line([(PAD, H - FOOT + 8), (W - PAD, H - FOOT + 8)], fill=LINE, width=1)
    d.text((PAD, H - FOOT + 22),
           "截图取自 H5 构建（与小程序同一份代码）　·　图标与插画为项目自绘线稿",
           font=F_NOTE, fill=MUTED)

    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, "preview-mp.png")
    sheet.save(out, optimize=True)
    print("written", out, sheet.size)


if __name__ == "__main__":
    build()
