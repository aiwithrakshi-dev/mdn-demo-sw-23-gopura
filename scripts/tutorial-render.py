#!/usr/bin/env python3
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
import json, subprocess, pathlib, textwrap, math, sys
resume="--resume" in sys.argv
R=pathlib.Path(__file__).resolve().parents[1]; T=R/'tutorial'; O=T/'output'; P=T/'parts'
O.mkdir(exist_ok=True); P.mkdir(exist_ok=True); (O/'chapters').mkdir(exist_ok=True)
script=json.loads((T/'script.json').read_text()); font=str(T/'fonts'/'plex.ttf'); title_font=str(T/'fonts'/'bricolage.ttf')
credit='Design & developed by mydesignnexus — https://www.mydesignnexus.in/'
contact='WhatsApp Contact: +91 8861 241984'
points=[['Choose a seeded demo account','Sign in with fictional credentials','Review the workspace overview'],['Compare Navya and Mysuru data','Use the permitted demo account','Roles are enforced on the server'],['Inspect open and simulated modes','Open a tool schema','Run a real postal lookup'],['Create a read-only toolset','Inspect its scoped endpoint','Review configuration versions'],['Create a scoped test key','The secret appears only once','Review OAuth discovery'],['Add a write-only connection','Providers remain simulated','Tally uses an outbound read bridge'],['Create a fictional end user','Review and approve consent','Revoke access afterwards'],['Choose a toolset and input','Run the gateway request','Inspect the response and units'],['Find your recorded call','Open its stage trace','Payloads are redacted before storage'],['Inspect monthly metered units','Download the real statement','No payment is collected'],['Create and resolve an alert','Check current connector status','Inspect configuration audit events'],['Review workspace and team settings','Open the separate admin console','Inspect system metadata and jobs'],['Read the MCP and REST quickstart','Keep secrets in environment variables','Revoke temporary access afterwards']]
def run(args):
 result=subprocess.run(args,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
 if result.returncode:raise RuntimeError(result.stderr.decode(errors="replace")[-3000:])
def probe(p):return json.loads(subprocess.check_output(['ffprobe','-v','quiet','-show_format','-show_streams','-of','json',str(p)]))
def duration(p):return float(probe(p)['format']['duration'])
def txt(name,text):p=P/(name+'.txt');p.write_text('\n'.join(line+'    ' for line in text.split('\n'))+'\n');return p
def draw(name,text,x,y,size,color='0x17181A'):
 p=txt(name,text);return f"drawtext=fontfile={title_font if size>=40 else font}:textfile={p}:x={x}:y={y}:fontsize={size}:fontcolor={color}:line_spacing=12:text_shaping=0"
def badge():return ['drawbox=x=1704:y=1004:w=192:h=52:color=0x241800:t=fill',draw('badge','mydesignnexus',1716,1007,20,'white'),draw('badge-domain','mydesignnexus.in',1716,1031,14,'white')]
def stamp(sec):
 ms=round(sec*1000);return f'{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d}.{ms%1000:03d}'
base=['ffmpeg','-y','-hide_banner','-loglevel','error']; enc=['-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart','-metadata','artist=mydesignnexus','-metadata','comment='+credit]
outro=O/'contact-outro.mp4'
filters=[draw('outro-brand','Gopura',780,260,76,'0xEDEBE6'),draw('outro-title','One key.\nIndia’s business rails.',600,390,58,'0xEDEBE6'),draw('outro-contact',contact,580,680,36,'0xF2B33D'),draw('outro-credit',credit,365,760,26,'0xF2B33D')]+badge()
run(base+['-f','lavfi','-i','color=c=0x0E0F11:s=1920x1080:r=30:d=3','-f','lavfi','-i','anullsrc=r=48000:cl=mono','-vf',','.join(filters),'-t','3']+enc+[str(outro)])
timeline=[]; cues=[]; offset=0.0
for index,ch in enumerate(script['chapters']):
 cid=ch['id']; audio=T/'audio'/f'{cid}.wav'; video=(T/'raw'/'clean'/f'{cid}.webm') if (T/'raw'/'clean'/f'{cid}.webm').exists() else T/'raw'/f'{cid}.webm'
 if not audio.exists() or not video.exists():raise RuntimeError(f'Missing real chapter media: {cid}')
 speech=duration(audio); target=math.ceil((speech+.5)*30)/30; raw=duration(video)
 if raw<1:raise RuntimeError(f'Empty capture {cid}')
 # Preserve the entire real interaction sequence. Waiting is compressed visually;
 # narration is never retimed. Precise production-film word-sync is not asserted.
 rate=min(1.0,(target-.5)/raw)
 title='\n'.join(textwrap.wrap(ch['title'],23))
 overlay=['drawbox=x=660:y=96:w=1180:h=36:color=0xEDEBE6:t=fill',draw('route-'+cid,ch['route'],680,101,20,'0x5F6066'),draw('brand','Gopura',140,44,44),draw('counter',f'{index+1:02d} / 13',1730,44,26),draw('eyebrow','COMPLETE DEMO TUTORIAL',80,142,18,'0x7A4F00'),draw('title-'+cid,title,80,194,44),draw('points-'+cid,'\n\n'.join('• '+line for line in points[index]),80,475,23),draw('boundary','Fictional workspaces.\nHonest simulated adapters.\nNot a certified production release.',80,810,21,'0x5F6066'),draw('contact',contact,80,970,22,'0x7A4F00'),draw('credit',credit,80,1020,17,'0x7A4F00')]+badge()
 vf=f'[0:v]setpts={rate:.8f}*PTS,scale=1180:808:force_original_aspect_ratio=decrease,pad=1180:808:(ow-iw)/2:(oh-ih)/2:color=0x0E0F11,tpad=stop_mode=clone:stop_duration={target},trim=duration={target},fps=30[screen];color=c=0xF7F6F2:s=1920x1080:r=30:d={target}[bg];[bg][screen]overlay=660:132[ui];[2:v]scale=40:40[logo];[ui][logo]overlay=80:52,'+','.join(overlay)+'[v]'
 part=P/f'{cid}.mp4'
 if not resume or not part.exists():run(base+['-i',str(video),'-i',str(audio),'-loop','1','-i',str(T/'fonts'/'logo.png'),'-filter_complex',vf,'-map','[v]','-map','1:a','-af',f'apad,atrim=duration={target},loudnorm=I=-16.5:TP=-2:LRA=7','-t',str(target)]+enc+[str(part)])
 lst=txt('chapter-list-'+cid,f"file '{part}'\nfile '{outro}'\n")
 chapter=O/'chapters'/f'{cid}.mp4'
 if not resume or not chapter.exists():run(base+['-f','concat','-safe','0','-i',str(lst),'-c','copy','-movflags','+faststart','-metadata','artist=mydesignnexus','-metadata','comment='+credit,str(chapter)])
 transfiles=sorted((T/'audio').glob(f'{cid}_transcription_*.json'))
 if not transfiles:raise RuntimeError(f'Missing measured transcript {cid}')
 trans=json.loads(transfiles[-1].read_text())
 for segment in trans['segments']:
  chunks=textwrap.wrap(segment['text'],80);span=segment['end']-segment['start'];weights=[len(x) for x in chunks];total=sum(weights);local=segment['start']
  for text,weight in zip(chunks,weights):
   end=local+span*weight/total;cues.append((offset+local,offset+end,text));local=end
 ch['start']=offset;ch['duration']=target;ch['spokenTranscript']=trans['full_text']
 timeline.append({'id':cid,'title':ch['title'],'route':ch['route'],'start':offset,'duration':target,'speechDuration':speech,'rawDuration':raw,'visualRate':rate,'chapterFile':str(chapter.relative_to(O)),'transcript':trans['full_text']});offset+=target
 print('Rendered chapter',cid,'seconds',target,flush=True)
concat=txt('master-list',''.join(f"file '{P/ch['id']}.mp4'\n" for ch in script['chapters'])+f"file '{outro}'\n")
master=O/'gopura-complete-tutorial-1080p.mp4';run(base+['-f','concat','-safe','0','-i',str(concat),'-c','copy','-movflags','+faststart','-metadata','title=Gopura complete demonstration tutorial','-metadata','artist=mydesignnexus','-metadata','comment='+credit,str(master)])
run(base+['-i',str(master),'-vn','-c:a','pcm_s16le','-ar','48000',str(O/'gopura-complete-tutorial-narration.wav')])
run(base+['-i',str(O/'gopura-complete-tutorial-narration.wav'),'-c:a','libmp3lame','-b:a','192k',str(O/'gopura-complete-tutorial-narration.mp3')])
# One original generated instrumental is looped; no separately generated pieces are stitched.
music=T/'audio'/'tutorial-bed.mp3'
length=duration(master);voice_master=P/'voice-master.mp4';master.rename(voice_master)
run(base+['-i',str(voice_master),'-stream_loop','-1','-i',str(music),'-filter_complex',f'[0:a]aformat=channel_layouts=stereo[v];[1:a]atrim=duration={length},loudnorm=I=-30:TP=-9:LRA=4,afade=t=out:st={length-1.5}:d=1.5[m];[v][m]amix=inputs=2:normalize=0,loudnorm=I=-16.5:TP=-2:LRA=7[a]','-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','160k','-ar','48000','-t',str(length),'-movflags','+faststart','-metadata','artist=mydesignnexus','-metadata','comment='+credit,str(master)])
run(base+['-i',str(master),'-vf','scale=1280:720','-c:v','libx264','-preset','fast','-crf','23','-c:a','copy','-movflags','+faststart',str(O/'gopura-complete-tutorial-720p.mp4')])
run(base+['-ss','5','-i',str(master),'-frames:v','1',str(O/'poster.webp')])
(O/'captions.en.vtt').write_text('WEBVTT\n\n'+'\n\n'.join(f'{stamp(start)} --> {stamp(end)}\n{text}' for start,end,text in cues)+'\n')
(O/'chapters.vtt').write_text('WEBVTT\n\n'+'\n\n'.join(f"{stamp(ch['start'])} --> {stamp(ch['start']+ch['duration'])}\n{ch['title']}" for ch in timeline)+'\n')
(O/'transcript.md').write_text('<!-- Gopura · '+credit+' -->\n# Complete demonstration tutorial transcript\n\n'+''.join(f"## {ch['title']}\n\n{ch['transcript']}\n\n" for ch in timeline)+credit+'\n\n'+contact+'\n')
(O/'timeline.json').write_text(json.dumps({'duration':duration(master),'chapters':timeline,'captionTiming':'Native measured sentence timestamps; proportional splits within long sentences','credit':credit},indent=2)+'\n')
(T/'script.json').write_text(json.dumps(script,indent=2)+'\n')
print('Tutorial assembly complete',duration(master),'seconds',flush=True)
