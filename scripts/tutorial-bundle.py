#!/usr/bin/env python3
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
import pathlib,json,zipfile
R=pathlib.Path(__file__).resolve().parents[1];T=R/'tutorial';O=T/'output';D=R.parent/'deliverables';D.mkdir(exist_ok=True)
qa=json.loads((T/'QA.json').read_text())
if qa.get('status')!='PASS':raise RuntimeError('Approved tutorial media required')
files=[O/x for x in ['gopura-complete-tutorial-1080p.mp4','gopura-complete-tutorial-720p.mp4','gopura-complete-tutorial-1080p.webm','gopura-complete-tutorial-narration.mp3','gopura-complete-tutorial-narration.wav','poster.webp','captions.en.vtt','chapters.vtt','transcript.md','timeline.json']]
files += [T/x for x in ['script.json','assets.json','QA.json','QA.md','PLAYBACK_QA.json','KEY_CLEANUP.json','KEY_REDACTION.json','PRIVACY_INIT_QA.json','capture-results.json','CAPTURE_REPORT.md','footage-cleanup.json','README.md']]
files += [R/x for x in ['docs/TUTORIAL.md','docs/CORRECTION_HANDOFF.md','docs/BLANK_SCREEN_FIX.md','scripts/tutorial-render.py','scripts/tutorial-finalize.py','scripts/tutorial-qa.py']]
files += [T/'video-review-approved.txt',O/'key-final-720.png']
files += [R/'docs/blank-fix'/x for x in ['tutorial-desktop.png','tutorial-mobile.png','CORRECTION_QA.json','SOURCE_CHECKS.txt','results.json','demo-routes.json']]
files += list((T/'fonts').glob('*')) + [T/'audio/tutorial-bed.mp3']
for n in range(1,14):
 cid=f'{n:02d}';files += [O/'chapters'/f'{cid}.mp4',T/'raw/clean'/f'{cid}.webm',T/'audio'/f'{cid}.wav']
 files += list((T/'audio').glob(f'{cid}_transcription_*.json'))
for p in files:
 if not p.is_file() or p.stat().st_size==0:raise RuntimeError('Missing intended bundle input: '+str(p.relative_to(R)))
out=D/'gopura-complete-tutorial-assets.zip'
with zipfile.ZipFile(out,'w',allowZip64=True) as z:
 z.writestr('CREDITS.txt','Design & developed by mydesignnexus — https://www.mydesignnexus.in/\nWhatsApp Contact: +91 8861 241984\n')
 for p in files:z.write(p,str(p.relative_to(R)),compress_type=zipfile.ZIP_STORED if p.suffix in ['.mp4','.webm','.mp3','.webp','.png'] else zipfile.ZIP_DEFLATED)
 z.writestr('CLEAN_INPUTS.md','# Tutorial bundle\n\nCurrent demonstration only, not original production-film certification. Extract at the project root. All thirteen cleaned real recordings, generated WAV narrations, measured STT JSON, single generated music piece, fonts, final masters/clips/captions/transcript and QA are included. No original unredacted raw footage, login reference, cookie, environment file or one-time credential is included. Start with scripts/tutorial-render.py; then tutorial-finalize.py and tutorial-qa.py. Manual content approval and actual Preview playback remain required after a new render.\n\nDesign & developed by mydesignnexus — https://www.mydesignnexus.in/\n')
print(out, out.stat().st_size,'bytes; files',len(files),flush=True)
