from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import subprocess, tempfile, shutil

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output"
OUT.mkdir(exist_ok=True)
W, H = 720, 1280
FPS = 24
SLIDE_SECONDS = 4
FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_LIGHT = r"C:\Windows\Fonts\segoeuil.ttf"

slides = [
    {
        "tag": "BROWSER EXTENSION RELEASE KIT",
        "title": ["Does your store", "listing match", "what your", "extension does?"],
        "de": "Passt dein Store-Eintrag zu dem, was deine Erweiterung wirklich tut?",
        "graphic": "compare",
    },
    {
        "tag": "COMPARE THE CLAIMS",
        "title": ["Purpose · Permissions", "Data · Behavior"],
        "de": "Zweck · Berechtigungen · Daten · Verhalten",
        "graphic": "grid4",
    },
    {
        "tag": "CHECK THE RELEASE",
        "title": ["Package files", "Install steps", "Store claims"],
        "de": "Paketdateien · Installation · Store-Aussagen",
        "graphic": "grid3",
    },
    {
        "tag": "MAKE FINDINGS ACTIONABLE",
        "title": ["Record evidence.", "Track the next step."],
        "de": "Belege, offene Punkte, Zuständigkeit, nächster Schritt.",
        "graphic": "flow",
    },
    {
        "tag": "WHAT'S IN THE KIT",
        "title": ["PDF + editable", "Markdown checklists"],
        "de": "PDFs + bearbeitbare Markdown-Checklisten",
        "graphic": "included",
    },
    {
        "tag": "ENGLISH + STANDARD GERMAN",
        "title": ["Make pre-release", "reviews repeatable."],
        "de": "Prüfungen vor dem Release systematisch festhalten.",
        "graphic": "cta",
    },
]

def font(size, bold=False, light=False):
    path = FONT_BOLD if bold else (FONT_LIGHT if light else FONT_REG)
    return ImageFont.truetype(path, size)

def gradient():
    im = Image.new("RGB", (W, H))
    p = im.load()
    top = (7, 13, 27)
    bottom = (11, 26, 44)
    for y in range(H):
        t = y / (H - 1)
        col = tuple(round(top[i] * (1-t) + bottom[i] * t) for i in range(3))
        for x in range(W):
            p[x, y] = col
    d = ImageDraw.Draw(im, "RGBA")
    # Soft orbital arcs and restrained stars.
    d.ellipse((430, -190, 900, 280), outline=(41, 188, 220, 36), width=3)
    d.ellipse((470, -145, 840, 235), outline=(113, 99, 255, 28), width=2)
    for x,y,r in [(76,248,2),(628,205,2),(602,923,2),(112,1090,2),(570,1120,2),(514,350,1),(170,814,1)]:
        d.ellipse((x-r,y-r,x+r,y+r), fill=(187,224,245,110))
    return im

def text_center(draw, xy, text, f, fill):
    box = draw.textbbox((0,0), text, font=f)
    draw.text((xy[0]-(box[2]-box[0])/2, xy[1]), text, font=f, fill=fill)

def pill(draw, x, y, text, color=(39,208,213)):
    f = font(18, bold=True)
    box = draw.textbbox((0,0), text, font=f)
    tw, th = box[2]-box[0], box[3]-box[1]
    draw.rounded_rectangle((x,y,x+tw+34,y+th+24), radius=18, fill=(14,31,52), outline=(color[0],color[1],color[2],110), width=2)
    draw.text((x+17,y+10), text, font=f, fill=color)

def wrap_lines(draw, text, f, max_width):
    words = text.split()
    out, line = [], ""
    for word in words:
        trial = word if not line else line+" "+word
        if draw.textbbox((0,0),trial,font=f)[2] <= max_width:
            line = trial
        else:
            if line: out.append(line)
            line = word
    if line: out.append(line)
    return out

