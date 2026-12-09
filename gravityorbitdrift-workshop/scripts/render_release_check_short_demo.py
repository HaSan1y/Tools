from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output"
FRAMES = OUT / "release-check-kit-short-demo-frames"
VIDEO = OUT / "release-check-kit-short-demo-private.mp4"
POSTER = OUT / "release-check-kit-short-demo-poster.png"
STORYBOARD = OUT / "release-check-kit-short-demo-storyboard.png"

W, H = 720, 1280
FPS = 24
SLIDE_SECONDS = 4.5
FADE_SECONDS = 0.35
FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"

SLIDES = [
    {
        "eyebrow": "ONE CLAIM · THREE CHECKS / EINE AUSSAGE · DREI PRÜFUNGEN",
        "title": ["Does the release build", "match this claim?"],
        "de": "Stimmt die Release-Version mit dieser Aussage überein?",
        "kind": "example",
    },
    {
        "eyebrow": "01 · COMPARE / VERGLEICHEN",
        "title": ["Listing claim", "→ expected behavior"],
        "de": "Aussage im Store-Eintrag → erwartetes Verhalten",
        "kind": "compare",
    },
    {
        "eyebrow": "02 · VERIFY / PRÜFEN",
        "title": ["Try it in the", "release build"],
        "de": "In der Release-Version testen",
        "kind": "verify",
    },
    {
        "eyebrow": "03 · RECORD / FESTHALTEN",
        "title": ["Evidence · open point", "owner · next step"],
        "de": "Beleg · offener Punkt · Zuständigkeit · nächster Schritt",
        "kind": "record",
    },
    {
        "eyebrow": "IF IT DIFFERS / BEI ABWEICHUNGEN",
        "title": ["Fix the build or", "correct the claim."],
        "de": "Build korrigieren oder Aussage anpassen.",
        "kind": "cta",
    },
]


