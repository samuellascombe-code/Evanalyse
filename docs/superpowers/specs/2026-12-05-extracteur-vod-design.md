# Extracteur de VOD EvAnalyse : conception

Date : 05/12/2026. Demandeur et seul utilisateur : Zer0 (Samuelo). Statut : brouillon à valider.

## Intention

Aujourd'hui, pour extraire les stats d'une VOD, Claude lit à l'œil des planches de captures d'écran. Ça coûte beaucoup de tokens au compte de Zer0.

On veut un outil qui fait tout seul, gratuitement, dans le navigateur de Zer0 :

1. trouver les fins de map d'une VOD YouTube ou Twitch ;
2. lire les tableaux de score, et le pick & ban sur les matchs officiels ;
3. tout envoyer dans Notion via l'API d'EvAnalyse, après une validation rapide par Zer0.

L'objectif est zéro token Claude et zéro centime à l'usage. Le coût de construction est accepté, une fois.

## Objectifs

- Sources : VOD et rediffusions YouTube et Twitch.
- Formats d'écran :
  - scrim enregistré en salle ;
  - diffusion Pro League ;
  - diffusion Challenger League ;
  - tournoi (LCT…) ;
  - ligue locale.
- Matchs de Mystic et NYFFIN : chaque map avec le score en % et le vainqueur, plus les stats de chaque joueur de notre équipe (score, kills, morts, assists).
- Matchs des autres équipes, pour le scouting : seulement les maps (map, deux équipes, %, vainqueur, timestamp). Pas de stats par joueur adverse.
- Pick & ban des matchs officiels (ligue, Challenger League, tournois, Pro League, ligue locale) : ordre complet des bans et des picks, qui fait quoi, et quelle équipe commence. Ça remplit les colonnes « Commence » et « 1 · Ban » à « 9 · Pick » de la base Matchs.
- Un écran de validation avant tout envoi : tout est vérifiable et corrigeable, avec un lien vers chaque moment de la VOD.

## Non-objectifs

- Aucune IA, aucune API payante, aucun serveur nouveau.
- Pas de stats individuelles des joueurs adverses.
- Pas de traitement en tâche de fond sans Zer0 : il lance l'outil sur une VOD ouverte.
- Pas de publication sur le Chrome Web Store ni d'usage par d'autres personnes.

## Ce qui serait un échec, même si l'outil marche techniquement

- Un import qui écrit des données fausses sans que Zer0 l'ait vu. Rien ne part sans validation.
- Une équipe ou un joueur deviné en silence. Si c'est ambigu, Zer0 choisit.
- Des doublons dans Notion quand une même VOD est relancée.
- Un outil qui demande plus de temps à Zer0 que la saisie manuelle.

## Contraintes

