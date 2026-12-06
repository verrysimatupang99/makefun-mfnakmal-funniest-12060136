from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

HERE = Path(__file__).resolve().parent
SOURCE = HERE / 'goose-source.webp'
TARGET = HERE.parent / 'assets' / 'goose-photo.jpg'
SIZE = (768, 408)
CROP_BOX = (0, 4, 576, 310)


def phone_flash_grade(image: Image.Image) -> Image.Image:
    image = ImageEnhance.Color(image).enhance(0.86)
    image = ImageEnhance.Contrast(image).enhance(1.04)
    image = image.filter(ImageFilter.GaussianBlur(0.28))

    noise = Image.effect_noise(SIZE, 22).convert('L')
    grain = Image.merge('RGB', (noise, noise, noise)).point(lambda v: 116 + v // 7)
    image = ImageChops.overlay(image, grain)

    vignette = Image.new('L', SIZE, 0)
    draw = ImageDraw.Draw(vignette)
    draw.ellipse((-100, -80, SIZE[0] + 100, SIZE[1] + 100), fill=255)
    vignette = vignette.filter(ImageFilter.GaussianBlur(48))
    darkened = ImageEnhance.Brightness(image).enhance(0.82)
    return Image.composite(image, darkened, vignette)


def main() -> None:
    source = Image.open(SOURCE).convert('RGB')
    cropped = source.crop(CROP_BOX).resize((512, 272), Image.Resampling.LANCZOS)

    compressed = BytesIO()
    cropped.save(compressed, 'JPEG', quality=61)
    compressed.seek(0)
    photo = Image.open(compressed).convert('RGB').resize(SIZE, Image.Resampling.BICUBIC)
    photo = phone_flash_grade(photo)

    TARGET.parent.mkdir(parents=True, exist_ok=True)
    photo.save(TARGET, 'JPEG', quality=84, optimize=True, progressive=False)
    print(f'wrote {TARGET} ({TARGET.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
