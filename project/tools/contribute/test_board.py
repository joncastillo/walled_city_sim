"""Checks that the work board leaves out every source picture. Run: python -m unittest tools/contribute/test_board.py"""
import sys, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import board
A, B, C, D, E, F = ('%064x' % n for n in range(1, 7))


def shot(name, stage, **more):
    return dict({'src': 'evidence/%s.png' % name, 'thumb': 'small/%s.png.jpg' % name, 'stage': stage, 'view': 'Front'}, **more)


class Board(unittest.TestCase):
    def test_only_renders_are_listed(self):
        gallery = [{'key': 'kettle', 'title': 'Kettle', 'group': 'Building 2', 'status': 'Done', 'refs': [{'src': 'evidence/%s.jpg' % E}], 'shots': [
            shot(A, 'Original', phase='hunyuan'),                       # the source photo of a model draft
            shot(B, 'Original', score='40', max='100'),                 # the game before any change
            shot(C, 'Revision 1', score='7', max='10', timestamp='2026-12-22T10:00:00Z', issues=['Flat lid', 'Bent spout']),
            shot(D, 'Revision 2', view='City of Darkness p. 31'),       # labelled as a book page
            shot(E, 'Revision 3'),                                      # also listed as a reference
            shot(F, 'Revision 4'),                                      # a photo in the records
            {'src': 'evidence/none', 'stage': 'Revision 5'}]}]
        made, pictures = board.build(gallery, [F])
        shots = made['items'][0]['shots']
        self.assertEqual([s['id'] for s in shots], [B, C])
        self.assertEqual(sorted(pictures), [B, C])
        self.assertEqual(shots[1]['issues'], 'Flat lid, Bent spout')
        self.assertEqual([(s['score'], s['before'], s['pick']) for s in shots], [(40.0, True, None), (70.0, False, 'accepted')])

    def test_test_models_and_modelled_faces_are_left_out(self):
        gallery = [{'key': 'trial-phone', 'note': 'Provisional, not used in the game.', 'shots': [shot(A, 'Textured', phase='hunyuan')]},
                   {'key': 'elder-face', 'title': 'Face study', 'shots': [shot(B, 'Textured', phase='hunyuan'), shot(C, 'Revision 1')]}]
        made, pictures = board.build(gallery, [])
        self.assertEqual([(item['key'], [s['id'] for s in item['shots']]) for item in made['items']], [('elder-face', [C])])
        self.assertEqual(sorted(pictures), [C])

    def test_cutout_uses_parent_with_box_and_never_adds_private_photos(self):
        gallery = [{'key': 'worker/kettle', 'refs': [
            shot(A, 'Kettle handle'), shot(B, 'Another cutout'), shot(C, 'Marked private', private=True),
            shot(D, 'Context photo', source='https://example.test/photo.jpg'),
        ], 'shots': [shot(E, 'Original')]}]
        records = {
            'photos': [(F, 'Parent photo', 'https://example.test/parent.jpg', 0),
                       (B, 'Private parent', 'https://example.test/private.jpg', 1)],
            'crops': [(A, F, '[0.1,0.2,0.3,0.4]', '', 0), (B, B, '[0,0,0.5,0.5]', '', 1)],
            'links': [('kettle', C)],
        }
        result, _ = board.build(gallery, [], {E: 63.2})
        files = board.add_references(result, gallery, records)
        refs = result['items'][0]['refs']
        self.assertEqual([ref['id'] for ref in refs], [F, D])
        self.assertEqual(result['items'][0]['private_ref_count'], 2)
        self.assertNotIn(B, repr(result))
        self.assertNotIn(C, files)
        self.assertEqual(refs[0]['boxes'], [[0.1, 0.2, 0.3, 0.4]])
        self.assertEqual(refs[0]['source'], 'https://example.test/parent.jpg')
        self.assertIsNone(files[F])
        self.assertEqual(files[D], 'small/%s.png.jpg' % D)
        self.assertEqual(result['items'][0]['shots'][0]['score'], 63.2)

    def test_a_recorded_choice_wins_over_the_best_score(self):
        gallery = [{'key': 'door', 'status': 'Processing', 'shots': [
            shot(A, 'Revision 1', score='90', max='100', decision='Rejected'),
            shot(B, 'Revision 2', score='60', max='100'), shot(C, 'Revision 3', score='50', max='100', decision='kept')]}]
        self.assertEqual([s['pick'] for s in board.build(gallery, [])[0]['items'][0]['shots']], ['rejected', None, 'accepted'])
        gallery[0]['shots'][2].pop('decision')
        self.assertEqual([s['pick'] for s in board.build(gallery, [])[0]['items'][0]['shots']], ['rejected', 'best', None])


if __name__ == '__main__':
    unittest.main()
