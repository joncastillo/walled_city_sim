# Notice board

`notice()` returns a weathered sheet metal board centered at the origin, with the printed face toward +Z. Its size is 0.64 m wide by 0.94 m high and 0.07 m deep.

Run npm run dev and open /?preview=notice. The headings follow [Girard's 1989 postman photograph](https://www.atlasobscura.com/articles/kowloon-walled-city). Small print and dimensions are approximate.

`paper(warning, seed)` returns one pasted notice, front toward +Z, its back at z = 0: the Urban Services rat-bait
warning (0.46 by 0.28 m) or the Special Duties Office trespass sheet (0.29 by 0.346 m). The seed changes its stains,
tear and lifted side. A third argument, `peeled`, rolls the untorn foot corner off the wall and adds the paper's back
and a contact shadow, for a sheet seen close. Both texts follow `public/references/study-4.jpg`; the two small Chinese lines of the trespass
sheet are unreadable there and are inferred.
