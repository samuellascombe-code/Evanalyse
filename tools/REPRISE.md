# EvAnalyse : où on en est (05/12/2026)

Note de reprise pour continuer le travail dans une autre session Claude. À lire en premier.

## Contexte

- Zer0 / Samuelo : analyste chez Divergentes Mystic, joueur/coach chez NYFFIN, sur EVA (FPS VR en arène).
- EvAnalyse : app web de stats et de pick & ban pour Mystic et NYFFIN. Les données sont dans Notion.
- Toujours répondre en français et tutoyer.
- Règles de nommage : dire « pick & ban » (jamais « veto ») et « Mystic » (pas « MTC »). Les pseudos s'écrivent sans tag d'équipe.

## Liens

- App : https://evanalyse-zeta.vercel.app. Les codes d'accès ne sont écrits nulle part : c'est Zer0 qui les donne.
- Git : https://github.com/samuellascombe-code/evanalyse (branche `main`).
- Vercel :
  - projet `prj_PAVXl5FrY6rZsGAOR5UahQoMsF7Y`, team `team_G22NKruq5diXWNU9n6UFeJiu` ;
  - un push ne déploie pas tout seul : il faut lancer un déploiement production (MCP Vercel `create_deployment`, gitSource github `samuellascombe-code/evanalyse`, ref `main`).
  - Le secret Notion n'existe qu'en variable d'environnement Vercel sensible `NOTION_TOKEN`. Ne jamais le recopier.
- Notion, page racine : https://app.notion.com/p/qgdezer0/29b698f8388f809eb9aaf4b61044c424

### Data sources Notion (MCP Notion)

| Base | ID |
|---|---|
| Matchs | 368698f8-388f-80d6-9beb-000bb9b06264 |
| Adversaires (Division = niveau) | 75f698f8-388f-83d1-bfe6-0709c8d820cc |
| Games (commune aux deux équipes) | 42a698f8-388f-8138-8758-000b600721c4 |
| Joueurs Mystic | 42a698f8-388f-81d0-9d00-000b09e41ffd |
| Stats joueurs Mystic | 42a698f8-388f-81ad-b524-000b7343bba4 |
| Joueurs NYFFIN | 42a698f8-388f-81cc-80cf-000be9c86b2a |
| Stats NYFFIN | 42a698f8-388f-81f8-a5c8-000b57273da6 |

## Fichiers du repo

- `index.html` : l'app entière. Elle est générée par `build_vercel.py` à partir de la source de l'artefact. Si tu modifies directement `index.html`, garde la même structure.
- `api/data.js` : lit Notion et sert les données. Ce fichier applique aussi plusieurs filtres et paramètres :
  - les joueurs cochés « Masqué dans l'app » sont retirés ;
  - les games où joue un masqué sont retirées, sauf si le match a la case « Garder avec remplaçant » ;
  - les niveaux viennent de la colonne Division.
- `api/_auth.js` : codes d'accès. Une personne coach dans les deux équipes (Zer0) a les deux espaces avec chacun de ses codes ; le switch Mystic / NYFFIN est dans le menu.
- `api/notion.js` : écritures dans Notion. L'outil `import-game` crée une game et les lignes de stats ; il prend un paramètre `team: 'mystic' | 'nyffin'` et est réservé aux coachs.
- `tools/` : scripts d'extraction et journaux (voir plus bas).

## Calculs de l'app

- Impact = 40·WR + 20·(score moy / 1000) + 20·(KDA / 3) + 20·(assists par game / 5). Chaque terme est borné entre 0 et 1.
- Chaque game est pondérée par le niveau de l'adversaire. Le niveau correspond au tag Division le plus haut de la fiche Adversaires :

  | Division | Coefficient |
  |---|---|
  | Div5+ | 0,6 |
  | Div4 | 0,7 |
  | Div3 | 0,8 |
  | Div2 | 0,9 |
  | Div1 | 1 |
  | Niveau TR | 1,1 |
  | Challenger / ECL / Alpha / Beta | 1,2 |
  | EPL / Summit | 1,3 |
  | vide | 1 |

- Le radar reste brut. Ses bornes fixes : kills 15 par game, assists 5, score 1000, KDA 3, morts 3 (meilleur) à 12 (pire).
- Le score par map est calculé uniquement sur les games de cette map, sans lissage.
- Paliers d'impact : ≥ 60 = t1, ≥ 50 = t2.
- Switch de saison, sur les pages Joueurs et Maps :
  - par défaut, « Nouvelle saison » : stats depuis le 01/12/2026, ce qui sert à la sélection des joueurs ;
  - option « Depuis le 23/07 » : nerf du pompe, utile pour le pick & ban et les maps fortes.
- Les divisions des adversaires se demandent toujours à Zer0, sans les deviner.

## Extraction des stats depuis une VOD YouTube

Ça se fait dans le navigateur intégré (pas de terminal). Pour chaque VOD :

1. Ouvrir la vidéo YouTube dans un onglet.
2. Coller tout le contenu de `tools/vod-extract.js` dans la console via javascript_tool. L'eval est bloqué par Trusted Types, il faut donc coller le script entier à chaque fois. Le script :
   - lit le storyboard YouTube (niveau L3, une vignette toutes les 10 s environ) et repère les écrans de fin de map avec un masque de pixels orange et bleu ;
   - confirme chaque candidat en se déplaçant dans la vidéo ;
   - fouille ensuite les trous de plus de 780 s, toutes les 6 s ;
   - fabrique des planches de 3 maps par image (`window.__sheets`), à l'échelle de la largeur vidéo (`videoWidth / 1920`) pour les VOD en 720p.
