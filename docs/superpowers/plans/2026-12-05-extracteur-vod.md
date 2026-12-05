# Extracteur de VOD : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** une extension Chrome qui repère, lit et importe dans Notion (via EvAnalyse) les maps, les stats de nos joueurs et le pick & ban des VOD YouTube et Twitch, sans IA et sans coût.

**Architecture :**
- Un cœur pur en modules ES (`extension/src/core/`). Il travaille sur des images `{width, height, data}` au format RGBA de `ImageData`. Il est testé sous Node avec `node --test`, sans dépendance.
- Une couche navigateur (`extension/src/sources/`, `ui/`, `content.js`) qui capture les images de la vidéo, affiche la validation et appelle l'API.
- Un nouvel outil serveur `import-vod` dans `api/notion.js`.

**Technologies :**
- Chrome, Manifest V3, JavaScript sans framework.
- Node 22 (`node --test`) pour les tests.
- Aucun paquet npm, car le réseau est fermé pour les installations. La lecture des chiffres et des lettres se fait par comparaison avec des modèles maison, sans Tesseract.

**Conception :** `docs/superpowers/specs/2026-12-05-extracteur-vod-design.md`

## Contraintes globales

- Zéro IA, zéro API payante, zéro serveur nouveau. Tout tourne dans Chrome chez Zer0 ; seul l'import passe par https://evanalyse-zeta.vercel.app.
- Le code coach est saisi dans les options et rangé dans `chrome.storage.local`. Il n'est jamais écrit dans le dépôt, les tests ou les fixtures.
- Import automatique seulement si tout est sûr (confiance ≥ 0,9 partout, tout reconnu, nombre de maps cohérent) ; sinon, l'écran de validation s'ouvre et rien ne part sans le clic « Importer ».
- Pas de devinette silencieuse : un pseudo, une équipe ou une map non reconnus restent « inconnu » jusqu'au choix de Zer0.
- Vocabulaire : « pick & ban » (jamais « veto »), « Mystic » (pas « MTC »), pseudos sans tag d'équipe.
- Propriétés Notion existantes de la base Matchs :
  - `Equipe affrontée` (titre), `Espace` (select Mystic / NYFFIN / Scouting), `Date` ;
  - `Équipe A` et `Équipe B` (relations Adversaires) ;
  - `Commence` (`Équipe A` / `Équipe B`), les colonnes de draft `1 · Ban` … `9 · Pick` ;
  - `URL`, `W - L`, `Compétition`.
- Base Games : `Game`, `Match`, `Map`, `Victoire`, `% Nous`, `% Eux`, `N° game`, `VOD (timestamp)`.
- Draft BO3 : Ban, Ban, Pick, Pick, Ban, Ban, Pick (decider). BO5 : ajouter Pick, Pick. L'équipe qui commence fait les étapes 1, 3, 5, 7 (et 9). Sur les écrans de ligue locale, l'équipe de gauche commence.
- Liste des maps : Atlantis, Artefact, Cérès, Engine, Helios, Horizon, Lunar Outpost, Outlaw, Polaris, Reef Point, Silva, The Cliff.

## Points de vigilance des relectures

1. **VOD en 720p ou à une autre définition** : les zones sont définies en coordonnées 1920×1080 et mises à l'échelle (`scaleRect`). Test dans la tâche 1.
2. **Écran de fin en 3 contre 3** : un bloc joueur est vide. Le joueur est ignoré et la map n'est pas rejetée. Test dans la tâche 4.
3. **Map annulée (0 % – 0 %)** : elle est rejetée par `readEndScreen` (`valid: false`). Test dans la tâche 4.
4. **VOD relancée** : aucun doublon. Une game existante (même match, même VOD, timestamp à ± 30 s) est mise à jour. Test dans la tâche 7.
5. **Lien horodaté Twitch** : le format attendu est `https://www.twitch.tv/videos/<id>?t=1h02m03s` ; pour YouTube, `https://youtu.be/<id>?t=<s>`. Test dans la tâche 6.