- Tout tourne dans Chrome, chez Zer0.
- YouTube bloque l'eval et le code injecté par un favori (Trusted Types) : il faut une extension.
- L'API d'EvAnalyse (https://evanalyse-zeta.vercel.app) est protégée par un code d'accès coach. Ce code est saisi une fois dans les options de l'extension et rangé dans `chrome.storage.local`, jamais dans le code.
- Notion reste la source de vérité. On garde les bases existantes, et on ajoute au plus des propriétés.
- Règles du projet : vocabulaire « pick & ban » et « Mystic », pseudos sans tag d'équipe, seul le roster actuel compte, les divisions se demandent à Zer0 (voir CLAUDE.md).

## Approches envisagées

| Approche | Avantages | Inconvénients | Décision |
|---|---|---|---|
| **A. Extension Chrome locale** : bouton sur YouTube et Twitch, analyse dans la page, envoi à l'API EvAnalyse | Deux sites, pas de téléchargement, appels à l'API autorisés par l'extension | Installation en mode développeur ; recharger l'extension après une mise à jour | **Retenue par Zer0** |
| B. Script Tampermonkey | Mises à jour automatiques | Code en un seul fichier, peu maintenable pour 5 formats ; nécessite Tampermonkey | Écartée |
| C. Programme Python + OpenCV sur le PC | Lecture la plus robuste, peut tourner en fond | Python à installer, plusieurs Go téléchargés par VOD, téléchargements YouTube et Twitch fragiles | Écartée |

Le favori de navigateur est écarté parce que YouTube le bloque (Trusted Types).

## Conception

### 1. Repérage des moments utiles

- **Écran de fin de map.** C'est l'écran du jeu, avec le même gabarit dans tous les formats ; seule la couleur de l'équipe du haut change (orange en scrim, jaune en diffusion).
  - On reprend la détection par masque de couleur de `tools/vod-extract.js` (v2).
  - Chaque format a un « profil » : zones à regarder, couleurs, seuils. L'outil essaie les profils et garde celui qui colle.
- **YouTube.** On utilise les vignettes du storyboard pour un premier passage rapide (1 vignette toutes les 10 s environ), puis on confirme en se déplaçant dans la vidéo. C'est déjà prouvé sur une trentaine de VOD.
- **Twitch.** Pas de storyboard équivalent garanti, donc on parcourt la vidéo par sauts (toutes les 5 à 8 s) en lisant l'image.
  - **À vérifier en premier (spike)** : que l'image de la vidéo Twitch est lisible dans un canvas. Si elle ne l'est pas, il faut une autre voie, par exemple les vignettes d'aperçu de Twitch.
- **Écran de pick & ban.** Sur les diffusions, c'est un écran dédié titré « PICK & BAN », avec des cartes de maps. Chaque format officiel a son profil de repérage.
- **Ligue locale.** On ne sait pas encore si le pick & ban est visible à l'image. Zer0 doit fournir une VOD.
  - S'il est visible, on ajoute un profil.
  - Sinon, l'écran de validation propose une saisie du pick & ban en quelques clics.
- **Faux positifs connus** (transition jaune « Challenger League », HUD en jeu, écran de fin qui reste affiché) : on les filtre en vérifiant que l'écran contient bien 2 rangées de 4 blocs joueur lisibles. Ceux qui restent sont décochables à la validation.

### 2. Lecture sans IA

- **Chiffres** (score, K, D, A, %) : comparaison avec des modèles (template matching) sur la police fixe du jeu.
  - Les modèles de 0 à 9 sont extraits une fois.
  - La calibration et la mesure de fiabilité se font automatiquement sur des games dont les vraies valeurs sont déjà dans Notion (plus de 300).
  - Cible : au moins 98 % des nombres justes, avant correction à la validation.
- **Pseudos** : Tesseract.js (OCR gratuit, local) ou des modèles de lettres. Le texte lu est ensuite rapproché des pseudos connus :
  - les fiches Joueurs Mystic et NYFFIN ;
  - un dictionnaire des surnoms, par exemple CHEVALIERNOIR = Nelkaa.
  - Ce qui ne correspond à rien est marqué « inconnu » et Zer0 choisit : un joueur existant, un nouveau surnom à retenir, ou « remplaçant sans fiche » (stats non importées, comme pour SIIXIOZ).
- **Map** : nom en haut à droite, rapproché de la liste fixe des maps. Pour le pick & ban, on compare les images des cartes de maps à des modèles.
- **Tags d'équipe** (diffusions) : on lit le tag sous le pourcentage et on le rapproche de la base Adversaires. Si c'est ambigu, Zer0 choisit dans une liste.
- **Côté de notre équipe** : en scrim, ce sont nos pseudos qui le déterminent. En diffusion, c'est notre tag, et à défaut nos pseudos.

### 3. Écran de validation

- C'est un panneau dans la page de la VOD, qui liste les matchs trouvés. Un match est un groupe de maps consécutives entre les deux mêmes équipes.
- Pour chaque match :
  - les équipes, la date, la compétition (préremplie selon le format, modifiable) ;
  - le lien vers un match Notion existant, ou la création d'un match ;
  - le pick & ban lu, avec l'équipe qui commence.
- Pour chaque map :
  - une vignette de l'écran de fin, un clic pour sauter au moment dans la VOD ;
  - map, %, vainqueur ;
  - pour Mystic et NYFFIN, le tableau des stats joueurs, modifiable.
- Chaque champ peu sûr est surligné.
- Chaque ligne a une case à cocher. Un seul bouton « Importer ».

### 4. Envoi dans Notion

- On ajoute un outil à `api/notion.js`, réservé aux coachs, qui :
  - crée ou retrouve un match dans la base Matchs (Espace Mystic, NYFFIN ou Scouting ; Équipe A et B ; date ; compétition ; colonnes du pick & ban ; Commence ; W-L) ;
  - crée les games (base Games, reliées au match) et les lignes de stats pour nos joueurs, sur le modèle de `import-game`.
- **Anti-doublons** : avant de créer, l'outil cherche une game du même match avec le même lien VOD et le même timestamp (à ± 30 s près). Si elle existe, il la met à jour au lieu de la recréer.
- Le dictionnaire des surnoms est rangé dans Notion, sur une page ou une petite base, et modifiable par Zer0. Il est lu par l'API.

### 5. Installation

- Le dossier `extension/` du dépôt se charge dans Chrome : `chrome://extensions`, mode développeur, « Charger l'extension non empaquetée ».
- Dans les options : URL de l'API et code coach.
- Une note d'installation d'une page dans `extension/README.md`.

### 6. Ordre de construction (ma proposition)

1. Spike Twitch (lisibilité de l'image).
2. Lecture des chiffres et des pseudos sur les écrans de fin, calibrée et mesurée sur les games déjà dans Notion.
3. Écran de validation et import des maps et des stats (Mystic, NYFFIN, scouting).
4. Pick & ban : diffusions officielles d'abord, ligue locale dès qu'une VOD de référence est disponible.

## Décidé par Zer0

- Seul utilisateur : Zer0, sur son PC.
- YouTube et Twitch.
- Formats : Pro League, Challenger League, tournois type LCT, ligue locale, scrims.
- Scouting des autres équipes : maps seulement.
- Pick & ban scouté sur les matchs officiels, y compris les soirs de ligue locale.
- Zéro token, zéro coût à l'usage.
- Forme : extension Chrome (A).

## Choix de Claude (à corriger si besoin)

- Les remplaçants sans fiche sont signalés et leurs stats ne sont pas importées.
- L'ordre de construction, avec le pick & ban en dernier.

- Une validation obligatoire avant chaque import.
- Les profils par format, pour absorber les différences d'habillage.
- Le scouting va dans l'Espace « Scouting » existant de la base Matchs, sans nouvelle base.
- Le dictionnaire des surnoms dans Notion.
- L'anti-doublons sur lien VOD + timestamp.

## Laissé au développeur

- La structure interne de l'extension, les bibliothèques (Tesseract.js est embarqué localement, pas de CDN) et le découpage des fichiers.
- Les seuils exacts de détection par profil, calibrés sur les VOD réelles.

## Questions ouvertes

1. À quoi ressemble le pick & ban des soirs de ligue locale (écran sur le stream de la salle ou rien) ? Zer0 doit fournir une VOD.
2. Des VOD de référence pour chaque format, à fournir par Zer0 : Pro League, LCT (Twitch), ligue locale.
3. Spike Twitch : l'image est-elle lisible dans un canvas ?
