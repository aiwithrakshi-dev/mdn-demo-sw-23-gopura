#!/usr/bin/env python3
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
import pathlib,subprocess,json,numpy as np,hashlib
R=pathlib.Path(__file__).resolve().parents[1];T=R/'tutorial';p=T/'raw/clean/05.webm'
data=json.loads(subprocess.check_output(['ffprobe','-v','quiet','-show_format','-of','json',str(p)]));duration=float(data['format']['duration'])
fps=4;w=590;h=12
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-vf',f'fps={fps},crop={w}:{h}:425:400','-pix_fmt','rgb24','-f','rawvideo','-'])
frames=np.frombuffer(raw,np.uint8).reshape(-1,h,w,3).astype(float);flags=[]
for f in frames:
 r,g,b=f.transpose(2,0,1);flags.append(((r>70)&(g>r*.4)&(g<r*.92)&(b<r*.6)).sum()>100)
intervals=[];start=None
for i,flag in enumerate(flags+[False]):
 if flag and start is None:start=i/fps
 if not flag and start is not None:intervals.append([max(0,start-.25),min(duration,i/fps+.25)]);start=None
if not intervals:raise RuntimeError('No once-only key card detected; manual verification required')
enable='+'.join(f'between(t,{a:.3f},{b:.3f})' for a,b in intervals)
temp=p.with_name('05.safe.webm')
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(p),'-vf',f"drawbox=x=440:y=458:w=565:h=29:color=0x0E0F11:t=fill:enable='{enable}'",'-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','8','-crf','20','-b:v','0','-an',str(temp)],check=True)
temp.replace(p)
report={'chapter':'05','scope':'Only the secret text line, not Copy/I saved it or form controls','rectangle':{'x':440,'y':458,'w':565,'h':29},'detectedCardIntervals':intervals,'sanitizedSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'status':'MANUAL_FRAME_REVIEW_REQUIRED'}
(T/'KEY_REDACTION.json').write_text(json.dumps(report,indent=2)+'\n');print('Key card redaction intervals',intervals,flush=True)
