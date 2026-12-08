#!/usr/bin/env python3
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
import pathlib, subprocess, json, re, hashlib
R = pathlib.Path(__file__).resolve().parents[1]
T = R / 'tutorial'
O = T / 'output'
report = {'scope': 'Current demonstration tutorial only; not original product-film strict sync or full production acceptance', 'checks': []}
def check(name, ok, actual):
    report['checks'].append({'name': name, 'pass': bool(ok), 'actual': actual})
def probe(p):
    return json.loads(subprocess.check_output(['ffprobe', '-v', 'quiet', '-show_format', '-show_streams', '-of', 'json', str(p)]))
def decode(p):
    return subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-f', 'null', '-'], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE).returncode == 0
def frame(p, sec, out):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(sec), '-i', str(p), '-frames:v', '1', str(out)], check=True)
capture = json.loads((T / 'capture-results.json').read_text())
check('real action capture', capture['verifiedChapters'] == 13 and capture['partialChapters'] == 0, {'verified': capture['verifiedChapters'], 'partial': capture['partialChapters']})
timeline = json.loads((O / 'timeline.json').read_text())
check('chapter count', len(timeline['chapters']) == 13, len(timeline['chapters']))
for name, w, h in [('gopura-complete-tutorial-1080p.mp4', 1920, 1080), ('gopura-complete-tutorial-720p.mp4', 1280, 720)]:
    p = O / name
    data = probe(p)
    v = next(x for x in data['streams'] if x['codec_type'] == 'video')
    a = next(x for x in data['streams'] if x['codec_type'] == 'audio')
    check(name + ' streams', v['width'] == w and v['height'] == h and v['codec_name'] == 'h264' and v['r_frame_rate'] == '30/1' and a['codec_name'] == 'aac' and a['sample_rate'] == '48000', {'video': v['codec_name'], 'dimensions': [v['width'], v['height']], 'fps': v['r_frame_rate'], 'audio': a['codec_name'], 'sampleRate': a['sample_rate'], 'duration': data['format']['duration'], 'bytes': p.stat().st_size})
    check(name + ' complete decode', decode(p), 'full decode')
    for label, sec in [('intro', 5), ('outro', float(data['format']['duration']) - 1)]:
        frame(p, sec, O / (name + '-' + label + '.png'))
webm = O / 'gopura-complete-tutorial-1080p.webm'
data = probe(webm)
v = next(x for x in data['streams'] if x['codec_type'] == 'video')
a = next(x for x in data['streams'] if x['codec_type'] == 'audio')
check('sanitized WebM streams', v['codec_name'] == 'vp9' and v['width'] == 1920 and v['height'] == 1080 and a['codec_name'] == 'opus', {'video': v['codec_name'], 'audio': a['codec_name'], 'dimensions': [v['width'], v['height']], 'bytes': webm.stat().st_size})
check('sanitized WebM complete decode', decode(webm), 'full decode')
for ch in timeline['chapters']:
    p = O / ch['chapterFile']
    data = probe(p)
    check('chapter ' + ch['id'] + ' clip', p.stat().st_size > 1000 and abs(float(data['format']['duration']) - ch['duration'] - 3) < .2, {'duration': data['format']['duration'], 'bytes': p.stat().st_size})
    tags = data['format'].get('tags', {})
    check('chapter ' + ch['id'] + ' attribution metadata', bool(tags.get('title')) and tags.get('artist') == 'mydesignnexus' and tags.get('comment') == 'Design & developed by mydesignnexus — https://www.mydesignnexus.in/', tags)
    for ratio in [.3, .8]:
        frame(O / 'gopura-complete-tutorial-1080p.mp4', ch['start'] + ch['duration'] * ratio, O / f"review-{ch['id']}-{int(ratio * 100)}.png")
caption = (O / 'captions.en.vtt').read_text()
check('English captions', caption.startswith('WEBVTT') and caption.count('-->') > 13, {'cues': caption.count('-->'), 'timing': 'Measured sentences, not certified word-level sync'})
chaptertrack = (O / 'chapters.vtt').read_text()
check('chapter track', chaptertrack.startswith('WEBVTT') and chaptertrack.count('-->') == 13, chaptertrack.count('-->'))
raw = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(O / 'gopura-complete-tutorial-1080p.mp4'), '-af', 'loudnorm=I=-16.5:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, check=True)
measure = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', raw.stderr, re.S)[-1])
check('master loudness', -17 <= float(measure['input_i']) <= -16 and float(measure['input_tp']) <= -1.5, measure)
report['technicalStatus'] = 'PASS' if all(x['pass'] for x in report['checks']) else 'FAIL'
report['contentReview'] = 'PENDING: native frame and full video-understanding review required'
report['status'] = 'PENDING' if report['technicalStatus'] == 'PASS' else 'FAIL'
report['files'] = {str(p.relative_to(O)): {'bytes': p.stat().st_size, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in O.rglob('*') if p.is_file() and p.suffix in ['.mp4', '.webm', '.mp3', '.wav', '.vtt', '.webp', '.md']}
(T / 'QA.json').write_text(json.dumps(report, indent=2) + '\n')
print(report['technicalStatus'], flush=True)
