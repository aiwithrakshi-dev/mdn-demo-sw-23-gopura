#!/usr/bin/env python3
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
"""Run only after tutorial-render.py succeeds; then run tutorial-qa.py."""
import pathlib,json,subprocess,re,textwrap
R=pathlib.Path(__file__).resolve().parents[1];O=R/'tutorial/output'
timeline=json.loads((O/'timeline.json').read_text())
credit='Design & developed by mydesignnexus — https://www.mydesignnexus.in/'
for ch in timeline['chapters']:
 p=O/ch['chapterFile'];temp=p.with_suffix('.final.mp4')
 subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(p),'-c','copy','-movflags','+faststart','-metadata','title=Gopura tutorial: '+ch['title'],'-metadata','artist=mydesignnexus','-metadata','comment='+credit,str(temp)],check=True)
 temp.replace(p)
 print('Finalized chapter',ch['id'],flush=True)
p=O/'captions.en.vtt';blocks=[]
for block in re.split(r'\n\s*\n',p.read_text().strip()):
 lines=block.splitlines()
 for i,line in enumerate(lines):
  if '-->' in line:
   lines[i]=re.sub(r'(\d\d:\d\d:\d\d\.\d{3} --> \d\d:\d\d:\d\d\.\d{3})(?:[^\n]*)',r'\1 line:68% position:66% size:58% align:center',line)
   text=' '.join(lines[i+1:]);lines=lines[:i+1]+textwrap.wrap(text,width=32,break_long_words=False,break_on_hyphens=False)
   break
 blocks.append('\n'.join(lines))
p.write_text('\n\n'.join(blocks)+'\n')
print('Exporting sanitized 1080p VP9/Opus WebM',flush=True)
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(O/'gopura-complete-tutorial-1080p.mp4'),'-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','8','-row-mt','1','-threads','4','-crf','32','-b:v','0','-pix_fmt','yuv420p','-c:a','libopus','-b:a','128k','-metadata','title=Gopura complete demonstration tutorial','-metadata','artist=mydesignnexus','-metadata','comment='+credit,str(O/'gopura-complete-tutorial-1080p.webm')],check=True)
print('Finalization complete',flush=True)
