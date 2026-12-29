"""Exercise the private portrait handoff in a toy repository, without a fleet or queue."""
import argparse
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, PngImagePlugin

import character_task as task
from character_return import VIEWS, export


def commit(directory, message):
    task.git(directory, 'add', '--all')
    task.git(directory, '-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', message)


class PortraitTask(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.root = Path(root.name)
        self.repo = self.root / 'repo'
        self.repo.mkdir()
        task.git(self.repo, 'init', '-q')
        self.face = Path(task.FACES) / 'face-reader.bin'
        (self.repo / task.FACES).mkdir(parents=True)
        for filename in ('face-reader.bin', 'face-reader.webp', 'shade-reader.bin', 'face-mei.bin', 'face-mei.webp'):
            (self.repo / task.FACES / filename).write_bytes(b'old\0')
        (self.repo / '.gitignore').write_text('.local/\n')
        commit(self.repo, 'Initial cast')
        self.base = task.git(self.repo, 'rev-parse', 'HEAD')
        source = self.root / 'private-name.png'
        notes = PngImagePlugin.PngInfo()
        notes.add_text('prompt', 'private notes')
        Image.new('RGB', (20, 20), '#834934').save(source, pnginfo=notes)
        self.args = argparse.Namespace(person='reader', choice='h3-A-1', approved_fictional=source,
                                       age=10, keep='Short hair', fix='Left cheek', minutes=20)
        self.args.profile = self.root / "profile.json"
        self.args.profile.write_text(json.dumps(dict(role="reader", goal="study", interaction="turn page", movement="lean")))
        self.remote = self.root / 'portraits'
        self.remote.mkdir()

    def draft(self):
        draft = task.prepare(self.repo, self.args)
        job = json.loads(draft.read_text())
        task.check_batch(self.repo, job)
        token, = job['lines']
        packet = self.remote / (token + '.zip')
        packet.write_bytes((self.repo / 'project' / job['files'][0][0]).read_bytes())
        return token, packet, job

    def test_only_the_approved_picture_and_public_traits_leave_the_pc(self):
        token, packet, job = self.draft()
        self.assertEqual(job['keys'], ['note/portrait-reader'])
        self.assertEqual(job['template'], 'characters-template.md')
        self.assertNotIn('private-name', str(job))
        self.assertFalse((self.repo / '.local' / 'fable-fleet').exists())
        with ZipFile(packet) as archive:
            self.assertEqual(sorted(archive.namelist()), ['portrait.png', 'task.json'])
            self.assertNotIn(b'private', archive.read('task.json'))
            traits = json.loads(archive.read('task.json'))['profile']
            self.assertEqual((traits['role'], traits['disability']), ('reader', 'none'))
            with archive.open('portrait.png') as file, Image.open(file) as picture:
                self.assertNotIn('prompt', picture.info)
                self.assertEqual(picture.getpixel((0, 0)), (131, 73, 52))
        task.check_batch(self.repo, {'keys': ['wall'], 'lines': ['A different job']})
        for changed in ({'keys': ['a', 'b']}, {'lines': ['old task']}, {'files': []}, {'template': 'sonnet-template.md'}):
            with self.assertRaises(ValueError):
                task.check_batch(self.repo, {**job, **changed})
        packet.write_bytes(b'x' * packet.stat().st_size)
        with self.assertRaisesRegex(ValueError, 'changed'):
            task.open_task(self.repo, self.remote, token)

    def test_shared_heads_and_missing_design_do_not_dispatch(self):
        for person in ('mei', 'tobacco-child', 'noodle-maker', 'fable-zone', 'kwong-wing-1', '../reader', 'nobody'):
            with self.assertRaises(ValueError):
                task.allowed(self.repo, self.base, person)
        self.args.choice = ''
        with self.assertRaises(ValueError):
            task.prepare(self.repo, self.args)

    def test_detached_fit_goes_to_review_only(self):
        token, _, _ = self.draft()
        work = task.open_task(self.repo, self.remote, token)
        self.assertEqual(task.git(work, 'branch', '--show-current'), '')
        with self.assertRaises(ValueError):
            task.open_task(self.repo, self.remote, token)
        (work / self.face).write_bytes(b'fit\0')
        commit(work, 'Candidate')
        views = self.root / 'views'
        views.mkdir()
        out = self.root / 'shots'
        save = lambda: export(work, self.remote, token, views, out)
        with self.assertRaises(FileNotFoundError):
            save()
        for n, key in enumerate(VIEWS):
            Image.new('RGB', (20, 20), (20 * n, 0, 0)).save(views / (key + '.jpg'))
        (views / 'checks.txt').write_text('Phone pending')
        result = save()
        self.assertEqual(list(out.iterdir()), [result])
        self.assertEqual(task.git(self.repo, 'rev-parse', 'HEAD'), self.base)
        self.assertEqual(task.git(self.repo, 'status', '--porcelain'), '')
        with ZipFile(result) as archive:
            self.assertNotIn('portrait.png', archive.namelist())
            self.assertEqual(json.loads(archive.read('revision.json'))['packet'], token)
            patch = archive.read('candidate.patch')
            subprocess.run(['git', 'apply', '--check', '-'], cwd=self.repo, check=True, input=patch)
            self.assertIn(self.face.as_posix().encode(), patch)
        (work / 'other.ts').write_text('unassigned')
        commit(work, 'Unrelated')
        with self.assertRaisesRegex(ValueError, 'Only modify'):
            save()


if __name__ == '__main__':
    unittest.main()