def draw_card(im, slide, i):
    d = ImageDraw.Draw(im, "RGBA")
    # Main panel.
    d.rounded_rectangle((38,54,682,1226), radius=40, fill=(9,20,37,235), outline=(68,102,142,105), width=2)
    # Header / brandless series marker.
    d.text((72,82), "RELEASE NOTES  /  EN · DE", font=font(17,bold=True), fill=(123,164,197))
    d.text((72,118), slide["tag"], font=font(18,bold=True), fill=(54,218,220))
    d.line((72,164,648,164), fill=(75,105,143,115), width=2)

    title_f = font(48 if len(slide["title"]) > 2 else 53, bold=True)
    y = 206
    for line in slide["title"]:
        d.text((72,y), line, font=title_f, fill=(244,248,252))
        y += 65
    # Accent stroke below English headline.
    d.rounded_rectangle((72,y+9,166,y+16), radius=4, fill=(52,219,217,255))
    # German supporting line.
    de_y = y + 48
    de_f = font(25)
    de_lines = wrap_lines(d, slide["de"], de_f, 560)
    for j,line in enumerate(de_lines):
        d.text((72,de_y+j*36), line, font=de_f, fill=(171,192,214))
    y_content = max(de_y + len(de_lines)*42 + 32, 520)

    typ = slide["graphic"]
    cyan=(48,215,215,255); violet=(154,139,255,255); green=(116,231,177,255); pale=(232,241,249,255)
    if typ == "compare":
        # Two matching tiles with a centered connector.
        d.rounded_rectangle((72,690,318,905),radius=24,fill=(16,39,62,255),outline=(48,215,215,145),width=2)
        d.rounded_rectangle((402,690,648,905),radius=24,fill=(26,31,65,255),outline=(154,139,255,145),width=2)
        text_center(d,(195,745),"STORE LISTING",font(19,bold=True),cyan)
        text_center(d,(195,802),"What it says",font(30,bold=True),pale)
        text_center(d,(525,745),"EXTENSION",font(19,bold=True),violet)
        text_center(d,(525,802),"What it does",font(30,bold=True),pale)
        d.line((327,798,393,798), fill=(205,222,242,220), width=4)
        d.polygon([(393,790),(405,798),(393,806)],fill=(205,222,242,220))
        pill(d,191,966,"COMPARE BEFORE RELEASE",green)
    elif typ == "grid4":
        labels=[("01","Purpose","Zweck"),("02","Permissions","Berechtigungen"),("03","Data handling","Datenverarbeitung"),("04","Behavior","Verhalten")]
        for j,(n,en,de) in enumerate(labels):
            yy=570+j*128
            d.rounded_rectangle((72,yy,648,yy+104),radius=20,fill=(14,31,52,255),outline=(69,100,137,100),width=1)
            d.text((96,yy+24),n,font=font(20,bold=True),fill=cyan if j%2==0 else violet)
            d.text((150,yy+17),en,font=font(26,bold=True),fill=pale)
            d.text((150,yy+55),de,font=font(20),fill=(151,175,199))
    elif typ == "grid3":
        labels=[("A","Package files","Paketdateien"),("B","Install steps","Installationshinweise"),("C","Store claims","Store-Aussagen")]
        for j,(n,en,de) in enumerate(labels):
            yy=600+j*150
            d.rounded_rectangle((72,yy,648,yy+120),radius=22,fill=(14,31,52,255),outline=(69,100,137,100),width=1)
            d.ellipse((94,yy+35,144,yy+85),fill=(48,215,215,34),outline=(48,215,215,160),width=2)
            text_center(d,(119,yy+46),n,font(20,bold=True),cyan)
            d.text((167,yy+23),en,font=font(26,bold=True),fill=pale)
            d.text((167,yy+64),de,font=font(20),fill=(151,175,199))
    elif typ == "flow":
        steps=[("EVIDENCE","Belege"),("OPEN ISSUE","Offener Punkt"),("OWNER","Zuständig"),("NEXT STEP","Nächster Schritt")]
        for j,(en,de) in enumerate(steps):
            yy=620+j*114
            d.rounded_rectangle((72,yy,648,yy+86),radius=20,fill=(14,31,52,255),outline=(69,100,137,100),width=1)
            d.rounded_rectangle((92,yy+27,106,yy+59),radius=6,fill=cyan if j<2 else violet)
            d.text((130,yy+14),en,font=font(21,bold=True),fill=pale)
            d.text((388,yy+14),de,font=font(20),fill=(151,175,199))
            if j < 3:
                d.line((100,yy+88,100,yy+110),fill=(95,130,165,150),width=2)
    elif typ == "included":
        cards=[
          ("PDFs","PRINTABLE / DRUCKBAR"),
          ("MARKDOWN","EDITABLE / BEARBEITBAR"),
          ("EXCEL + CSV","RELEASE LOG / PROTOKOLL"),
          ("EXAMPLE","FICTIONAL / FIKTIV"),
        ]
        for j,(a,b) in enumerate(cards):
            yy=600+j*120
            d.rounded_rectangle((72,yy,648,yy+94),radius=20,fill=(14,31,52,255),outline=(69,100,137,100),width=1)
            d.text((98,yy+17),a,font=font(25,bold=True),fill=cyan if j%2==0 else violet)
            d.text((330,yy+23),b,font=font(16,bold=True),fill=(176,195,214))
    elif typ == "cta":
        d.rounded_rectangle((72,603,648,815),radius=26,fill=(15,37,60,255),outline=(48,215,215,150),width=2)
        text_center(d,(360,642),"BROWSER EXTENSION",font(18,bold=True),cyan)
        text_center(d,(360,685),"RELEASE CHECK KIT",font(31,bold=True),pale)
        text_center(d,(360,735),"ENGLISH + STANDARD GERMAN",font(19,bold=True),violet)
        d.rounded_rectangle((117,855,603,957),radius=28,fill=(48,215,215,255))
        text_center(d,(360,875),"LINK IN CHANNEL PROFILE",font(22,bold=True),(7,20,31,255))
        text_center(d,(360,914),"KANALLINK IM PROFIL",font(17,bold=True),(7,20,31,255))
        text_center(d,(360,1000),"US$17.75",font(24,bold=True),pale)
        d.line((110,1061,610,1061),fill=(75,105,143,125),width=1)
        text_center(d,(360,1080),"Self-review aid · not a security audit",font(18), (178,195,212))
        text_center(d,(360,1107),"Selbstprüfung · kein Sicherheitsaudit",font(18), (178,195,212))
        text_center(d,(360,1143),"No store-approval guarantee · Keine Freigabegarantie",font(18),(139,162,186))
    # Footer page marker.
    d.text((72,1178), "SELF-REVIEW TOOL  /  SELBSTPRÜFUNG", font=font(14,bold=True), fill=(122,150,180))
    d.text((606,1177), f"{i+1:02d}/06", font=font(15,bold=True), fill=(122,150,180))
    return im

