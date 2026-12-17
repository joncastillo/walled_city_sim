# Shop goods

Eleven Blender shapes: sauce, soda, jar, can, tin, carton, packet, cashbox, choi, shrimps and sack. Await loadGoods() once, then call good(parent, kind, position, yaw, finishes, size). Units are metres, origin at base center, front towards +Z.

Each shape has named finish slots such as Print, Glass, Metal, Cloth and Grain. Pass materials to restyle them; folds, dents and weave from the model are kept.

labels.ts prints invented labels: packLabel() for illustrated packages, paperLabel() for bottles. The pictures in art/ are fictional package artwork made with a local image model. They are not historical evidence.

Edit goods.py, then run blender -b -P goods.py. Add -- preview.png for a Cycles contact sheet. Preview in a shop with /?start=stock.
