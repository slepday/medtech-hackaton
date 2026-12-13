"""Генерация презентации MyDoc Mobile (16:9) в фирменных цветах клиники."""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
import os

INK = RGBColor(0x1B, 0x1B, 0x1B)
SOFT = RGBColor(0x44, 0x44, 0x44)
MUTED = RGBColor(0x6F, 0x6F, 0x6F)
LINE = RGBColor(0xE6, 0xE6, 0xE6)
MAGENTA = RGBColor(0xC6, 0x00, 0x7F)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
PINK = RGBColor(0xFD, 0xF0, 0xF7)

FONT = "Segoe UI"

ASSETS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "assets")

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def slide():
    s = prs.slides.add_slide(BLANK)
    bg = s.background.fill
    bg.solid()
    bg.fore_color.rgb = WHITE
    return s


def text(s, x, y, w, h, value, size=18, color=INK, bold=False, align=PP_ALIGN.LEFT,
         spacing=1.15, anchor=MSO_ANCHOR.TOP):
    box = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    lines = value if isinstance(value, list) else [value]
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(6)
        run = p.add_run()
        run.text = line
        run.font.name = FONT
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
    return box


def rule(s, x, y, w, color=LINE, h=0.012):
    shp = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid()
    shp.fill.fore_color.rgb = color
    shp.line.fill.background()
    return shp


def label(s, value, y=0.55):
    text(s, 0.8, y, 11.7, 0.3, value.upper(), 10, MUTED, True)


def footer(s, page):
    rule(s, 0.8, 6.95, 11.73)
    text(s, 0.8, 7.05, 8, 0.3, "MyDoc Mobile · MedTech Hackathon 2026", 9, MUTED)
    text(s, 11.5, 7.05, 1.0, 0.3, str(page), 9, MUTED, align=PP_ALIGN.RIGHT)


def notes(s, value):
    s.notes_slide.notes_text_frame.text = value


# 1 ─ титул
s = slide()
rule(s, 0.8, 1.55, 0.9, MAGENTA, 0.05)
text(s, 0.8, 1.8, 9.5, 1.4, "MyDoc Mobile", 54, INK, True)
text(s, 0.8, 3.05, 8.8, 1.0, "Единое приложение для пациентов и врачей", 26, SOFT)
text(s, 0.8, 4.3, 8.8, 1.2,
     ["Запись, протоколы и документы из действующей МИС MyDoc",
      "две клиники в одном приложении · iOS и Android"], 16, MUTED)
text(s, 0.8, 6.1, 8, 0.4, "MedTech Hackathon 2026 · команда ____________", 13, MUTED)
text(s, 0.8, 6.5, 8, 0.4, "13 декабря 2026", 13, MUTED)
notes(s, "Здравствуйте. MyDoc Mobile — одно приложение для пациентов и врачей, "
         "которое работает с действующей МИС клиники, а не с макетом.")

# 2 ─ проблема
s = slide()
label(s, "Проблема")
text(s, 0.8, 1.15, 10.5, 1.0, "Клиника живёт в десктопной МИС,\nпациент — в телефоне", 36, INK, True)
rule(s, 0.8, 2.75, 5.2)
items = [
    ("Запись и результаты — по звонку", "Пациент звонит в регистратуру, чтобы записаться, перенести приём или узнать результат."),
    ("Протоколы после приёма", "Врач заполняет документы на десктопе, пациент получает их с задержкой."),
    ("Две клиники — два опыта", "У каждой клиники свои услуги, врачи и правила, но пациент хочет одно приложение."),
]
y = 3.0
for title, body in items:
    text(s, 0.8, y, 5.4, 0.35, title, 17, INK, True)
    text(s, 0.8, y + 0.4, 5.9, 0.8, body, 13, MUTED)
    y += 1.25
text(s, 7.2, 2.9, 5.2, 3.2,
     ["Что требует ТЗ:", "мобильный доступ к записи, расписанию,",
      "карточке пациента, протоколам, анализам,",
      "документам и платежам — через существующий API."], 14, SOFT)
rule(s, 7.2, 2.65, 5.2, MAGENTA, 0.03)
footer(s, 2)
notes(s, "Боль не в отсутствии приложения вообще, а в разрыве между МИС и пациентом. "
         "Плюс разные клиники — разный опыт.")

# 3 ─ решение
s = slide()
label(s, "Решение")
text(s, 0.8, 1.15, 11.5, 0.8, "Одно приложение. Действующая МИС. Две клиники.", 36, INK, True)
cols = [
    ("Пациент", [
        "вход по телефону и паролю",
        "выбор клиники и услуги",
        "запись, перенос, отмена",
        "история приёмов",
        "протоколы и документы",
        "бонусы и платежи",
    ]),
    ("Врач", [
        "вход по паролю или коду",
        "расписание на день",
        "карточка и история",
        "протокол по шаблону",
        "сохранение за минуту",
        "пациент видит документ",
    ]),
]
x = 0.8
for title, rows in cols:
    text(s, x, 2.4, 5.2, 0.4, title, 20, MAGENTA, True)
    for i, row in enumerate(rows):
        text(s, x, 3.0 + i * 0.52, 5.2, 0.4, "—  " + row, 15, SOFT)
    x += 6.0