---

### Tâche 1 : socle de l'extension et outils d'image

**Fichiers :**
- Créer :
  - `extension/manifest.json` : MV3 ; `content_scripts` sur `https://www.youtube.com/*` et `https://www.twitch.tv/*` ; `host_permissions` `https://evanalyse-zeta.vercel.app/*` ; permission `storage` ; `options_page`.
  - `extension/src/core/image.js`
  - `tests/core/image.test.mjs`
- Modifier : `package.json` (ajouter `"type": "module"` uniquement sous `extension/` via `extension/package.json`, et le script `"test": "node --test tests/"` à la racine).

**Interfaces produites :**
- `crop(img, rect) -> img`, avec `rect = {x, y, w, h}`.
- `scaleRect(rect, width) -> rect` : facteur `width / 1920`, arrondi.
- `toGray(img) -> Uint8Array`
- `binarize(gray, threshold = 128) -> Uint8Array`
- `colorCount(img, rect, pred) -> number`

- [ ] Écrire `tests/core/image.test.mjs`. Il doit vérifier :
  - `scaleRect({x:380,y:370,w:1540,h:215}, 1280)` renvoie `{x:253,y:247,w:1027,h:143}` ;
  - `crop` d'une image 4×4 renvoie les bons pixels ;
  - `colorCount` compte bien les pixels orange d'une image synthétique.
- [ ] `npm test` → échec (module absent).
- [ ] Implémenter `image.js`.
- [ ] `npm test` → succès.
- [ ] Commit : `feat(extension): socle MV3 et outils d'image`.

### Tâche 2 : capture des fixtures de référence

C'est une tâche dans le navigateur intégré. Elle produit les données de test des tâches 3 à 5 à partir de VOD dont les vraies valeurs sont déjà dans Notion.

**Fichiers :**
- Créer :
  - `tools/capture-fixtures.js` : script à coller sur une page YouTube ou Twitch. Il prend une liste de timestamps et renvoie, pour chacun, l'image 1920×1080 réduite aux zones utiles (bandeaux joueurs haut et bas, % gauche, map en haut à droite), encodée en base64 RGBA, avec ses dimensions.
  - `tests/fixtures/endscreens/*.json`, au format `{source, t, width, height, zones: {nom: {w,h,b64}}, truth: {map, top:{pct, players:[[nom,score,k,d,a]]}, bottom:{...}}}`. Une fixture par écran.
  - `tests/fixtures/pickban/paname-xal-ndg.json`
- Sources des vérités :
  - les games déjà importées, lues avec `/api/data` ;
  - pour le pick & ban Paname, la VOD Twitch 2945443265 à t = 12120 : XAL (gauche) bans Silva et Reef Point ; NDG bans Cérès et Polaris ; picks Outlaw, Engine, Atlantis ; BEST OF 3.

- [ ] Capturer au moins 40 écrans de fin :
  - 20 en scrim YouTube (PSR 14/10 `h2Y5zsCQSPw`, Solary 14/10 `iOFoxyL8lXg`, une VOD 720p : Vitality 15/09 `ZRLgs-XfSSc`) ;
  - 10 en Challenger League (`_a8D6Y3mbNQ`, `z36aSATxNx4`) ;
  - 10 sur Twitch (LCT 2944123848, Paname 2945443265).
- [ ] Capturer en plus :
  - 10 images négatives (jeu en cours, plateau, transition jaune « Challenger League » à t = 2832 sur `z36aSATxNx4`) ;
  - 2 écrans de pick & ban (Paname, Challenger League à t ≈ 4262 sur `_a8D6Y3mbNQ`).
- [ ] Vérifier qu'aucune fixture ne contient de code d'accès : `grep -r "MYSTIC-\|NYFFIN-" tests/` ne renvoie rien.
- [ ] Commit : `test: fixtures de référence (écrans de fin, pick & ban)`.