ffmpeg = shutil.which("ffmpeg")
if not ffmpeg:
    raise RuntimeError("ffmpeg not found")
frames_dir = OUT / "_short_frames"
frames_dir.mkdir(exist_ok=True)
slides_paths=[]
for i, slide in enumerate(slides):
    path=frames_dir / f"slide-{i+1:02d}.png"
    draw_card(gradient(), slide, i).save(path, optimize=True)
    slides_paths.append(path)

video = OUT / "release-check-kit-short-private.mp4"
poster = OUT / "release-check-kit-short-poster.png"
shutil.copy2(slides_paths[0], poster)
args=[ffmpeg,"-y"]
for path in slides_paths:
    args += ["-loop","1","-framerate",str(FPS),"-t",str(SLIDE_SECONDS),"-i",str(path)]
filters=[]
for i in range(len(slides)):
    filters.append(
      f"[{i}:v]zoompan=z='min(zoom+0.00035,1.035)':d=1:s={W}x{H}:fps={FPS},"
      f"setsar=1,format=yuv420p[v{i}]"
    )
prev="v0"
offset=SLIDE_SECONDS-0.3
for i in range(1,len(slides)):
    out=f"x{i}"
    filters.append(f"[{prev}][v{i}]xfade=transition=fade:duration=0.3:offset={offset:.2f}[{out}]")
    prev=out
    offset += SLIDE_SECONDS-0.3
args += ["-filter_complex",";".join(filters),"-map",f"[{prev}]","-an","-c:v","libx264","-preset","medium","-crf","20","-pix_fmt","yuv420p","-movflags","+faststart",str(video)]
subprocess.run(args,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,text=True)
# Retain only the six PNG storyboard cards, not intermediate frames.
print(f"VIDEO={video}")
print(f"POSTER={poster}")
print(f"SIZE={video.stat().st_size}")