rule(s, 0.8, 6.35, 11.73)
text(s, 0.8, 6.45, 11.7, 0.4, "Плюс памятка подготовки к исследованию — меньше повторных УЗИ и анализов.", 14, MUTED)
footer(s, 3)
notes(s, "Слева пациент, справа врач. Всё, что видит пользователь, связано с реальными данными клиники.")

# 4 ─ демо
s = slide()
label(s, "Демо за 3 минуты")
text(s, 0.8, 1.15, 11, 0.8, "Три экрана, которые всё объясняют", 36, INK, True)
steps = [
    ("01", "Пациент записывается", "Услуга → врач → свободный слот → подтверждение. Запись уходит в МИС."),
    ("02", "Перенос и документы", "Перенос на другой слот. Протокол УЗИ из карточки пациента."),
    ("03", "Врач заполняет протокол", "Расписание → карточка → шаблон → сохранение. Пациент видит документ."),
]
x = 0.8
for num, title, body in steps:
    text(s, x, 2.6, 3.6, 0.6, num, 30, MAGENTA, True)
    rule(s, x, 3.3, 3.4)
    text(s, x, 3.5, 3.5, 0.7, title, 18, INK, True)
    text(s, x, 4.25, 3.5, 1.4, body, 13, MUTED)
    x += 4.15
footer(s, 4)
notes(s, "Показываем на двух телефонах: Android — пациент, iPhone — врач. Один сценарий, без слайдов.")

# 5 ─ интерфейс
s = slide()
label(s, "Интерфейс")
text(s, 0.8, 1.15, 11, 0.8, "Панель пациента и панель врача", 36, INK, True)
shots = [
    ("screen-home.jpg", "Пациент: клиники,\nближайший приём,\nподготовка"),
    ("screen-doctor.jpg", "Врач: расписание дня,\nфильтры,\nследующий пациент"),
    ("screen-card.jpg", "Врач: карточка,\nИИН и телефон,\nистория из МИС"),
]
x = 0.8
for name, caption in shots:
    s.shapes.add_picture(os.path.join(ASSETS, name), Inches(x), Inches(1.95), height=Inches(4.3))
    text(s, x, 6.4, 2.0, 0.6, caption, 9, MUTED, spacing=1.1)
    x += 2.15
text(s, 7.5, 2.0, 5.0, 0.4, "Что видно на экранах", 15, INK, True)
for i, row in enumerate([
    "пациент: две клиники, запись, документы;",
    "врач: журнал на день, фильтры, звонок;",
    "карточка: ИИН, история, протоколы МИС;",
    "протокол по шаблону — один экран;",
    "памятка подготовки к исследованию.",
]):
    text(s, 7.5, 2.5 + i * 0.5, 5.0, 0.4, "•  " + row, 12.5, SOFT)
rule(s, 7.5, 5.35, 4.9, MAGENTA, 0.03)
text(s, 7.5, 5.5, 4.9, 1.2,
     ["Снято на iPhone в Expo Go.", "Данные — тестовый контур MyDoc:",
      "два филиала, реальные протоколы."], 11, MUTED)
footer(s, 5)
notes(s, "Показываем реальные экраны, а не макеты. Слева пациент, в центре журнал врача, справа карточка с данными из МИС.")

# 6 ─ архитектура
s = slide()
label(s, "Архитектура")
text(s, 0.8, 1.15, 11, 0.8, "Приложение → BFF → API MyDoc", 36, INK, True)

boxes = [
    ("Expo / React Native", "iOS и Android\nодин код", 0.8),
    ("BFF · Node + Fastify", "сессии и роли\nочередь 1 запрос / 2 с\nкэш и протоколы", 4.55),
    ("API MyDoc", "филиалы, услуги\nжурнал, слоты\nосмотры", 8.3),
]
for title, body, x in boxes:
    shp = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(2.5), Inches(3.4), Inches(1.9))
    shp.fill.solid()
    shp.fill.fore_color.rgb = WHITE
    shp.line.color.rgb = LINE
    text(s, x + 0.25, 2.7, 3.0, 0.4, title, 15, INK, True)
    text(s, x + 0.25, 3.15, 2.9, 1.1, body, 11, MUTED)
    if x < 8:
        text(s, x + 3.5, 3.25, 0.7, 0.4, "→", 24, MAGENTA, True)

