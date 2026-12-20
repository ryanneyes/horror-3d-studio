#!/usr/bin/env python3
"""Build a 4x3 QA sheet from twelve Blender-rendered PNGs; needs Pillow."""
import sys
from pathlib import Path
try:
    from PIL import Image, ImageDraw
except ImportError as exc:
    raise SystemExit('[BLOCKED] Install Pillow to build a contact sheet.') from exc
ROOT=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1] if len(sys.argv)>1 else 'out/qa_frames')
out=Path(sys.argv[2] if len(sys.argv)>2 else 'out/qa_contact_sheet.png')
if not source.is_absolute(): source=ROOT/source
if not out.is_absolute(): out=ROOT/out
files=sorted(source.glob('*.png'))
if len(files)<12: raise SystemExit(f'[BLOCKED] Need 12 rendered PNGs in {source}, found {len(files)}.')
thumb_w,thumb_h=270,480
sheet=Image.new('RGB',(thumb_w*4,thumb_h*3),(14,20,31))
draw=ImageDraw.Draw(sheet)
for i,p in enumerate(files[:12]):
    im=Image.open(p).convert('RGB').resize((thumb_w,thumb_h),Image.Resampling.LANCZOS)
    x=(i%4)*thumb_w;y=(i//4)*thumb_h
    sheet.paste(im,(x,y))
    draw.rectangle((x+6,y+6,x+130,y+31),fill=(0,0,0))
    draw.text((x+12,y+10),p.stem,fill=(255,255,255))
out.parent.mkdir(parents=True,exist_ok=True);sheet.save(out)
print(f'Wrote contact sheet {out}')
