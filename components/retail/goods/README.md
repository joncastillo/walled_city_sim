# Shop goods

Ten Blender shapes: sauce, soda, jar, can, tin, carton, packet, cashbox, fruit and choi. Await loadGoods() once, then call good(parent, kind, position, yaw, finishes, size). Units are metres, origin at base center, front towards +Z.

Each shape has named finish slots such as Print, Glass, Metal and Cap. Pass materials to restyle them. labels.ts prints invented paper labels.

Edit goods.py, then run blender -b -P goods.py. Add -- preview.png for a Cycles contact sheet. Preview in a shop with /?start=stock.
