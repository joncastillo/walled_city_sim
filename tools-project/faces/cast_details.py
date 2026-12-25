"""Details for every person's portrait: gender, age, build, looks, hair, marks.
    python tools-project/faces/cast_details.py cast-list.json      writes tools-project/faces/cast-details.json
The cast list has one entry per person: id, area, cast (the head they use now), description.
Gender and age come from the description, else from the head the person used. The rest is varied by a fixed seed per person."""
import json, re, hashlib, random, pathlib, sys
HERE = str(pathlib.Path(__file__).parent) + '/'
people = json.load(open(sys.argv[1], encoding='utf-8'))
AS_IS = {'uncle-keung', 'noodle-maker', 'noodle-helper', 'noodle-child'}          # owner: these keep their faces
DONE = {'mei', 'salon-barber'}                                                  # portrait already made
# One person keeps each present head (owner: a face belongs to one person). The Keung head stays Uncle Keung's.
KEEPS = {'mei-mum': 'mum', 'acu-home-table-neighbour': 'barber', 'family-home-reader': 'boy', 'lane-water-man': 'elder', 'clinic-doctor': 'clerk',
         'lane-back-workshop-worker': 'porter', 'operating-doctor': 'surgeon', 'operating-nurse': 'nurse', 'operating-patient': 'patient',
         'salon-customer': 'customer', 'tobacco-child': 'mei'}
GROUPS = {'fable-bus-passengers', 'fable-minibus-passengers'}                    # many seated riders, no single face
AGES = {'mum': (30, 46), 'clerk': (27, 46), 'porter': (22, 45), 'barber': (34, 55), 'keeper': (50, 66), 'patient': (20, 40), 'nurse': (25, 45),
        'surgeon': (42, 60), 'elder': (64, 80), 'boy': (6, 11), 'customer': (25, 45), 'mei': (5, 8)}