### Tâche 3 : lecture des chiffres et des lettres

**Fichiers :**
- Créer :
  - `extension/src/core/glyphs.js`
  - `extension/src/core/glyph-templates.json` (généré)
  - `tools/build-templates.mjs` : extrait les modèles des fixtures étiquetées
  - `tests/core/glyphs.test.mjs`

**Interfaces :**
- Utilise : `toGray`, `binarize`, `crop` (tâche 1).
- Produit :
  - `segment(bin, w, h) -> Array<{x, w}>` : découpage en colonnes ;
  - `readNumber(img, rect, templates) -> {value: number|null, confidence: number}` ;
  - `readWord(img, rect, templates) -> {text: string, confidence: number}`.

- [ ] Écrire les tests :
  - sur les fixtures de la tâche 2, au moins 98 % des nombres lus (score, K, D, A, %) égalent la vérité ;
  - un nombre illisible renvoie `value: null`, jamais une valeur inventée.
- [ ] Lancer les tests → échec.
- [ ] Implémenter `glyphs.js` et `build-templates.mjs`. Les modèles sont normalisés à 16×24 ; on garde le modèle le plus proche par distance de Hamming, et la confiance vaut 1 − distance / 384.
- [ ] Lancer les tests → succès, avec le taux affiché.
- [ ] Commit : `feat(core): lecture des chiffres et lettres par modèles`.

### Tâche 4 : profils de format, détection et lecture de l'écran de fin

**Fichiers :**
- Créer :
  - `extension/src/core/profiles.js`
  - `extension/src/core/detect.js`
  - `extension/src/core/endscreen.js`
  - `extension/src/core/names.js`
  - `tests/core/endscreen.test.mjs`

**Interfaces :**
- Utilise : tâches 1 et 3.
- Produit :
  - `PROFILES : Array<{id, label, endScreen: {topColor, bottomColor, zones}, pickBan?: {...}}>`. Ids : `scrim`, `broadcast-cl`, `broadcast-pro`, `tournoi-lct`, `ligue-paname`. Le profil `broadcast-pro` reprend `broadcast-cl` en attendant une VOD Pro League de référence.
  - `isEndScreen(thumb320x180, profile) -> boolean` : masques repris de `tools/vod-extract.js` v2.
  - `detectProfile(frame) -> profile|null`
  - `readEndScreen(frame, profile, glyphs) -> {valid, map, top: {pct, tag, players: [{raw, score, k, d, a, conf}]}, bottom: {...}}`
  - `matchName(raw, candidates: string[]) -> {name: string|null, dist}` : distance de Levenshtein ; acceptée si la distance est au plus 2 et que le candidat suivant est plus loin.
  - `MAPS` : la liste exacte des contraintes globales.

- [ ] Écrire les tests :
  - toutes les fixtures positives donnent `isEndScreen` vrai, et toutes les négatives (dont la transition jaune) donnent faux ;
  - la map et les % correspondent à la vérité ;
  - une fixture 3 contre 3 donne 3 joueurs et `valid: true` ;
  - une fixture 0 % – 0 % donne `valid: false` ;
  - `matchName('CHEVALIERN0IR', ['CHEVALIERNOIR', 'NELKAA'])` renvoie `CHEVALIERNOIR`.
- [ ] Lancer les tests → échec.
- [ ] Implémenter les quatre modules.
- [ ] Lancer les tests → succès.
- [ ] Commit : `feat(core): profils, détection et lecture de l'écran de fin`.

### Tâche 5 : lecture du pick & ban et reconstruction du draft

**Fichiers :**
- Créer :
  - `extension/src/core/pickban.js`
  - `tests/core/pickban.test.mjs`

