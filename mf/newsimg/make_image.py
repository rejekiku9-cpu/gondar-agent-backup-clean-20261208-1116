import os
from PIL import Image, ImageDraw, ImageFont

W = H = 1024
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
INK = (24, 26, 30)
PAPER = (247, 244, 238)
RED = (178, 34, 38)
BLUE = (28, 60, 110)
GREY = (110, 112, 118)


def fit(draw, text, path, max_w, start):
    n = start
    while n > 8:
        f = ImageFont.truetype(path, n)
        if draw.textlength(text, font=f) <= max_w:
            return f
        n -= 1
    return ImageFont.truetype(path, 8)


def wrap(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= max_w:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


img = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(img)

# masthead band
d.rectangle([0, 0, W, 118], fill=INK)
f_mast = ImageFont.truetype(FONT_BOLD, 52)
d.text((40, 18), "THE DAY IN ONE FRAME", font=f_mast, fill=PAPER)
f_date = ImageFont.truetype(FONT_BOLD, 26)
d.text((40, 78), "WORLD NEWS  ·  WEDNESDAY, 18 NOVEMBER 2026", font=f_date, fill=(210, 205, 195))

y = 140

def story(y, kicker, headline, body, color, col_x, col_w):
    d.text((col_x, y), kicker, font=ImageFont.truetype(FONT_BOLD, 17), fill=color)
    y += 24
    f_h = fit(d, headline, FONT_BOLD, col_w, 34)
    d.text((col_x, y), headline, font=f_h, fill=INK)
    y += int(f_h.size) + 8
    f_b = ImageFont.truetype(FONT, 19)
    for line in wrap(d, body, f_b, col_w):
        d.text((col_x, y), line, font=f_b, fill=(60, 62, 66))
        y += 26
    return y + 20

# left column: war and diplomacy
LX, LW = 40, 460
y1 = story(y, "IRAN WAR", "US strikes Qeshm Island; Iran hits US bases", "US jets hit a missile site on Iran's Qeshm Island. Iran answered overnight with drone attacks on US forces in Bahrain and Kuwait. A third carrier group is in the region.", RED, LX, LW)
d.rectangle([LX, y1, LX + LW, y1 + 3], fill=(200, 196, 188)); y1 += 16
y1 = story(y1, "APEC SHENZHEN", "Trump, Xi, Putin meet in Shenzhen Thursday", "Putin and Xi met at APEC on Wednesday. Thursday brings the first three-way meeting of the US, Chinese and Russian presidents, focused on nuclear arms and the Iran war.", BLUE, LX, LW)
d.rectangle([LX, y1, LX + LW, y1 + 3], fill=(200, 196, 188)); y1 += 16
y1 = story(y1, "QUAD", "Quad leaders meet in Manila after 2 years", "Trump, Modi, Takaichi and Albanese held the first leader-level Quad summit in more than two years, in the Philippines capital.", BLUE, LX, LW)
d.rectangle([LX, y1, LX + LW, y1 + 3], fill=(200, 196, 188)); y1 += 16
y1 = story(y1, "OUTAGES", "Rubio: outages are unrelated, no cyberattack", "The US said the Microsoft, FAA, airline, bank and NSA network outages are unlinked, and denied an imminent Iranian 'dirty bomb' threat to Washington.", GREY, LX, LW)

# right column
RX, RW = 530, 454
y2 = story(y, "US MIDTERMS", "Peltola wins Alaska: Senate 56-44 for Democrats", "Mary Peltola beat Senator Dan Sullivan 50.1% to 45.8%, the last midterm race called, giving Democrats a 56-44 Senate majority.", BLUE, RX, RW)
d.rectangle([RX, y2, RX + RW, y2 + 3], fill=(200, 196, 188)); y2 += 16
y2 = story(y2, "AI / MARKETS", "Nvidia stands by Huang exit; stock slides", "The board unanimously accepted Jensen Huang's resignation and will not reinstate him. Shares fell more than 10% at the open on record earnings, down about a third since mid-October.", GREY, RX, RW)
d.rectangle([RX, y2, RX + RW, y2 + 3], fill=(200, 196, 188)); y2 += 16
y2 = story(y2, "UKRAINE", "Russia sends 141 drones overnight", "Air defenses downed or suppressed 126 of them. A UN mission says Russian attacks killed at least 372 civilians in October.", RED, RX, RW)
d.rectangle([RX, y2, RX + RW, y2 + 3], fill=(200, 196, 188)); y2 += 16
y2 = story(y2, "WORLD", "Prague train crash hurts 46 · FIFA challenger", "Two trains collided near Prague's main station, 46 hurt. FIFA: FFF president Diallo will challenge Infantino in the 2027 election.", GREY, RX, RW)

# footer strip
d.rectangle([0, H - 46, W, H], fill=INK)
f_f = ImageFont.truetype(FONT_BOLD, 17)
d.text((40, H - 34), "18 NOVEMBER 2026", font=f_f, fill=PAPER)
d.text((W - 40 - d.textlength("Sum of the world's news in one image", font=f_f), H - 34),
       "Sum of the world's news in one image", font=f_f, fill=(160, 155, 145))

img.save("entry.png", optimize=True)
print("ok", os.path.getsize("entry.png"), "bytes")