WORDS = {'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'thirteen': 13, 'twenty-two': 22}

def detail(p):
    d, cast = p['description'], re.sub(r'.*\((\w+)\).*', r'\1', p['cast'])
    r = random.Random(int(hashlib.sha256(p['id'].encode()).hexdigest(), 16))
    low = ' ' + d.lower() + ' '
    female = bool(re.search(r'\b(woman|girl|schoolgirl|mother|housewife|she|her|sewer)\b', low)) or p['id'] == 'kwong-wing-sewing-woman'
    child = bool(re.search(r'\b(boy|schoolboy|girl|schoolgirl|child)\b', low)) and 'holding two boys' not in low and "son's" not in low and 'examines the child' not in low and 'waves at the child' not in low
    lo, hi = AGES.get(cast, (25, 50))
    if female and cast in ('clerk', 'porter', 'barber', 'keeper', 'elder'): lo, hi = (28, 50)
    said = re.search(r'(?:of about|about|of) (\w+(?:-\w+)?)(?: or (\w+))?', low)
    if said and said.group(1) in WORDS: lo = hi = WORDS[said.group(2) if said.group(2) in WORDS else said.group(1)]
    elif 'thirties' in low: lo, hi = 32, 38
    elif re.search(r'\b(elderly|old|stooped|white-haired)\b', low): lo, hi = 64, 80
    elif 'older man' in low or 'older unlicensed' in low: lo, hi = 56, 68
    elif 'older schoolboy' in low: lo, hi = 12, 13
    elif 'younger schoolboy' in low or 'small boy' in low: lo, hi = 7, 8
    elif 'young' in low: lo, hi = 19, 26
    elif child and female: lo, hi = (14, 17)
    elif child: lo, hi = (8, 12)
    age = r.randint(lo, hi)
    kid, old = age < 18, age >= 62
    build = 'heavy' if 'heavy' in low else 'small and stooped' if 'stooped' in low else r.choices(['slim', 'average', 'stocky', 'heavy', 'wiry'], [26, 38, 16, 8, 12])[0]
    if kid: build = r.choice(['slim', 'average', 'average', 'chubby'])
    looks = r.choices(['good-looking', 'pleasant and ordinary', 'plain', 'homely, with uneven features'], [45, 28, 17, 10])[0]
    face = r.choice(['oval', 'round', 'square-jawed', 'long', 'heart-shaped', 'broad with high cheekbones', 'narrow with a pointed chin'])
    work = bool(re.search(r'singlet|vest|porter|handcart|carrier|stall|bare-backed|sack|cook|hawker|cyclist|fitter|kneading', low))
    skin = r.choice(['deep tan', 'tan', 'weathered tan']) if work and not kid else r.choice(['fair', 'light', 'light olive', 'warm beige', 'tan'])
    if kid:
        hair = r.choice(['short bob with a fringe', 'two short plaits', 'shoulder-length black hair tied back']) if female else r.choice(['short black hair with a fringe', 'cropped black hair', 'bowl cut'])
    elif female:
        hair = r.choice(['short grey permed hair', 'grey hair in a low bun', 'thin white hair pinned back']) if old else r.choice(['short permed black hair', 'shoulder-length black hair', 'black hair in a low ponytail', 'neat chin-length bob', 'black hair pinned up in a bun', 'soft permed shoulder-length hair'])
    else:
        hair = r.choice(['thin white hair', 'cropped grey hair', 'bald on top with grey sides', 'receding grey hair combed back']) if old else r.choice(['short black hair with a side parting', 'cropped black hair', 'thick black hair combed back', 'receding black hair', 'black hair greying at the temples', 'short untidy black hair', 'flat-top black hair'])
    if 'perm' in low: hair = 'short permed black hair'
    if 'white-haired' in low: hair = 'thin white hair'
    if 'cropped hair' in low: hair = 'cropped black hair'
    if 'bobbed' in low: hair = 'short bob with a fringe'
    marks = r.choices(['none', 'a small mole on one cheek', 'faint freckles across the nose', 'light old acne scars', 'deep laugh lines', 'a thin old scar through one eyebrow', 'sun spots on the cheeks', 'heavy eyebrows', 'a gap in the front teeth', 'dark circles under the eyes', 'a thin moustache', 'stubble'], [30, 10, 7, 6, 8, 4, 6, 8, 3, 6, 5, 7])[0]
    if (female or kid) and marks in ('a thin moustache', 'stubble'): marks = 'none'
    if kid and marks in ('deep laugh lines', 'sun spots on the cheeks', 'light old acne scars', 'dark circles under the eyes'): marks = 'faint freckles across the nose'
    if old: marks = (marks + ', ' if marks != 'none' else '') + 'deep wrinkles and age spots'
    if 'fuller cheeks' in low: face = 'round with full cheeks'
    how = 'kept' if p['id'] in KEEPS else 'as is' if p['id'] in AS_IS else 'made' if p['id'] in DONE else 'group' if p['id'] in GROUPS else 'new'
    word = ('girl' if female else 'boy') if kid else ('woman' if female else 'man')
    return {'id': p['id'], 'area': p['area'], 'face': how, 'gender': 'female' if female else 'male', 'age': age, 'word': word, 'build': build, 'looks': looks,
            'face_shape': face, 'skin': skin, 'hair': hair, 'marks': marks, 'had_head': p['cast'], 'description': d}

out = [detail(p) for p in people]
json.dump(out, open(HERE + 'cast-details.json', 'w', encoding='utf-8'), indent=1)
new = [o for o in out if o['face'] == 'new']
count = lambda key: {v: sum(o[key] == v for o in new) for v in sorted({o[key] for o in new})}
print(len(out), 'people;', count('gender'), count('looks'), count('build'))
print({k: sum(o['face'] == k for o in out) for k in ('new', 'kept', 'as is', 'made', 'group')})
print('ages', {b: sum(lo <= o['age'] <= hi for o in new) for b, (lo, hi) in {'child': (0, 12), 'teen': (13, 19), '20-39': (20, 39), '40-61': (40, 61), '62+': (62, 99)}.items()})
