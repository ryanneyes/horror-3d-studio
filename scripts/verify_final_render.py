#!/usr/bin/env python3
import json, shutil, subprocess, sys
from pathlib import Path

video = Path(sys.argv[1] if len(sys.argv)>1 else 'out/video_final.mp4')
if not video.exists(): raise SystemExit(f'[FAIL] Missing final video: {video}')
if not shutil.which('ffprobe'): raise SystemExit('[BLOCKED] ffprobe is not installed')
raw = subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)],text=True)
data=json.loads(raw)
streams=data.get('streams',[])
v=next((s for s in streams if s.get('codec_type')=='video'),None)
a=next((s for s in streams if s.get('codec_type')=='audio'),None)
errors=[]
if not v: errors.append('no video stream')
else:
    if v.get('codec_name') != 'h264': errors.append(f"video codec={v.get('codec_name')}")
    if (v.get('width'),v.get('height'))!=(1080,1920): errors.append(f"resolution is {v.get('width')}x{v.get('height')}")
    if v.get('r_frame_rate')!='60/1': errors.append(f"r_frame_rate={v.get('r_frame_rate')}")
    if v.get('avg_frame_rate')!='60/1': errors.append(f"avg_frame_rate={v.get('avg_frame_rate')}")
    if v.get('pix_fmt')!='yuv420p': errors.append(f"pix_fmt={v.get('pix_fmt')}")
if not a: errors.append('no audio stream')
else:
    if a.get('codec_name')!='aac': errors.append(f"audio codec={a.get('codec_name')}")
    if a.get('sample_rate')!='48000': errors.append(f"sample_rate={a.get('sample_rate')}")
if v and a:
    video_duration=float(v.get('duration',0))
    audio_duration=float(a.get('duration',0))
    if abs(video_duration-audio_duration)>0.05: errors.append(f"A/V duration delta={abs(video_duration-audio_duration):.3f}s > 0.05s")
if errors:
    print('\n'.join('[FAIL] '+e for e in errors)); raise SystemExit(1)
print(f"[PASS] {video}: 1080x1920, CFR 60/1, yuv420p, AAC 48 kHz")