**Interfaces :**
- Utilise : `PROFILES`, `matchName`, `MAPS`, `readWord`.
- Produit :
  - `readPickBan(frame, profile) -> {format: 'BO3'|'BO5', left: {tag, bans: string[]}, right: {tag, bans: string[]}, picks: string[]}`
  - `buildDraft(pb) -> {commence: 'Équipe A', steps: Array<{col, map, team: 'A'|'B', deduced: boolean}>}`. L'équipe A est celle de gauche.

- [ ] Écrire les tests. `buildDraft` sur le cas Paname doit produire exactement :

  | Colonne | Map | Équipe |
  |---|---|---|
  | `1 · Ban` | Silva | A |
  | `2 · Ban` | Cérès | B |
  | `3 · Pick` | Outlaw | A |
  | `4 · Pick` | Engine | B |
  | `5 · Ban` | Reef Point | A |
  | `6 · Ban` | Polaris | B |
  | `7 · Pick` | Atlantis | A |

  Les étapes 1, 2, 5 et 6 sont marquées `deduced: true` (ordre des bans entre eux). Les picks sont `deduced: true` sur le profil `ligue-paname`.
- [ ] Écrire aussi : `readPickBan` sur la fixture Paname renvoie XAL, NDG, les bans et les picks ci-dessus.
- [ ] Lancer les tests → échec.
- [ ] Implémenter `pickban.js`.
- [ ] Lancer les tests → succès.
- [ ] Commit : `feat(core): pick & ban et draft`.

### Tâche 6 : regroupement en matchs et charge utile d'import

**Fichiers :**
- Créer :
  - `extension/src/core/assemble.js`
  - `tests/core/assemble.test.mjs`

**Interfaces :**
- Utilise : les sorties des tâches 4 et 5.
- Produit :
  - `vodLink(source: 'youtube'|'twitch', id, t) -> string`
  - `groupMatches(games) -> Array<{teams: [tagA, tagB], games, pickban?}>` : maps consécutives entre les mêmes deux équipes ; un nouvel écran de pick & ban ouvre un nouveau match.
  - `toPayload(match, ctx) -> ImportVodArgs`, au format :
    `{space, matchId?, newMatch?: {title, date, compet, teamA, teamB}, draft?, games: [{map, us, them, t, vod, n, p?: {Pseudo: [score, k, d, a]}}]}`.
    Le champ `p` n'existe que pour Mystic et NYFFIN.

- [ ] Écrire les tests :
  - `vodLink('twitch', '2945443265', 3723)` renvoie `https://www.twitch.tv/videos/2945443265?t=1h02m03s` ;
  - `vodLink('youtube', 'abc', 61)` renvoie `https://youtu.be/abc?t=61` ;
  - deux matchs sur une même VOD de diffusion sont séparés ;
  - une game de scouting n'a pas de `p`.
- [ ] Lancer les tests → échec.
- [ ] Implémenter `assemble.js`.
- [ ] Lancer les tests → succès.
- [ ] Commit : `feat(core): regroupement en matchs et charge d'import`.

### Tâche 7 : outil serveur `import-vod` et surnoms

**Fichiers :**
- Modifier :
  - `api/notion.js` : ajouter `tool === 'import-vod'`, réservé aux coachs de l'espace, l'espace Scouting étant autorisé à tout coach ;
  - `api/data.js` : renvoyer `aliases: {surnom: pseudo}` lu depuis une nouvelle propriété texte « Surnoms » des fiches Joueurs Mystic et NYFFIN (surnoms séparés par des virgules).
- Créer :
  - `api/_importvod.js` : logique pure, avec un `fetch` injecté ;
  - `tests/api/importvod.test.mjs`
- Notion : ajouter la propriété « Surnoms » (texte) aux deux bases Joueurs. Préremplir Nelkaa : CHEVALIERNOIR ; Elite : BUISSONAUCHOMAGE ; Ziter : JETONFORTNITE ; Ipy : FAZEXIPY, DVGXIPY.

