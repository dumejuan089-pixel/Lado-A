"""Banner animado de A Punto Car Service para los espacios de arriba de la portada (3:1).
Arma banner-apunto.webp (animado, 960 x 320 = el doble de 480 x 160) y una vista fija banner-apunto-fijo.png.
Uso (desde esta carpeta): python armar-banner.py
Fotos: foto-taller.webp (los elevadores) y logo-recortado.png (sale de foto-logo-pared.png)."""
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter, ImageChops
import math

W, H = 960, 320
FPS = 15
TOTAL = 8.0                       # segundos de una vuelta
AZUL = (72, 122, 210)
AZUL_OSC = (34, 68, 140)
AMARILLO = (246, 212, 20)
ROJO = (180, 40, 38)
NEGRO = (20, 20, 22)
BLANCO = (255, 255, 255)
F = 'C:/Windows/Fonts/'
f_marca = ImageFont.truetype(F + 'seguibli.ttf', 58)      # «car service» negrita cursiva, como el cartel
f_rotulo = ImageFont.truetype(F + 'ariblk.ttf', 23)
f_ig = ImageFont.truetype(F + 'ariblk.ttf', 31)

# ---------- material ----------
logo = Image.open('logo-recortado.png').convert('RGBA')
logo = logo.crop((0, 0, logo.width, 762))                   # solo el escudo (sin las letras de la pared)
r, g, b, a = logo.split()
rgb = Image.merge('RGB', (r, g, b))
rgb = ImageEnhance.Brightness(rgb).enhance(1.22)
rgb = ImageEnhance.Color(rgb).enhance(1.15)
logo = Image.merge('RGBA', (*rgb.split(), a))
ESC_H = 152
ESC_X, ESC_Y = 22, 22
escudo = logo.resize((round(logo.width * ESC_H / logo.height), ESC_H), Image.LANCZOS)

foto = Image.open('foto-taller.webp').convert('RGB')
# las patentes de los autos de clientes ya vienen difuminadas en foto-taller.webp
foto = ImageEnhance.Contrast(foto).enhance(1.08)
foto = ImageEnhance.Color(foto).enhance(1.12)

# panel de la foto: borde izquierdo en diagonal
PX_TOP, PX_BOT = 588, 528
PW = W - PX_BOT


def recorte_foto(zoom):
    """Encuadre de los dos elevadores; zoom > 1 acerca hacia el Toyota."""
    cx, cy = 470, 600                                      # centro: auto en el elevador
    ancho = 860 / zoom
    alto = ancho * H / PW
    caja = (cx - ancho / 2, cy - alto / 2, cx + ancho / 2, cy + alto / 2)
    return foto.resize((PW, H), Image.LANCZOS, box=caja)


FOTO_ZOOM = {}


def panel_foto(zoom):
    k = round(zoom, 3)
    if k not in FOTO_ZOOM:
        FOTO_ZOOM[k] = recorte_foto(k)
    return FOTO_ZOOM[k]


def mascara_diagonal(dx, extra=0):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon([(PX_TOP + dx - extra, 0), (W + dx, 0), (W + dx, H), (PX_BOT + dx - extra, H)], fill=255)
    return m


def texto_espaciado(d, xy, txt, fuente, fill, esp):
    x, y = xy
    for ch in txt:
        d.text((x, y), ch, font=fuente, fill=fill)
        x += d.textlength(ch, font=fuente) + esp
    return x


def icono_ig(d, x, y, s, col):
    w = max(2, round(s * 0.11))
    d.rounded_rectangle((x, y, x + s, y + s), radius=round(s * 0.3), outline=col, width=w)
    c = s * 0.25
    d.ellipse((x + s / 2 - c, y + s / 2 - c, x + s / 2 + c, y + s / 2 + c), outline=col, width=w)
    p = s * 0.07
    d.ellipse((x + s * 0.76 - p, y + s * 0.24 - p, x + s * 0.76 + p, y + s * 0.24 + p), fill=col)


# ---------- capas fijas ----------
TX = ESC_X + escudo.width + 16                              # los textos arrancan a la derecha del escudo
capa_marca = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(capa_marca)
d.text((TX, 108), 'car service', font=f_marca, fill=NEGRO, anchor='ls')
capa_rotulo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(capa_rotulo)
d.rectangle((TX + 3, 126, TX + 9, 156), fill=ROJO)
fin_rotulo = texto_espaciado(d, (TX + 19, 127), 'TALLER MECÁNICO', f_rotulo, AZUL_OSC, 2.4)
capa_ig = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(capa_ig)
ig_txt = '@apuntocarservice'
tw = d.textlength(ig_txt, font=f_ig)
x0, y0, alto = ESC_X + 2, 204, 70
fin_ig = x0 + 78 + tw + 28
d.rounded_rectangle((x0, y0, fin_ig, y0 + alto), radius=alto // 2, fill=AMARILLO)
icono_ig(d, x0 + 22, y0 + 17, 36, NEGRO)
d.text((x0 + 76, y0 + alto / 2 + 1), ig_txt, font=f_ig, fill=NEGRO, anchor='lm')
fin_marca = TX + d.textlength('car service', font=f_marca)
for nombre, fin, y in (('car service', fin_marca, 100), ('rótulo', fin_rotulo, 140), ('instagram', fin_ig, 240)):
    limite = PX_TOP - (PX_TOP - PX_BOT) * y / H - 34      # donde empiezan las franjas azul y amarilla
    print(f'{nombre}: termina en {fin:.0f}, la franja en {limite:.0f}', '' if fin < limite else '<<< SE PISA')


# ---------- animación ----------
def ease_out(t):
    return 1 - (1 - t) ** 3


def ease_back(t):
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2


def tramo(t, a, b):
    return 0.0 if t <= a else 1.0 if t >= b else (t - a) / (b - a)


def con_alfa(capa, alfa, dx=0, dy=0):
    if alfa <= 0:
        return None
    c = capa
    if dx or dy:
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0)); c.paste(capa, (round(dx), round(dy)))
    if alfa < 1:
        c = c.copy(); c.putalpha(c.split()[3].point(lambda v: round(v * alfa)))
    return c


