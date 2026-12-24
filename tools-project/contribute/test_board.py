"""Checks that the work board leaves out every source picture. Run: python -m unittest tools-project/contribute/test_board.py"""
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

    def test_a_recorded_choice_wins_over_the_best_score(self):
        gallery = [{'key': 'door', 'status': 'Processing', 'shots': [
            shot(A, 'Revision 1', score='90', max='100', decision='Rejected'),
            shot(B, 'Revision 2', score='60', max='100'), shot(C, 'Revision 3', score='50', max='100', decision='kept')]}]
        self.assertEqual([s['pick'] for s in board.build(gallery, [])[0]['items'][0]['shots']], ['rejected', None, 'accepted'])
        gallery[0]['shots'][2].pop('decision')
        self.assertEqual([s['pick'] for s in board.build(gallery, [])[0]['items'][0]['shots']], ['rejected', 'best', None])


if __name__ == '__main__':
    unittest.main()
