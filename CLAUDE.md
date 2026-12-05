# EvAnalyse : consignes pour Claude

Lis d'abord `tools/REPRISE.md` : contexte, liens, IDs Notion, calculs, méthode d'extraction des VOD et état d'avancement.

## Règles

- Réponds toujours en français et tutoie Zer0 (Samuelo), le propriétaire du projet.
- Écris « pick & ban », jamais « veto », et « Mystic », pas « MTC ». Les pseudos s'écrivent sans tag d'équipe.
- Avant d'écrire un gros lot dans Notion, montre un récapitulatif.
- Ne supprime rien sans demande explicite.
- Économise les appels Notion.
- Ne casse pas les liens existants.
- Ne devine jamais la division d'un adversaire : demande-la à Zer0.
- Seul le roster actuel compte. Un joueur coché « Masqué dans l'app » rend ses games invisibles, sauf si le match a la case « Garder avec remplaçant ».
- Ne recopie jamais un secret : ni `NOTION_TOKEN`, ni `ACCESS_CODES`, ni un code d'accès. Ils n'existent qu'en variables d'environnement Vercel. C'est Zer0 qui donne ses codes.

## Déployer

1. Fais un commit sur `main`, puis `git push`.
2. Le push ne déploie pas tout seul : lance un déploiement production Vercel.
   - Projet `prj_PAVXl5FrY6rZsGAOR5UahQoMsF7Y`, team `team_G22NKruq5diXWNU9n6UFeJiu`.
   - Source : gitSource github `samuellascombe-code/evanalyse`, ref `main`.
3. Vérifie sur https://evanalyse-zeta.vercel.app : `/api/data` avec l'en-tête `x-access-code`.

## Où est quoi

- `index.html` : toute l'app, en une page. Constantes utiles : `REF`, `impactOf`, `LEVELS`, `SEASON_FROM`, `DRAFT_FROM`.
- `api/data.js` : lecture Notion et filtres (joueurs masqués, niveaux des adversaires, filtre par équipe du code).
- `api/notion.js` : écritures Notion. L'outil `import-game` prend `team` égal à `'mystic'` ou `'nyffin'` et n'est autorisé qu'aux coachs.
- `api/_auth.js` : codes d'accès. Une personne coach dans les deux équipes (aujourd'hui seulement Zer0) a les deux espaces avec chacun de ses codes : le switch apparaît dans le menu, rubrique « Espace ».
- `tools/` : l'extraction des VOD YouTube :
  - `vod-extract.js` : à coller dans un onglet YouTube du navigateur intégré ;
  - `import-helper.js` : à coller dans un onglet de l'app ;
  - `journal-mystic.txt` et `journal-nyffin.txt` : journaux par équipe.
- `extension/` : l'extension Chrome qui extrait les VOD toute seule (voir la section dédiée de `tools/REPRISE.md`).
