# encode.py frames_dir out.webp fps quality [w h]
import sys, glob, re
from PIL import Image
d, out, fps, q = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4])
W, H = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (720, 560)
files = sorted(glob.glob(d + '/f_*.jpg'), key=lambda f: float(re.search(r'f_([\d.]+)\.jpg', f).group(1)))
ims = [Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS) for f in files]
ims[0].save(out, save_all=True, append_images=ims[1:], duration=round(1000 / fps), loop=0,
            quality=q, method=6, minimize_size=True, allow_mixed=False, kmin=len(ims) + 1, kmax=len(ims) + 1)
ims[0].save(out.replace('.webp', '-still.webp'), quality=q + 5, method=6)
import os; print(len(ims), 'frames', os.path.getsize(out) // 1024, 'KB')
