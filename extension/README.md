# EvAnalyse : extracteur de VOD (extension Chrome)

Cette extension lit les écrans de fin de map et le pick & ban des VOD YouTube et Twitch, puis les importe dans EvAnalyse (Notion). Elle n'utilise pas d'IA et ne coûte rien : tout tourne dans ton navigateur.

## Installation (une fois)

1. Dans Chrome, ouvre `chrome://extensions` et active le **mode développeur** (en haut à droite).
2. Clique sur **Charger l'extension non empaquetée** et choisis ce dossier `extension/` du dépôt.
3. Ouvre les **options** de l'extension et saisis ton code coach (MYSTIC-… ou NYFFIN-…), puis clique sur **Enregistrer**.

Après une mise à jour du dépôt, clique sur le bouton ↻ de l'extension dans `chrome://extensions`.

## Utilisation

1. Ouvre une VOD YouTube ou Twitch.
2. Clique sur **EvAnalyse · analyser la VOD**, en bas à droite.
3. L'extension parcourt la vidéo, puis :
   - si tout est sûr, elle importe directement et affiche un résumé ;
   - sinon, l'écran de validation s'ouvre. Les cases douteuses sont surlignées : corrige-les, décoche ce qui ne doit pas partir, puis clique sur **Importer**.

**L'extension apprend.** Quand tu choisis un pseudo, une map ou une équipe qu'elle ne reconnaissait pas, elle le retient pour les prochaines VOD. Ces données restent dans ton navigateur, dans `chrome.storage.local`.

Relancer la même VOD ne crée pas de doublons : une game déjà importée (même lien, timestamp à ± 30 s) est mise à jour.

## Durées indicatives

- **YouTube** : environ 1 minute pour une VOD de scrim d'1 h 30. Les vignettes de la vidéo font le tri, puis l'extension confirme chaque fin de map.
- **Twitch** : l'extension parcourt la vidéo par sauts de 10 s, ce qui prend environ 1 seconde par saut. Compte 10 à 25 minutes pour une VOD de 2 à 4 h. Laisse l'onglet ouvert.