3. Le script de l'outil s'arrête au bout de 45 s : il faut relancer `({st:window.__st, n:(window.__sheets||[]).length})` après une attente, jusqu'à `phase: 'done'`.
4. Afficher les planches : `document.getElementById('__sheet').src=__sheets[i]`, puis faire un zoom sur la zone (0,0)-(800,590) pour les lire.
5. Saisir les données : map, % nous / % eux, timestamp (secondes), et pour chaque joueur score / kills / morts / assists. Points de vigilance :
   - l'équipe orange en haut n'est pas toujours Mystic, il faut vérifier les pseudos ;
   - les écrans de fin dupliqués sont des faux positifs ;
   - les maps vides à 0 % des deux côtés ne comptent pas ;
   - quand le nombre de maps ne colle pas avec le W-L de Notion, chercher une map ratée en fin de VOD.
6. Importer depuis l'onglet de l'app avec `tools/import-helper.js` (`__impM(D, team, CODE)`).
7. Noter le résultat dans `tools/journal-*.txt`.

VOD de diffusion (Challenger League, Summit) : depuis le 05/12 le script les gère.
- L'écran de fin est le même qu'en scrim, mais l'équipe du haut est en jaune (pas orange) et l'écran n'apparaît que 15-20 s à l'antenne : masque de couleur élargi, seuil storyboard abaissé (o≥2, b≥8), confirmation jusqu'à ±24 s.
- Au-delà de 2 h 30 de VOD, pas de fouille des trous (trop long) : le storyboard suffit.
- La VOD contient souvent d'autres matchs : ne garder que les maps où Mystic apparaît.
- Faux positifs fréquents (transition jaune « Challenger League », HUD en jeu) : les écarter à la lecture.
- L'écran de fin s'anime : si la planche est coupée, recapturer la frame 2-3 s plus tôt ou plus tard.

## État au 05/12

### NYFFIN

Tout l'historique depuis le 27/08 est importé (environ 200 games). Seul le roster actuel compte, avec une exception : le match contre NC2A est gardé avec Joshbot.

### Mystic

Import en cours, de la VOD la plus récente à la plus ancienne. Détail dans `tools/journal-mystic.txt`.

- Fait : toutes les VOD de scrims depuis le 23/07 (21 VOD, de WTX 29/07 à Warthox 11/11).
- MCT vs. OG 12/08 : VOD indisponible sur YouTube (Ci2_5iSOPfc), demander un autre lien.
- Pseudos fun (Warthox 11/11) : BUISSONAUCHOMAGE = Elite, CHEVALIERNOIR = Nelkaa, JETONFORTNITE = Ziter, FAZEXIPY = Ipy.
- CL quart V.Supra 13/10 (2-0) et CL demi PCS 20/10 importés (demi : 4 maps sur 5, la 5e n'est pas sur la VOD).
- Diffusions encore à faire avec le script v2 : Summit 2 du 27/09 (GLC, INES, LYC, V.Supra) et Summit 3 Shifters du 25/10.
- Non traités, mix ou Nocturne : Nocturne 12/09 (×2), Mix mystic 25/10, Mix pré-Liège 12/11.
- Stats de remplaçants non saisies, faute de fiche joueur : SIIXIOZ (Solary 02/09) et BIGTAZ (Mix OG).

### À faire ensuite

- Refaire le pick & ban : attendre les précisions de Zer0.
- Onglet prépa physique : idée à garder.
- Exploiter les données d'avant la nouvelle saison pour le pick & ban et les maps fortes / faibles de l'équipe.

## Extension Chrome « Extracteur EvAnalyse » (déc. 2026)

Remplace le copier-coller de `vod-extract.js`. Elle ne coûte ni token ni argent : tout tourne dans le Chrome de Zer0.

- Code : `extension/`. Spec : `docs/superpowers/specs/2026-12-05-extracteur-vod-design.md`. Plan : `docs/superpowers/plans/2026-12-05-extracteur-vod.md`. Tests : `npm test` (47 au vert).
- Installer : `chrome://extensions` → mode développeur → « Charger l'extension non empaquetée » → dossier `extension/`. Dans les options de l'extension, colle un code coach (c'est Zer0 qui l'a).
- Utiliser : ouvre une VOD YouTube ou Twitch, clique le bouton « Extraire ». L'extension parcourt la vidéo, lit les écrans de fin (maps, scores, K/D/A, pseudos) et repère les écrans de pick & ban.
  - Si tout est sûr et que le match existe déjà : import direct dans Notion, sans question.
  - Sinon : écran de validation. Ce que tu y corriges est appris pour les fois suivantes.
- API : outil `import-vod` dans `api/notion.js` (logique dans `api/_importvod.js`, anti-doublons à ± 30 s sur la même VOD). CORS limité à YouTube et Twitch.
- Limites connues :
  - le pick & ban est détecté et montré en image, mais les maps choisies se saisissent à la main en v1 ;
  - les références pick & ban couvrent la Ligue Paname et la Challenger League ; LCT et Pro League s'apprennent à la première validation ;
  - sur le stream de la Ligue Paname, la régie montre peu ou pas les écrans de fin : ces games restent à saisir.
