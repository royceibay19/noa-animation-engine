"""Measures a reference video: shots, camera motion, colour, sound, sample pictures.

usage: python analyze.py <video> <out folder>
Everything written to measured.json is measured from the file. Nothing here understands what is IN the picture:
that is done by looking at the sheets (observations.json).
"""
import json
import os
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

CUT = 0.42  # picture difference (0..1) that counts as a new shot


def run(*args):
    return subprocess.run(args, check=True, capture_output=True, stdin=subprocess.DEVNULL, timeout=900).stdout


def probe(video):
    j = json.loads(run('ffprobe', '-v', 'error', '-show_entries',
                       'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels',
                       '-of', 'json', video))
    v = next((s for s in j['streams'] if s['codec_type'] == 'video'), None)
    if v is None:
        raise SystemExit('this file has no picture')
    a = next((s for s in j['streams'] if s['codec_type'] == 'audio'), None)
    num, den = v['r_frame_rate'].split('/')
    return {'duration': float(j['format']['duration']), 'bytes': int(j['format']['size']),
            'width': v['width'], 'height': v['height'], 'fps': round(float(num) / float(den), 3),
            'videoCodec': v['codec_name'],
            'audio': None if a is None else {'codec': a['codec_name'], 'rate': int(a['sample_rate']), 'channels': a['channels']}}


def signature(frame):
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    h = cv2.calcHist([hsv], [0, 1, 2], None, [12, 4, 4], [0, 180, 0, 256, 0, 256])
    return cv2.normalize(h, h, 1.0, 0.0, cv2.NORM_L1)


def motion(a, b):
    """zoom factor and pan (share of width / height) from picture a to b, or None when it cannot be told"""
    pts = cv2.goodFeaturesToTrack(a, 200, 0.01, 6)
    if pts is None or len(pts) < 12:
        return None
    new, ok, _ = cv2.calcOpticalFlowPyrLK(a, b, pts, None)
    good = ok.ravel() == 1
    if good.sum() < 12:
        return None
    m, _ = cv2.estimateAffinePartial2D(pts[good], new[good])
    if m is None:
        return None
    h, w = a.shape
    scale = float(np.hypot(m[0, 0], m[1, 0]))
    centre = m @ np.array([w / 2, h / 2, 1.0])
    return scale, float((centre[0] - w / 2) / w), float((centre[1] - h / 2) / h)


def read_frames(video, fps):
    cap = cv2.VideoCapture(video)
    if not cap.isOpened():
        raise SystemExit('OpenCV cannot open this video')
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        yield i / fps, frame
        i += 1
    cap.release()


def shots_of(video, info):
    fps = info['fps']
    small_w = 270
    small_h = int(round(info['height'] * small_w / info['width']))
    cuts, diffs, moves, colours = [0.0], [], [], []
    prev_sig = prev_grey = None
    last_t = 0.0
    step = max(1, int(round(fps / 6)))  # camera motion measured 6 times a second
    anchor = None
    for n, (t, frame) in enumerate(read_frames(video, fps)):
        small = cv2.resize(frame, (small_w, small_h), interpolation=cv2.INTER_AREA)
        grey = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        sig = signature(small)
        if prev_sig is not None:
            colour = cv2.compareHist(prev_sig, sig, cv2.HISTCMP_BHATTACHARYYA)
            pixels = float(np.mean(cv2.absdiff(grey, prev_grey))) / 255
            score = 0.6 * colour + 0.4 * min(1.0, pixels * 4)
            diffs.append(pixels)
            if score > CUT and t - cuts[-1] > 0.35:
                cuts.append(t)
                anchor = None
        if n % step == 0:
            if anchor is not None:
                got = motion(anchor, grey)
                if got:
                    moves.append((t,) + got)
            anchor = grey
        if n % max(1, int(fps)) == 0:
            hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
            colours.append((t, float(hsv[..., 2].mean()) / 255, float(hsv[..., 1].mean()) / 255,
                            float(small[..., 2].mean() - small[..., 0].mean()) / 255))
        prev_sig, prev_grey, last_t = sig, grey, t
    end = last_t + 1 / fps
    shots = []
    for i, start in enumerate(cuts):
        stop = cuts[i + 1] if i + 1 < len(cuts) else end
        m = [x for x in moves if start < x[0] < stop]
        zoom = float(np.prod([x[1] for x in m])) if m else 1.0
        pan_x = float(sum(x[2] for x in m))
        pan_y = float(sum(x[3] for x in m))
        c = [x for x in colours if start <= x[0] < stop] or [min(colours, key=lambda x: abs(x[0] - start))]
        kind = []
        if zoom > 1.08:
            kind.append('pushes in')
        elif zoom < 0.92:
            kind.append('pulls out')
        if abs(pan_x) > 0.12:
            kind.append('content drifts right' if pan_x > 0 else 'content drifts left')
        if abs(pan_y) > 0.12:
            kind.append('content drifts down' if pan_y > 0 else 'content drifts up')
        shots.append({'n': i + 1, 'from': round(start, 2), 'to': round(stop, 2), 'seconds': round(stop - start, 2),
                      'zoom': round(zoom, 3), 'panX': round(pan_x, 3), 'panY': round(pan_y, 3),
                      'motion': ', '.join(kind) or 'mostly still frame',
                      'brightness': round(float(np.mean([x[1] for x in c])), 3),
                      'saturation': round(float(np.mean([x[2] for x in c])), 3),
                      'warmth': round(float(np.mean([x[3] for x in c])), 3)})
    return shots, round(float(np.mean(diffs)) if diffs else 0.0, 4)


