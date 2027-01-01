"""Register selected existing-city plates from Betty Ho's 1986 HKU study."""
import argparse
from pathlib import Path

import pymupdf
from import_book import encoder, publish, storage
import d1

PREFIX = 'library/ho-1986/'
DIGEST = '70cb3daa6905fd3d31be1eec9aa3ab66b72de67e49d540a5197707f504e5d600'
SOURCE = 'https://tehne.com/library/ho-siu-fong-betty-redevelopment-kowloon-city-feasibility-study-hong-kong-1986'
# PDF page, figure, visual evidence. Retain the original caption with each plate.
PLATES = {
    42: ('5.2', 'Street frontage, shop signs and blocks on Tung Tau Tsuen Road'),
    43: ('5.2', 'Exterior skyline, street canyon and surrounding estates'),
    44: ('5.3', 'Airport height restriction map. Elevation limits, not observed roof heights'),
    45: ('5.4', 'Stepped building facade and upper storeys under airport restrictions'),
    47: ('5.5', 'Boundary and layout map, street names and building footprints'),
    50: ('5.6', 'Projecting structures, hanging signs, alley roof and narrow passage'),
    51: ('5.6', 'Rooftop shacks, laundry, poles and crowded roof edges'),
    53: ('5.7', 'Ventilation, obstructed windows, light well and wall openings'),
    54: ('5.8', 'Map of eight standpipes for water supply. Dots locate taps, not pipe routes'),
    55: ('5.9', 'Standpipes, containers, washing and flexible water pipes to homes'),
    58: ('5.10', 'Drainage and sewage, open gutter, pipe junction and broken paving'),
    59: ('5.11', 'Overhead electrical cables and water pipes in narrow alleys'),
    67: ('5.15', 'Social services, doorway signs and meeting room with chairs'),
    68: ('5.16', 'Kai Fong association, alley street light and notices'),
    71: ('5.18', 'Plastic factory machinery, grocery shop and domestic catering kitchen'),
    72: ('5.19', 'Dentist signs and clinic interior'),
    75: ('5.20', 'Refuse collection and public services in lanes'),
    77: ('5.21', 'Estate agency listings and notices on walls'),
    79: ('5.22', 'Industrial exhaust and wastewater flowing into open drains'),
    112: ('9.3', 'Yamen aerial view of existing roofs and courtyard'),
    113: ('9.4', 'Yamen gateway, plants and cannon remains'),
    114: ('9.5', 'Tin Hau Temple and separate roadside shrine, location to verify'),
}
# Fractional rectangles in displayed page coordinates. Keep people in context.
DETAILS = {
    55: [(.035,.076,.72,.337,'Standpipe, water carriers, plastic jerrycan and drainage edge'),
         (.036,.346,.72,.607,'Standpipe washing area, wire fence, laundry and wet paving'),
         (.27,.618,.72,.875,'Twin taps, concrete standpipe and flexible water hoses')],
    58: [(.035,.071,.67,.328,'Open drain beside alley wall and stacked handcarts'),
         (.035,.348,.67,.606,'Sewage pipes, elbow joints and open drain below broken slab'),
         (.035,.622,.67,.885,'Drain edge, worn paving and gap beside wall')],
    59: [(.265,.067,.67,.47,'Tangled ceiling cables in dark alley with refuse bags'),
         (.28,.48,.68,.88,'Low overhead water supply pipes, wiring, wall brackets and pedestrian scale')],
    71: [(.049,.068,.71,.325,'Plastic factory machinery below stairs'),
         (.049,.347,.71,.604,'Grocery shop counter, shelves and passage'),
         (.049,.62,.71,.881,'Domestic catering kitchen with bowls, pots, stools and stained walls')],
    114: [(.335,.065,.72,.503,'Tin Hau Temple entrance and overhead grille'),
          (.058,.53,.72,.786,'Roadside shrine, red altar and pavement')],
}


def records(pdf, folder):
    if storage.digest(pdf) != DIGEST:
        raise ValueError('The page and crop list requires the verified 135-page scan')
    folder.mkdir(parents=True, exist_ok=True)
    with pymupdf.open(pdf) as doc:
        for number, (figure, title) in PLATES.items():
            page = doc[number - 1]
            printed = number - 11
            parent = PREFIX + f'{number:03}'
            for i, (x, y, right, bottom, caption) in enumerate(
                    [(0, 0, 1, 1, title), *DETAILS.get(number, [])]):
                key = parent + (f'-{i}' if i else '')
                path = folder / (key.split('/')[-1] + '.png')
                rect = page.rect
                clip = pymupdf.Rect(x*rect.width, y*rect.height, right*rect.width, bottom*rect.height)
                page.get_pixmap(dpi=250, clip=clip, alpha=False).save(path)
                meta = dict(kind='site', source=SOURCE, source_sha256=DIGEST, year=1986,
                            book='Redevelopment of the Kowloon Walled City: A Feasibility Study',
                            authors='Betty Ho Siu-fong', page=printed, pdf_page=number,
                            figure=figure, title=caption, crop=[x,y,right,bottom],
                            rights='Private research only. No republication.', sha256=storage.digest(path))
                if i:
                    meta['parent'] = parent
                note = f'Kowloon Walled City, Betty Ho, HKU 1986, p. {printed}, Fig. {figure}. Private research only.'
                yield key, note, path, caption, meta


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pdf', type=Path)
    parser.add_argument('--publish', action='store_true')
    args = parser.parse_args()
    rows = list(records(args.pdf, storage.HOME / 'references/ho-1986'))
    print(len(rows), 'records prepared', flush=True)
    if args.publish:
        model = encoder.Encoder()
        for start in range(0, len(rows), 10):
            batch = rows[start:start+10]
            for attempt in range(6):
                try:
                    publish(batch, model.encode, PREFIX)
                    break
                except d1.Conflict:
                    if attempt == 5:
                        raise
            print(min(start+10, len(rows)), 'registered', flush=True)
