"""Local-only Reels editor. Python 3.9+, FFmpeg and FFprobe. No pip packages."""
import argparse
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

FPS = 30
RATE = 48000


def check(ok, message):
    if not ok:
        raise ValueError(message)


def run(tool, args):
    exe = shutil.which(tool)
    check(exe, 'Не найден ' + tool + '. Проверьте установку FFmpeg и путь к программам.')
    command = [exe, '-hide_banner']
    if tool == 'ffmpeg':
        command += ['-nostdin', '-n']
    p = subprocess.run(command + list(map(str, args)), capture_output=True,
                       text=True, encoding='utf-8', errors='replace')
    check(not p.returncode, tool + ' — ' + p.stderr[-1100:])
    return p


def meta(path):
    data = json.loads(run('ffprobe', ['-v','error','-protocol_whitelist','file',
                      '-show_streams','-show_format','-of','json',path]).stdout)
    streams = data['streams']
    video = next((s for s in streams if s['codec_type'] == 'video' and
                  not s.get('disposition', {}).get('attached_pic')), None)
    check(video, 'Нет видеодорожки.')
    audio = next((s for s in streams if s['codec_type'] == 'audio'), None)
    duration = float(video.get('duration') or data['format'].get('duration', 0))
    check(math.isfinite(duration) and duration >= 0.2, 'Нужен файл с известной длительностью от 0,2 с.')
    return video, audio, duration


def silence(source, duration, threshold, minimum):
    log = run('ffmpeg',['-nostats','-loglevel','info','-protocol_whitelist','file',
               '-i',source,'-vn','-map','0:a:0','-af',
               f'aresample={RATE}:async=1:first_pts=0,silencedetect=noise={threshold}dB:d={minimum}',
               '-f','null','-']).stderr
    start = None
    intervals = []
    for label, value in re.findall(r'silence_(start|end):\s*([-+0-9.eE]+)', log):
        t = max(0., min(float(value), duration))
        if label == 'start':
            start = t
        elif start is not None:
            intervals.append((start, t))
            start = None
    if start is not None:
        intervals.append((start, duration))
    return intervals


def cuts(opts, frames, audio):
    if opts.keep:
        spans = []
        for pair in opts.keep.split(','):
            left, right = map(float, pair.split(':'))
            a, b = round(left * FPS), round(right * FPS)
            check(left >= 0 and 0 <= a < b <= frames and (not spans or spans[-1][1] <= a),
                  'Укажите по порядку непересекающиеся интервалы внутри исходника, в секундах.')
            spans.append((a, b))
        return spans
    if not opts.pauses:
        return [(0, frames)]
    check(audio, 'В видео нет звука. Используйте ручные отрезки или экспорт без --pauses.')
    spans, cursor = [], 0
    for left, right in silence(opts.input, frames / FPS, opts.db, opts.minimum):
        if right - left < opts.minimum - 0.01:
            continue
        a = 0 if left < 0.04 else math.floor((left + 0.18) * FPS)
        b = frames if frames/FPS - right < 0.04 else math.ceil((right - 0.20) * FPS)
        if a >= b or a < cursor:
            continue
        if a > cursor:
            spans.append((cursor, a))
        cursor = b
    if cursor < frames:
        spans.append((cursor, frames))
    check(spans, 'Весь трек ниже порога. Снизьте порог или задайте отрезки вручную.')
    return spans