text(s, 0.8, 4.9, 11.6, 0.4, "Почему BFF обязателен", 15, INK, True)
reasons = [
    "токен клиники нельзя хранить в телефоне и публичном репозитории;",
    "лимит API — 1 запрос в 2 секунды, нужна очередь и кэш;",
    "в API нет пользовательской авторизации — роли на BFF;",
    "протоколы и документы хранятся локально по согласованию с заказчиком.",
]
for i, r in enumerate(reasons):
    text(s, 0.8, 5.35 + i * 0.34, 11.6, 0.3, "•  " + r, 12, MUTED)
footer(s, 6)
notes(s, "Токен хранится только на сервере. Это же решает лимит запросов и отсутствие авторизации в API.")

# 6 ─ что сделано
s = slide()
label(s, "Что сделано")
text(s, 0.8, 1.15, 11, 0.8, "Не макет, а рабочая интеграция", 36, INK, True)
stats = [
    ("2", "клиники\nв одном приложении"),
    ("19", "услуг онлайн-записи\nиз API"),
    ("5", "реальных протоколов\nиз карточки пациента"),
    ("3", "сценария записи:\nсоздание, перенос, отмена"),
]
x = 0.8
for value, caption in stats:
    text(s, x, 2.5, 2.8, 1.0, value, 44, MAGENTA, True)
    text(s, x, 3.6, 2.7, 1.0, caption, 12, MUTED)
    rule(s, x, 4.95, 2.6)
    x += 3.05
text(s, 0.8, 5.3, 11.6, 1.2,
     ["Запись и перенос создаются в действующей МИС через API.",
      "Врач сохраняет протокол, пациент сразу видит документ.",
      "Вход врача по паролю и по коду WhatsApp."], 14, SOFT)
footer(s, 7)
notes(s, "Цифры не из презентации, а из тестового контура: два филиала, 19 услуг, 5 осмотров у пациента.")

# 7 ─ ограничения
s = slide()
label(s, "Ограничения и пилот")
text(s, 0.8, 1.15, 11, 0.8, "Что уже можно внедрять,\nа что требует API", 34, INK, True)
text(s, 0.8, 2.8, 5.6, 0.4, "Есть в API — работает", 16, MAGENTA, True)
for i, r in enumerate([
    "филиалы, услуги, врачи, слоты;",
    "создание, перенос, отмена записи;",
    "журнал, история, карточка;",
    "протоколы исследований (чтение).",
]):
    text(s, 0.8, 3.3 + i * 0.4, 5.5, 0.3, "•  " + r, 13, SOFT)
text(s, 6.9, 2.8, 5.6, 0.4, "Нет в API — локально или позже", 16, MUTED, True)
for i, r in enumerate([
    "авторизация пациента и врача;",
    "запись протокола и шаблоны;",
    "файлы УЗИ, анализы, бонусы;",
    "подпись PNG, push, онлайн-оплата.",
]):
    text(s, 6.9, 3.3 + i * 0.4, 5.5, 0.3, "•  " + r, 13, MUTED)
rule(s, 0.8, 5.25, 11.73)
text(s, 0.8, 5.4, 11.6, 0.9,
     ["Для пилота нужны: методы авторизации, формат шаблонов и протоколов,",
      "доступ к файлам исследований, сценарий оплаты WebKassa/Kaspi."], 13, SOFT)
footer(s, 8)
notes(s, "Честно разделяем: запись уже реальная, протоколы — по согласованию локально.")

# 8 ─ ссылки
s = slide()
label(s, "Материалы")
text(s, 0.8, 1.2, 11, 0.9, "Ссылки и доступы", 40, INK, True)
rows = [
    ("GitHub", "github.com/slepday/medtech-hackaton"),
    ("Android", "APK · QR-код справа"),
    ("Web", "mydoc-bff.onrender.com"),
    ("iOS", "Expo Go по ссылке из формы"),
    ("Пациент", "+7 777 788 8888 · n65E7759"),
    ("Врач", "+7 999 123 45 61 · demo1234"),
]
y = 2.55
for k, v in rows:
    text(s, 0.8, y, 2.2, 0.4, k, 12, MUTED)
    text(s, 3.1, y - 0.04, 6.5, 0.4, v, 15, INK)
    rule(s, 0.8, y + 0.42, 8.8, LINE)
    y += 0.66
s.shapes.add_picture(
    os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "assets", "qr-apk.png"),
    Inches(10.0), Inches(2.9), Inches(2.3), Inches(2.3),
)
text(s, 10.0, 5.3, 2.3, 0.3, "APK для Android", 10, MUTED, align=PP_ALIGN.CENTER)
text(s, 0.8, 6.45, 8.6, 0.4, "Спасибо. Готовы показать живой сценарий.", 16, MAGENTA, True)
footer(s, 9)
notes(s, "Ссылки и доступы — в итоговой форме. Спасибо за внимание.")

out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "MyDoc-pitch.pptx")
prs.save(out)
print("saved", out, os.path.getsize(out))
