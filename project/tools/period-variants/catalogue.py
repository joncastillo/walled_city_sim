"""Print a research checklist for the current component tree, including nested tableware."""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path
from urllib.parse import quote_plus

HERE = Path(__file__).resolve().parent
COMPONENTS = HERE.parents[1] / 'components'
# Reviewed associations only. Other 'plates' include hinges, fan parts and number plates.
TYPES = {
    'jar': ['props/preserve-jar', 'props/sweet-jar', 'retail/dried-jar', 'retail/herb-jar'],
    'plate': ['household/folding-table/tableware.ts', 'household/altar/offerings.ts'],
    'bowl': ['household/folding-table/tableware.ts', 'street/dining-table'],
    'stool': ['props/stool', 'household/work-stool'],
}


def catalogue():
    variants = defaultdict(list)
    for row in json.loads((HERE / 'hong-kong.json').read_text()):
        variants[row['family']].append(row['id'])
    known = {path for paths in TYPES.values() for path in paths}
    families = dict(TYPES)
    for path in sorted(COMPONENTS.glob('*/*/index.ts')):
        key = path.parent.relative_to(COMPONENTS).as_posix()
        if key not in known:
            families[key] = [key]
    for family, paths in families.items():
        term = family.split('/')[-1].replace('-', ' ')
        query = quote_plus(f'"Hong Kong" "{term}" 1980s museum archive')
        yield [family, ' | '.join(paths), ' | '.join(variants[family]), 'https://www.google.com/search?q=' + query]


if __name__ == '__main__':
    writer = csv.writer(sys.stdout, lineterminator='\n')
    writer.writerow(['Candidate family', 'Existing components', 'Period studies', 'Research starting point'])
    writer.writerows(catalogue())
