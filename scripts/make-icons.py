"""Генерация иконок MyDoc в фирменных цветах клиники."""

from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "mobile", "assets")

MAGENTA = (198, 0, 127)
WHITE = (255, 255, 255)
FONT = "C:/Windows/Fonts/segoeuib.ttf"


def make_canvas(size, bg):
    return Image.new("RGBA", (size, size), bg)


def draw_m(img, size, ratio=0.56, color=WHITE):
    draw = ImageDraw.Draw(img)
    font = ImageFont.truetype(FONT, int(size * ratio))
    text = "M"
    bbox = draw.textbbox((0, 0), text, font=font)
    w = bbox[2] - bbox[0]
    h = bbox[3] - bbox[1]
    x = (size - w) / 2 - bbox[0]
    y = (size - h) / 2 - bbox[1]
    draw.text((x, y), text, font=font, fill=color)
    return img


# Основная иконка: маджента + белая M
icon = make_canvas(1024, MAGENTA)
draw_m(icon, 1024, 0.56)
icon.convert("RGB").save(os.path.join(ASSETS, "icon.png"), "PNG")

# Adaptive foreground: белая M на прозрачном, с запасом под маску
fg = make_canvas(1024, (0, 0, 0, 0))
draw_m(fg, 1024, 0.46)
fg.save(os.path.join(ASSETS, "android-icon-foreground.png"), "PNG")

# Фон adaptive icon
bg = make_canvas(1024, MAGENTA)
bg.convert("RGB").save(os.path.join(ASSETS, "android-icon-background.png"), "PNG")

# Monochrome: белая M на прозрачном
mono = make_canvas(1024, (0, 0, 0, 0))
draw_m(mono, 1024, 0.46)
mono.save(os.path.join(ASSETS, "android-icon-monochrome.png"), "PNG")

# Splash: скруглённый квадрат с M на прозрачном фоне
splash = make_canvas(512, (0, 0, 0, 0))
draw = ImageDraw.Draw(splash)
draw.rounded_rectangle([56, 56, 456, 456], radius=120, fill=MAGENTA)
draw_m(splash, 512, 0.34)
splash.save(os.path.join(ASSETS, "splash-icon.png"), "PNG")

# Favicon
fav = make_canvas(64, MAGENTA)
draw_m(fav, 64, 0.58)
fav.convert("RGB").save(os.path.join(ASSETS, "favicon.png"), "PNG")

print("icons:", sorted(os.listdir(ASSETS)))