def cuadro(t):
    salida = tramo(t, TOTAL - 0.35, TOTAL)                 # al final se apaga todo y vuelve a empezar
    vis = 1 - ease_out(salida)
    img = Image.new('RGBA', (W, H), BLANCO + (255,))
    # fondo: rayas suaves
    # foto que entra desde la derecha + franjas azul y amarilla
    e = ease_out(tramo(t, 0.0, 0.6))
    if e > 0 and vis > 0:
        dx = (1 - e) * (W - PX_BOT + 40)
        tz = math.floor(t * 10) / 10                       # el acercamiento va a 10 cuadros por segundo (pesa menos)
        zoom = 1.0 + 0.14 * ease_out(tramo(tz, 4.3, 5.2))
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        franja = Image.new('RGBA', (W, H), AZUL + (255,))
        capa.paste(franja, (0, 0), mascara_diagonal(dx, 30))
        franja = Image.new('RGBA', (W, H), AMARILLO + (255,))
        capa.paste(franja, (0, 0), mascara_diagonal(dx, 14))
        f = Image.new('RGBA', (W, H), (0, 0, 0, 0)); f.paste(panel_foto(zoom), (round(PX_BOT + dx), 0))
        capa.paste(f, (0, 0), ImageChops.multiply(mascara_diagonal(dx), f.split()[3]))
        img.alpha_composite(con_alfa(capa, vis) if vis < 1 else capa)
    # escudo: aparece con rebote
    p = tramo(t, 0.35, 0.95)
    if p > 0 and vis > 0:
        s = max(0.05, ease_back(p)) if p < 1 else 1.0
        esc = escudo.resize((max(1, round(escudo.width * s)), max(1, round(escudo.height * s))), Image.LANCZOS)
        cx, cy = ESC_X + escudo.width / 2, ESC_Y + escudo.height / 2
        capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        capa.paste(esc, (round(cx - esc.width / 2), round(cy - esc.height / 2)), esc)
        # brillo que cruza el escudo
        b = tramo(t, 2.6, 3.3)
        if 0 < b < 1:
            brillo = Image.new('L', (W, H), 0)
            bx = ESC_X - 120 + b * (escudo.width + 240)
            ImageDraw.Draw(brillo).polygon([(bx, 0), (bx + 46, 0), (bx - 34, H), (bx - 80, H)], fill=150)
            brillo = brillo.filter(ImageFilter.GaussianBlur(10))
            brillo = ImageChops.multiply(brillo, capa.split()[3])
            capa.paste(Image.new('RGBA', (W, H), (255, 255, 255, 255)), (0, 0), brillo)
        img.alpha_composite(con_alfa(capa, min(1, p * 3) * vis))
    for capa, a, b, dx0, dy0 in ((capa_marca, 0.85, 1.3, -36, 0), (capa_rotulo, 1.15, 1.55, -24, 0), (capa_ig, 1.45, 1.95, 0, 30)):
        q = ease_out(tramo(t, a, b))
        c = con_alfa(capa, q * vis, dx0 * (1 - q), dy0 * (1 - q))
        if c:
            img.alpha_composite(c)
    # el puntito rojo late una vez
    return img.convert('RGB')


cuadros, tiempos = [], []
n = int(TOTAL * FPS)
for i in range(n):
    c = cuadro(i / FPS)
    if cuadros and ImageChops.difference(c, cuadros[-1]).getbbox() is None:
        tiempos[-1] += 1000 / FPS                          # cuadro igual al anterior: se alarga
    else:
        cuadros.append(c); tiempos.append(1000 / FPS)
tiempos = [round(x) for x in tiempos]
cuadros[0].save('banner-apunto.webp', save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0,
                quality=74, method=6, minimize_size=True)
cuadro(3.8).save('banner-apunto-fijo.png')
import os
print(f'{len(cuadros)} cuadros distintos, {sum(tiempos) / 1000:.1f} s, {os.path.getsize("banner-apunto.webp") // 1024} KB')