def font(size: int, bold: bool = False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def center(draw, x, y, text, f, fill):
    box = draw.textbbox((0, 0), text, font=f)
    draw.text((x - (box[2] - box[0]) / 2, y), text, font=f, fill=fill)


def wrap(draw, text, f, max_width):
    result, line = [], ""
    for word in text.split():
        trial = word if not line else line + " " + word
        if draw.textbbox((0, 0), trial, font=f)[2] <= max_width:
            line = trial
        else:
            if line:
                result.append(line)
            line = word
    if line:
        result.append(line)
    return result


def background():
    im = Image.new("RGB", (W, H))
    px = im.load()
    top, bottom = (7, 13, 27), (11, 26, 44)
    for y in range(H):
        t = y / (H - 1)
        col = tuple(round(top[c] * (1 - t) + bottom[c] * t) for c in range(3))
        for x in range(W):
            px[x, y] = col
    d = ImageDraw.Draw(im, "RGBA")
    d.ellipse((438, -180, 900, 280), outline=(41, 188, 220, 40), width=3)
    d.ellipse((474, -140, 850, 235), outline=(113, 99, 255, 30), width=2)
    for x, y, r in [(76, 248, 2), (628, 205, 2), (602, 923, 2), (112, 1090, 2), (570, 1120, 2), (514, 350, 1)]:
        d.ellipse((x-r, y-r, x+r, y+r), fill=(187, 224, 245, 120))
    return im


def card(slide, index):
    im = background()
    d = ImageDraw.Draw(im, "RGBA")
    d.rounded_rectangle((38, 54, 682, 1226), radius=40, fill=(9, 20, 37, 238), outline=(68, 102, 142, 115), width=2)
    d.text((72, 82), "RELEASE NOTES  /  EN · DE", font=font(17, True), fill=(123, 164, 197))
    d.text((72, 123), slide["eyebrow"], font=font(16, True), fill=(54, 218, 220))
    d.line((72, 164, 648, 164), fill=(75, 105, 143, 115), width=2)

    title_font = font(47, True)
    y = 210
    for line in slide["title"]:
        d.text((72, y), line, font=title_font, fill=(244, 248, 252))
        y += 62
    d.rounded_rectangle((72, y + 6, 166, y + 13), radius=4, fill=(52, 219, 217, 255))

    de_font = font(24)
    de_lines = wrap(d, slide["de"], de_font, 560)
    de_y = y + 43
    for row, line in enumerate(de_lines):
        d.text((72, de_y + row * 34), line, font=de_font, fill=(171, 192, 214))

    kind = slide["kind"]
    pale = (232, 241, 249, 255)
    cyan = (48, 215, 215, 255)
    violet = (154, 139, 255, 255)
    muted = (151, 175, 199, 255)

    if kind == "example":
        d.rounded_rectangle((72, 655, 648, 912), radius=28, fill=(14, 31, 52, 255), outline=(69, 100, 137, 145), width=2)
        center(d, 360, 694, "FICTIONAL EXAMPLE / FIKTIVES BEISPIEL", font(16, True), violet)
        center(d, 360, 754, "LISTING CLAIM / STORE-AUSSAGE", font(18, True), cyan)
        center(d, 360, 800, "“Exports CSV”", font(38, True), pale)
        center(d, 360, 855, "Does the shipped build do that?", font(21), muted)
    elif kind == "compare":
        d.rounded_rectangle((72, 630, 318, 860), radius=24, fill=(16, 39, 62, 255), outline=(48, 215, 215, 145), width=2)
        d.rounded_rectangle((402, 630, 648, 860), radius=24, fill=(26, 31, 65, 255), outline=(154, 139, 255, 145), width=2)
        center(d, 195, 681, "STORE LISTING", font(18, True), cyan)
        center(d, 195, 738, "What it says", font(25, True), pale)
        center(d, 525, 681, "RELEASE BUILD", font(18, True), violet)
        center(d, 525, 738, "What it does", font(25, True), pale)
        d.line((327, 755, 393, 755), fill=(205, 222, 242, 220), width=4)
        d.polygon([(393, 747), (405, 755), (393, 763)], fill=(205, 222, 242, 220))
        center(d, 360, 930, "Compare the same feature.", font(24, True), pale)
    elif kind == "verify":
        rows = [("01", "Use the version you plan to ship", "Dieselbe Version prüfen, die live gehen soll"), ("02", "Follow the install steps", "Installationshinweise befolgen"), ("03", "Try the stated feature", "Angekündigte Funktion testen")]
        for row, (num, en, de) in enumerate(rows):
            yy = 605 + row * 160
            d.rounded_rectangle((72, yy, 648, yy + 128), radius=22, fill=(14, 31, 52, 255), outline=(69, 100, 137, 105), width=1)
            d.text((98, yy + 22), num, font=font(20, True), fill=cyan if row % 2 == 0 else violet)
            d.text((155, yy + 18), en, font=font(22, True), fill=pale)
            for j, line in enumerate(wrap(d, de, font(18), 455)):
                d.text((155, yy + 58 + j * 27), line, font=font(18), fill=muted)
    elif kind == "record":
        rows = [("EVIDENCE", "Beleg"), ("OPEN POINT", "Offener Punkt"), ("OWNER", "Zuständig"), ("NEXT STEP", "Nächster Schritt")]
        for row, (en, de) in enumerate(rows):
            yy = 605 + row * 122
            d.rounded_rectangle((72, yy, 648, yy + 92), radius=20, fill=(14, 31, 52, 255), outline=(69, 100, 137, 105), width=1)
            d.rounded_rectangle((94, yy + 28, 108, yy + 62), radius=6, fill=cyan if row < 2 else violet)
            d.text((132, yy + 14), en, font=font(21, True), fill=pale)
            d.text((375, yy + 17), de, font=font(18), fill=muted)
    elif kind == "cta":
        center(d, 360, 616, "Then check again.", font(27, True), cyan)
        center(d, 360, 657, "Danach erneut prüfen.", font(22), muted)
        d.rounded_rectangle((72, 735, 648, 972), radius=26, fill=(15, 37, 60, 255), outline=(48, 215, 215, 150), width=2)
        center(d, 360, 772, "BROWSER EXTENSION", font(18, True), cyan)
        center(d, 360, 812, "RELEASE CHECK KIT", font(29, True), pale)
        center(d, 360, 862, "EN + STANDARD GERMAN", font(18, True), violet)
        center(d, 360, 908, "Checklists + release log", font(19), pale)
        center(d, 360, 936, "Link in channel profile", font(16, True), cyan)
        center(d, 360, 1027, "SELF-REVIEW ONLY · NOT A SECURITY OR LEGAL AUDIT", font(14, True), muted)
        center(d, 360, 1055, "NUR SELBSTPRÜFUNG · KEIN SICHERHEITS- ODER RECHTSAUDIT", font(13, True), muted)

    d.text((72, 1178), "SELF-REVIEW TOOL  /  SELBSTPRÜFUNG", font=font(14, True), fill=(122, 150, 180))
    d.text((609, 1177), f"{index + 1:02d}/05", font=font(15, True), fill=(122, 150, 180))
    return im


def main():
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg not found")
    for path in (VIDEO, POSTER, STORYBOARD):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite existing draft: {path}")
    OUT.mkdir(exist_ok=True)
    FRAMES.mkdir(exist_ok=False)
    paths = []
    for i, slide in enumerate(SLIDES):
        path = FRAMES / f"slide-{i + 1:02d}.png"
        card(slide, i).save(path, optimize=True)
        paths.append(path)

    shutil.copy2(paths[0], POSTER)
    sheet = Image.new("RGB", (1080, 1280), (7, 13, 27))
    for i, path in enumerate(paths):
        thumb = Image.open(path).convert("RGB").resize((360, 640), Image.Resampling.LANCZOS)
        sheet.paste(thumb, ((i % 3) * 360, (i // 3) * 640))
    sheet.save(STORYBOARD, optimize=True)

    args = [ffmpeg, "-y"]
    for path in paths:
        args += ["-loop", "1", "-framerate", str(FPS), "-t", str(SLIDE_SECONDS), "-i", str(path)]
    filters = [f"[{i}:v]zoompan=z='min(zoom+0.00025,1.025)':d=1:s={W}x{H}:fps={FPS},setsar=1,format=yuv420p[v{i}]" for i in range(len(paths))]
    previous = "v0"
    offset = SLIDE_SECONDS - FADE_SECONDS
    for i in range(1, len(paths)):
        current = f"x{i}"
        filters.append(f"[{previous}][v{i}]xfade=transition=fade:duration={FADE_SECONDS}:offset={offset:.2f}[{current}]")
        previous = current
        offset += SLIDE_SECONDS - FADE_SECONDS
    args += ["-filter_complex", ";".join(filters), "-map", f"[{previous}]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(VIDEO)]
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    print(f"VIDEO={VIDEO}")
    print(f"POSTER={POSTER}")
    print(f"STORYBOARD={STORYBOARD}")
    print(f"SIZE={VIDEO.stat().st_size}")


if __name__ == "__main__":
    main()