def timecode(t):
    return f'{int(t // 60)}:{t % 60:04.1f}'


def sheets(video, info, shots, out):
    """one picture every second plus just after every cut, 5 across, with the time written on each"""
    wanted = {round(float(i), 1) for i in range(int(info['duration']))} | {round(s['from'] + 0.2, 1) for s in shots}
    wanted = sorted(t for t in wanted if t < info['duration'])
    cell_w = 216
    cell_h = int(round(info['height'] * cell_w / info['width']))
    cells, k = [], 0
    for t, frame in read_frames(video, info['fps']):
        if k < len(wanted) and t >= wanted[k] - 1e-6:
            im = Image.fromarray(cv2.cvtColor(cv2.resize(frame, (cell_w, cell_h), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB))
            d = ImageDraw.Draw(im)
            shot = next((s['n'] for s in shots if s['from'] <= t < s['to']), shots[-1]['n'])
            d.rectangle([0, 0, cell_w, 20], fill=(0, 0, 0))
            d.text((4, 3), f'{timecode(t)}  shot {shot}', fill=(255, 255, 0), font=ImageFont.load_default(size=13))
            cells.append(im)
            while k < len(wanted) and t >= wanted[k] - 1e-6:
                k += 1
    cols = 5
    rows = max(1, min(4, 1900 // cell_h))
    names = []
    for page in range(0, len(cells), cols * rows):
        group = cells[page:page + cols * rows]
        sheet = Image.new('RGB', (cols * cell_w, ((len(group) + cols - 1) // cols) * cell_h), (30, 30, 30))
        for i, c in enumerate(group):
            sheet.paste(c, ((i % cols) * cell_w, (i // cols) * cell_h))
        name = f'sheet{len(names) + 1:02d}.jpg'
        sheet.save(os.path.join(out, name), quality=85)
        names.append(name)
    return names, len(cells)


def sound(video, info, out):
    if info['audio'] is None:
        return {'present': False}
    rate = 16000
    pcm = np.frombuffer(run('ffmpeg', '-v', 'error', '-nostdin', '-i', video, '-vn', '-ac', '1', '-ar', str(rate), '-f', 's16le', '-'),
                        dtype=np.int16).astype(np.float32) / 32768
    hop = rate // 10
    n = len(pcm) // hop
    if n == 0:
        return {'present': False}
    rms = np.sqrt(np.mean(pcm[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    jumps = [round(i / 10, 1) for i in range(1, n) if db[i] - db[i - 1] > 9 and db[i] > -30]
    quiet, start = [], None
    for i, v in enumerate(list(db) + [0]):
        if v < -40 and start is None:
            start = i
        elif v >= -40 and start is not None:
            if i - start >= 3:
                quiet.append([round(start / 10, 1), round(i / 10, 1)])
            start = None
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-i', video, '-lavfi', 'showspectrumpic=s=1800x500:legend=1',
                    os.path.join(out, 'spectrum.png')], check=True, stdin=subprocess.DEVNULL, timeout=900)
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-i', video, '-vn', '-ac', '1', '-ar', str(rate),
                    os.path.join(out, 'audio.wav')], check=True, stdin=subprocess.DEVNULL, timeout=900)
    return {'present': True, 'loudnessDbEverySecond': [round(float(db[i:i + 10].mean()), 1) for i in range(0, n, 10)],
            'suddenSounds': jumps, 'quietParts': quiet}


def main():
    if len(sys.argv) != 3:
        raise SystemExit('use: analyze.py <video> <out folder>')
    video, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    info = probe(video)
    shots, frame_change = shots_of(video, info)
    names, pictures = sheets(video, info, shots, out)
    data = {'info': info, 'shots': shots, 'averageFrameChange': frame_change, 'sheets': names, 'pictures': pictures,
            'sound': sound(video, info, out)}
    with open(os.path.join(out, 'measured.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(f'shots: {len(shots)} sheets: {len(names)} pictures: {pictures}')


if __name__ == '__main__':
    main()
