# EvAnalyse

Appli d'analyse EVA pour Divergentes Mystic et NYFFIN : stats joueurs, maps, matchs, préparations de pick & ban, axes de progression.

- `index.html` : l'appli (page unique). Générée depuis la version artefact par `build_vercel.py`.
- `api/data.js` : lecture des bases Notion (protégée par le code d'accès).
- `api/notion.js` : écritures Notion (préparations, axes), limitées aux bases autorisées.

Variables d'environnement Vercel :
- `NOTION_TOKEN` : secret de l'intégration Notion (connectée à l'espace QG de Zer0).
- `ACCESS_CODES` : codes individuels (JSON code → joueur, espaces, accès coach). Pas de code par défaut.
