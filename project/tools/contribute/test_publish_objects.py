"""The target tool can use published dialogue even before there is audio for it."""
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import publish_objects as publisher


class ObjectCatalogue(unittest.TestCase):
    def test_public_words_fill_missing_recordings_and_preserve_keys(self):
        recorded = [('hi', 'Recorded words', json.dumps({'thing': 'lamp', 'line': '0'}))]
        subject = {'id': 'lamp', 'title': 'Lamp', 'place': 'author data',
                   'lines': [{'en': 'The bulb.', 'fr': 'La lampe.', 'source': 'private evidence'},
                             {'en': 'A second line.', 'by': 'speaker'}],
                   'near': [{'en': 'Look up.'}], 'read': {'en': 'Off.'}}
        result = publisher.catalogue([('shop/lamp', 'A brass lamp')], recorded, [subject])
        self.assertIs(result['lamp'], result['shop/lamp'])
        self.assertEqual(result['lamp']['description'], 'A brass lamp')
        self.assertEqual(result['lamp']['object'], 'shop/lamp')
        lines = result['lamp']['languages']
        self.assertEqual(lines['hi'], [{'text': 'Recorded words'}])
        self.assertEqual(lines['fr'], [{'text': 'La lampe.'}, {'text': 'A second line.'},
                                     {'text': 'Look up.', 'trigger': 'On approach'},
                                     {'text': 'Off.', 'trigger': 'On reading'}])
        self.assertEqual(lines['en'][0]['text'], 'The bulb.')
        self.assertNotIn(b'private evidence', publisher.encode(result))
        self.assertNotIn(b'author data', publisher.encode(result))

    def test_real_documentary_can_be_published_without_audio(self):
        result = publisher.catalogue([], [], publisher.documentary())
        for key in ('shop-ice-chest', 'shop-barber-chair', 'shop-salon-mirror', 'shop-noodle-bench'):
            self.assertTrue(result[key]['title'], key)
            self.assertTrue(result[key]['languages']['en'][0]['text'], key)
        self.assertEqual(json.loads(publisher.encode(result)), result)

    def test_do_not_credit_a_guess_for_an_ambiguous_leaf(self):
        entries = publisher.catalogue([('a/lamp', 'West'), ('b/lamp', 'East')], [],
                                      [{'id': 'lamp', 'title': 'Lamp', 'lines': [{'en': 'A lamp.'}]}])
        self.assertNotIn('object', entries['lamp'])
        self.assertEqual(entries['b/lamp']['description'], 'East')

    def test_reject_oversize_upload_before_contacting_the_site(self):
        with self.assertRaises(ValueError):
            publisher.encode({'lamp': 'x' * (8 * 2 ** 20)})

    def test_notes_fill_silent_tags_until_a_record_arrives(self):
        notes = json.loads(Path(__file__).with_name('inspector_notes.json').read_text(encoding='utf8'))
        for key, (title, text) in notes.items():
            self.assertTrue(key and title.strip() and text.strip())
        result = publisher.catalogue([('lane-shutter', 'Updated')], [],
                                     [{'id': 'lane-sacks', 'title': 'Sacks', 'lines': [{'en': 'New line.'}]}], notes)
        self.assertTrue(result['lane-hard-hat']['description'])
        self.assertEqual(result['lane-shutter']['description'], 'Updated')
        self.assertEqual(result['lane-sacks']['title'], 'Sacks')
        self.assertNotIn('description', result['lane-sacks'])


if __name__ == '__main__':
    unittest.main()
