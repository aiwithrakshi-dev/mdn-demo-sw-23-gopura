#!/usr/bin/env python3
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
import json,pathlib,subprocess,math
import numpy as np
from PIL import Image
R=pathlib.Path(__file__).resolve().parents[1];T=R/'tutorial';D=T/'raw'/'clean';D.mkdir(exist_ok=True)
ref=json.loads((T/'login-mask.json').read_text());box=ref['box'];x,y,w,h=[int(box[k]) for k in ['x','y','width','height']]
template=np.array(Image.open(T/'login-mask-reference.png').convert('L').crop((x,y,x+w,y+h)),dtype=np.float32)
color='0x0E0F11'; report=[]
ink=template>np.median(template)+20
def intervals(flags,step=.5):
 runs=[];start=None
 for i,flag in enumerate(list(flags)+[False]):
  if flag and start is None:start=i*step
  if not flag and start is not None:runs.append((start,i*step));start=None
 return runs
for n in range(1,14):
 cid=f'{n:02d}';source=T/'raw'/f'{cid}.webm';out=D/f'{cid}.webm'
 duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(source)]))
 low=subprocess.check_output(['ffmpeg','-v','error','-i',str(source),'-vf','fps=2,scale=144:94,format=gray','-f','rawvideo','-'])
 frames=np.frombuffer(low,dtype=np.uint8).reshape(-1,94,144)
 empty=np.array([f.std()<7.5 for f in frames]);removed=intervals(empty)
 crops=subprocess.check_output(['ffmpeg','-v','error','-i',str(source),'-vf',f'fps=2,crop={w}:{h}:{x}:{y},format=gray','-f','rawvideo','-'])
 roi=np.frombuffer(crops,dtype=np.uint8).reshape(-1,h,w).astype(np.float32)
 mask=np.array([np.abs(f[ink]-template[ink]).mean()<18 for f in roi]);masked=intervals(mask)
 keep=[];cursor=0
 for a,b in removed:
  if a-cursor>.05:keep.append((cursor,a))
  cursor=min(duration,b)
 if duration-cursor>.05:keep.append((cursor,duration))
 if not keep or sum(b-a for a,b in keep)<duration*.45:raise RuntimeError(f'Over-aggressive loading trim in {cid}')
 maskexpr='+'.join(f'between(t,{max(0,a-.3):.3f},{min(duration,b+.3):.3f})' for a,b in masked) or '0'
 chain=f"[0:v]drawbox=x={x}:y={y}:w={w}:h={h}:color={color}:t=fill:enable='{maskexpr}'[masked];"
 for i,(a,b) in enumerate(keep):chain+=f'[masked]split={len(keep)}'+''.join(f'[s{j}]' for j in range(len(keep)))+';' if i==0 else ''
 for i,(a,b) in enumerate(keep):chain+=f'[s{i}]trim=start={a}:end={b},setpts=PTS-STARTPTS[v{i}];'
 chain+=''.join(f'[v{i}]' for i in range(len(keep)))+f'concat=n={len(keep)}:v=1:a=0[v]'
 subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(source),'-filter_complex',chain,'-map','[v]','-an','-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','8','-threads','2','-crf','25','-b:v','0',str(out)],check=True)
 report.append({'id':cid,'originalDuration':duration,'keptDuration':sum(b-a for a,b in keep),'removedLoading':removed,'maskedHelper':masked,'source':str(source.relative_to(R)),'clean':str(out.relative_to(R))})
 print('Cleaned',cid,'loading seconds',sum(b-a for a,b in removed),'masked intervals',len(masked),flush=True)
(T/'footage-cleanup.json').write_text(json.dumps(report,indent=2)+'\n')
