"""Découpe une planche de sprites ChatGPT (6 colonnes × 6 lignes, fond transparent) en images WebP pour Robot Rush.

Usage : python3 decoupe-planche.py planche.png dossier_sortie obstacle1,obstacle2,obstacle3,obstacle4,solution1,solution2,solution3,solution4
(nécessite numpy, pillow et scipy)

Disposition attendue (celle de la planche d'origine) :
  lignes 1-4 : robots par paires d'équipes (rouge/bleue, verte/jaune, violette/orange, rose/turquoise), 3 états chacun
  ligne 5    : 4 obstacles puis 2 solutions ; ligne 6 : 2 solutions puis le robot vainqueur.

Les dessins débordent souvent d'une case sur l'autre : au lieu de couper selon une grille,
on repère chaque forme d'un seul tenant et on la range dans la case où tombe son centre.
Ainsi une roue qui dépasse dans la case du dessous reste avec son robot.
Le halo lumineux autour des dessins est retiré pour qu'ils restent nets sur fond clair.
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

src, out, ids = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
assert len(ids) == 8, '8 identifiants : 4 obstacles puis 4 solutions'
os.makedirs(out, exist_ok=True)
im = np.array(Image.open(src).convert('RGBA')).astype(np.float32)
H, W = im.shape[:2]

# alpha sans le halo
a2 = np.clip((im[:, :, 3] - 150) * 255 / 105, 0, 255)
im[:, :, 3] = a2

# formes d'un seul tenant (légère dilatation pour garder ensemble les petits détails collés)
masque = ndimage.binary_dilation(a2 > 10, iterations=2)
etiq, n = ndimage.label(masque)
idx = np.arange(1, n + 1)
aires = ndimage.sum(np.ones_like(a2), etiq, idx)
centres = ndimage.center_of_mass(masque, etiq, idx)
boites = ndimage.find_objects(etiq)

cases = {}
for k, ((cy, cx), aire, bt) in enumerate(zip(centres, aires, boites), start=1):
    r, c = min(int(cy * 6 / H), 5), min(int(cx * 6 / W), 5)
    cases.setdefault((r, c), []).append((k, aire, bt))

equipes = ['rouge', 'bleue', 'verte', 'jaune', 'violette', 'orange', 'rose', 'turquoise']
etats = ['normal', 'succes', 'bloque']
noms = {}
for r in range(4):
    for moitie in range(2):
        eq = equipes[r * 2 + moitie]
        for k, et in enumerate(etats):
            noms[(r, moitie * 3 + k)] = f'robot-{eq}-{et}'
for c, nom in enumerate(ids[:6]):
    noms[(4, c)] = nom
for c, nom in enumerate(ids[6:] + ['robot-vainqueur']):
    noms[(5, c)] = nom

for (r, c), nom in noms.items():
    formes = cases.get((r, c), [])
    if not formes:
        print('vide :', nom); continue
    plus_grande = max(f[1] for f in formes)
    principale = next(f for f in formes if f[1] == plus_grande)[2]
    py0, py1, px0, px1 = principale[0].start, principale[0].stop, principale[1].start, principale[1].stop
    my, mx = (py1 - py0) * 0.15, (px1 - px0) * 0.15

    def proche(bt):
        return bt[0].stop > py0 - my and bt[0].start < py1 + my and bt[1].stop > px0 - mx and bt[1].start < px1 + mx

    # on écarte les poussières et les petits traits isolés venus des cases voisines
    gardees = [f for f in formes if f[1] >= plus_grande * 0.004 and (f[1] >= plus_grande * 0.25 or proche(f[2]))]
    y0 = min(f[2][0].start for f in gardees); y1 = max(f[2][0].stop for f in gardees)
    x0 = min(f[2][1].start for f in gardees); x1 = max(f[2][1].stop for f in gardees)
    garde = np.isin(etiq[y0:y1, x0:x1], [f[0] for f in gardees])
    crop = im[y0:y1, x0:x1].copy()
    crop[:, :, 3] *= garde
    ys, xs = np.where(crop[:, :, 3] > 10)
    crop = crop[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    h, w = crop.shape[:2]
    if nom == 'robot-vainqueur':
        Image.fromarray(crop.astype(np.uint8), 'RGBA').resize((w * 2, h * 2), Image.LANCZOS).save(f'{out}/{nom}.webp', quality=88)
        print(nom); continue
    s = max(h, w) + 8
    sq = np.zeros((s, s, 4), np.float32)
    oy = s - h - 4 if nom.startswith('robot') else (s - h) // 2
    ox = (s - w) // 2
    sq[oy:oy + h, ox:ox + w] = crop
    Image.fromarray(sq.astype(np.uint8), 'RGBA').resize((320, 320), Image.LANCZOS).save(f'{out}/{nom}.webp', quality=88, method=6)
    print(nom, (w, h), len(gardees), 'formes')