**Interfaces :**
- Utilise : `ImportVodArgs` (tâche 6).
- Produit : `importVod(args, {fetch, token, auth}) -> {match: id, created: number, updated: number, stats: number}`.

- [ ] Écrire les tests avec un `fetch` simulé :
  - un nouveau match est créé avec `Espace`, `Équipe A`, `Équipe B`, `Commence` et les colonnes de draft ;
  - un deuxième appel identique (même VOD, timestamp à ± 30 s) met à jour la game au lieu d'en créer une : 0 créée, n mises à jour ;
  - un appel Scouting ne crée aucune ligne de stats ;
  - `W - L` est recalculé à partir des games du match.
- [ ] Lancer les tests → échec.
- [ ] Implémenter `_importvod.js` et brancher l'outil dans `api/notion.js`. Ajouter la propriété Notion « Surnoms » (via le MCP Notion, après accord de Zer0) et la lecture dans `data.js`.
- [ ] Lancer les tests → succès.
- [ ] Déployer sur Vercel, puis vérifier que `/api/data` renvoie bien `aliases`.
- [ ] Commit : `feat(api): import-vod (matchs, draft, games, stats, anti-doublons) et surnoms`.

### Tâche 8 : parcours des vidéos YouTube et Twitch

**Fichiers :**
- Créer :
  - `extension/src/sources/frames.js` : `grab(video, w, h) -> ImageData` et `seek(video, t)` avec un délai adapté à la source ;
  - `extension/src/sources/youtube.js` : `scanYouTube(onProgress) -> Array<{t, kind: 'end'|'pickban'}>`. Storyboard L3 puis confirmation, comme `vod-extract.js` v2 ;
  - `extension/src/sources/twitch.js` : `scanTwitch(onProgress) -> idem`. Passage grossier toutes les 60 s (détecter un écran de fin ou de pick & ban, ou le score à 100 % du HUD), puis affinage par pas de 5 s autour de chaque candidat.

- [ ] Vérification manuelle dans le navigateur intégré sur les VOD de référence. Résultats attendus :
  - PSR 14/10 : 9 fins ;
  - quart de Challenger League `_a8D6Y3mbNQ` : 10 fins et au moins 1 pick & ban ;
  - Paname 2945443265 : le pick & ban à t ≈ 12120 et toutes les fins de map ;
  - LCT 2944123848 : les fins de map de la partie analysée.
- [ ] Noter les durées de parcours dans `extension/README.md`.
- [ ] Commit : `feat(extension): parcours YouTube et Twitch`.

### Tâche 9 : écran de validation, options et assemblage

**Fichiers :**
- Créer :
  - `extension/content.js` : bouton « Analyser la VOD » sur les pages vidéo ;
  - `extension/src/ui/panel.js` : panneau de validation (voir la conception, section 3) ;
  - `extension/src/api.js` : `getData()` et `importVod(args)`, avec l'en-tête `x-access-code` lu dans le stockage ;
  - `extension/options.html` et `extension/options.js` : URL de l'API et code coach ;
  - `extension/README.md` : installation en 5 lignes.

- [ ] `isSure(match) -> boolean` dans `extension/src/core/assemble.js`, testé dans `tests/core/assemble.test.mjs` : vrai sur une game parfaite, faux si une confiance est sous 0,9, si un nom est inconnu ou si un BO3 a plus de 3 maps.
- [ ] Vérification manuelle de bout en bout, une VOD par format :
  - scrim YouTube ;
  - Challenger League ;
  - Paname ;
  - LCT.
  Pour chacune : le panneau affiche les matchs, les champs peu sûrs sont surlignés, la correction d'un champ est prise en compte, l'import écrit dans Notion, et une relance ne crée aucun doublon.
- [ ] Mettre à jour `CLAUDE.md` et `tools/REPRISE.md` : l'extension remplace `vod-extract.js` et `import-helper.js` pour les nouveaux imports.
- [ ] Commit : `feat(extension): validation, options, import`.
