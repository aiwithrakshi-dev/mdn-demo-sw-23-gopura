#!/usr/bin/env python3
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
import pathlib, json, subprocess, re, concurrent.futures
R=pathlib.Path(__file__).resolve().parents[1];T=R/'tutorial';O=T/'output'
qa=json.loads((T/'QA.json').read_text())
if qa.get('status')!='PASS':raise RuntimeError('Tutorial content and media QA must pass before persistent registration')
files={'mp4_1080':O/'gopura-complete-tutorial-1080p.mp4','mp4_720':O/'gopura-complete-tutorial-720p.mp4','poster':O/'poster.webp','captions':O/'captions.en.vtt','chapterTrack':O/'chapters.vtt','transcript':O/'transcript.md','narration':O/'gopura-complete-tutorial-narration.mp3'}
if (O/'gopura-complete-tutorial-1080p.webm').exists():files['webm']=O/'gopura-complete-tutorial-1080p.webm'
for n in range(1,14):files[f'chapter-{n:02d}']=O/'chapters'/f'{n:02d}.mp4'
def upload(item):
 name,path=item
 if not path.is_file() or path.stat().st_size<100:raise RuntimeError(f'Missing final asset {name}')
 result=subprocess.run(['manus-upload-file','--webdev',str(path)],cwd=R,capture_output=True,text=True,check=True)
 match=re.search(r'Storage Path:\s*(/manus-storage/public/\S+)',result.stdout)
 if not match:raise RuntimeError(f'Upload did not return a stable managed public path for {name}')
 print('Stored',name,flush=True);return name,match.group(1)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:stored=dict(pool.map(upload,files.items()))
assets={'appVersion':'tutorial-20261204',**{k:v for k,v in stored.items() if not k.startswith('chapter-')},'chapters':[{'id':f'{n:02d}','path':stored[f'chapter-{n:02d}']} for n in range(1,14)]}
(T/'assets.json').write_text(json.dumps(assets,indent=2)+'\n')
print('All final tutorial assets stored. Register metadata with pnpm exec tsx scripts/tutorial-register.ts',flush=True)