def render(opts):
    src = opts.input = opts.input.resolve(strict=True)
    dst = opts.output.resolve()
    check(src.is_file() and src.suffix.lower() in ('.mov','.mp4','.m4v','.mkv','.webm','.avi'),
          'Нужен локальный видеофайл MOV, MP4, M4V, MKV, WebM или AVI.')
    check(dst.suffix.lower()=='.mp4' and dst != src and not os.path.lexists(opts.output),
          'Нужен новый файл .mp4. Оригинал и существующие версии сохраняются.')
    check(dst.parent.is_dir(), 'Сначала создайте папку назначения.')
    check(-80 <= opts.db <= -15 and 0.55 <= opts.minimum <= 10, 'Проверьте порог тишины и длину паузы.')
    video, audio, duration = meta(src)
    hdr = video.get('color_transfer') in ('smpte2084', 'arib-std-b67')
    frames = round(duration * FPS)
    spans = cuts(opts, frames, audio)
    check(len(spans) <= 180, 'Разделите длинную запись на части или увеличьте порог длительности паузы.')
    kept = sum(b-a for a,b in spans)
    check(kept >= 6, 'Слишком мало кадров для экспорта.')
    info = dict(source_seconds=round(duration,3), result_seconds=round(kept/FPS,3),
                keep_seconds=[[round(a/FPS,3),round(b/FPS,3)] for a,b in spans],
                audio=bool(audio), hdr=hdr, fit=opts.fit)
    if opts.plan:
        return info
    if opts.pauses:
        check(kept >= frames * .35, 'Удалилось бы больше 65% записи. Проверьте --plan и задайте --keep.')
    expr = '+'.join(f'between(n,{a},{b-1})' for a,b in spans)
    # One audio block per output frame. Both selectors use the same frame clock.
    vf = f"[0:{video['index']}]fps={FPS}:start_time=0,select='{expr}',setpts=N/({FPS}*TB),"
    if hdr:
        check('zscale' in run('ffmpeg',['-filters']).stdout,
              'Видео HDR. Нужна сборка FFmpeg с zscale и tonemap или копия в SDR.')
        vf += ('zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,'
               'tonemap=tonemap=mobius:desat=2,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,')
    cover = 'scale=1080:1920:force_original_aspect_ratio=increase:force_divisible_by=2,crop=1080:1920,setsar=1'
    if opts.fit == 'crop':
        vf += cover+'[v]'
    else:
        vf += ('split=2[fg][bg];[bg]'+cover+',gblur=sigma=38,eq=brightness=-0.18[back];'
               '[fg]scale=1080:1920:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1[front];'
               '[back][front]overlay=(W-w)/2:(H-h)/2:shortest=1[v]')
    if audio:
        vf += (f";[0:a:0]aresample={RATE}:async=1:first_pts=0,apad=whole_len={frames*(RATE//FPS)},"
               f"asetnsamples=n={RATE//FPS}:p=1,aselect='{expr}',asetpts=N/SR/TB,"
               f"loudnorm=I=-16:TP=-1.5:LRA=10,aresample={RATE}[a]")
    with tempfile.TemporaryDirectory(dir=dst.parent) as tmp:
        out = Path(tmp)/'result.mp4'
        args = ['-loglevel','error','-protocol_whitelist','file','-i',src,
                '-filter_complex',vf,'-map','[v]']
        if audio:
            args += ['-map','[a]','-c:a','aac','-b:a','192k','-ac','2','-ar',RATE]
        args += ['-map_metadata','-1','-map_chapters','-1','-c:v','libx264','-preset','veryfast',
                 '-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',out]
        run('ffmpeg',args)
        v,a,length = meta(out)
        check((v['width'],v['height'],v['codec_name']) == (1080,1920,'h264') and
              abs(length - kept/FPS) < .12, 'Проверьте размер и длительность видео.')
        check(bool(a) == bool(audio) and (not a or (a['codec_name']=='aac' and
              abs(float(a.get('duration',0)) - length)<.12)), 'Ошибка проверки аудиодорожки.')
        run('ffmpeg',['-v','error','-xerror','-i',out,'-f','null','-'])
        with out.open('rb') as inp, dst.open('xb') as result:
            try:
                shutil.copyfileobj(inp,result)
            except BaseException:
                result.close()
                dst.unlink()
                raise
        info.update(output=str(dst), verified_seconds=round(length,3))
    return info


def main():
    parser = argparse.ArgumentParser(description='Монтаж одного исходника в Reels 1080×1920.')
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--pauses',action='store_true',help='Сократить длительную тишину, сохраняя края фраз.')
    group.add_argument('--keep',help='Оставить участки исходника в секундах, формат 0:2.5,4:8')
    parser.add_argument('--minimum',type=float,default=.8,help='Минимальная пауза, секунды.')
    parser.add_argument('--db',type=float,default=-38,help='Уровень тишины в дБ.')
    parser.add_argument('--fit',choices=['safe','crop'],default='safe')
    parser.add_argument('--plan',action='store_true',help='Показать выбранные интервалы без экспорта.')
    try:
        print(json.dumps(render(parser.parse_args()), ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, OverflowError) as e:
        sys.exit('Монтаж остановлен. '+str(e))


if __name__=='__main__':
    main()
