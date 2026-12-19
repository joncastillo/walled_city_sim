import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function renderReview(page, dir) {
  const frames = await mkdtemp(join(tmpdir(), 'kowloon-handoff-'))
  try {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.addStyleTag({ content: 'header,h2,.controls{display:none}main{padding:0}footer{padding:.5em}' })
    const view = page.locator('main')
    for (let i = 0; i < 360; i++) {
      await page.evaluate(frame => window.studyFrame(frame), i)
      await view.screenshot({ path: join(frames, String(i).padStart(3,'0') + '.jpg'), quality: 91 })
    }
    const voices = 'game/stories/prologue/voices/'
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-framerate', '30', '-i', join(frames,'%03d.jpg'),
      '-i', voices + 'request-0-en.mp3', '-i', voices + 'keeper-2-en.mp3',
      '-filter_complex', '[1:a]adelay=200:all=1[a];[2:a]adelay=7550:all=1[b];[a][b]amix=inputs=2:normalize=0,apad[aud]',
      '-map', '0:v', '-map', '[aud]', '-t', '12', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
      '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', dir + '/motion.mp4',
    ])
  } finally {
    await rm(frames, { recursive: true, force: true })
  }
}
