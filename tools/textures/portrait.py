"""Screen a local Krea candidate from a square fictional character guide."""
import argparse
from pathlib import Path
from uuid import uuid4

from PIL import Image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('guide', type=Path)
    parser.add_argument('work', type=Path)
    parser.add_argument('subject', help='Visible features to preserve')
    parser.add_argument('--seed', type=int, default=465)
    parser.add_argument('--strength', type=float, default=.28)
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    from paint import ROOT, paint

    work = args.work.resolve()
    if not work.is_relative_to((ROOT / '.local').resolve()):
        parser.error('Choose a local ComfyUI work folder under .local')
    if not all((work / sub).is_dir() for sub in ['faces', 'in']):
        parser.error('Check the ComfyUI input and output folders')
    if not 0 < args.strength <= 1 or not 0 <= args.seed < 2**64:
        parser.error('Use strength above zero through 1 and an unsigned 64-bit seed')
    image = Image.open(args.guide).convert('RGB')
    if image.width != image.height:
        parser.error('Use a square front view to preserve proportions')
    key = 'portrait-' + uuid4().hex
    prompt = ('Photorealistic straight-on orthographic face texture guide. Preserve the exact shape, framing, '
              'hairstyle, position and size of eyes, nose, mouth and chin. ' + args.subject +
              '. Closed relaxed lips, neutral expression, looking straight ahead. Natural pores and subtle colour '
              'variations, no makeup. Flat diffuse illumination without cast shadows or reflections. '
              'Plain mid grey background. Precisely match the input alignment.')
    if args.dry_run:
        print('Validated', args.guide, image.size, 'for a 1600 px candidate')
        return
    image.resize((1600, 1600), Image.LANCZOS).save(work / 'in' / (key + '.png'))
    from judge import screen

    def render(dest, seed):
        pixels = paint(key, prompt, args.strength, seed, work)
        out = dest / (key + '.webp')
        Image.fromarray((pixels * 255).round().astype('uint8')).save(out, quality=96)
        return out

    screen('face', work / 'in' / (key + '.png'), args.subject, args.seed, render)


if __name__ == '__main__':
    main()
