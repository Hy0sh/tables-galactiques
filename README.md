# Tables galactiques

Jeu spatial pour réviser les tables de multiplication et d'addition. L'enfant pilote un vaisseau et réveille des planètes endormies : une planète par table, et un trou noir qui les mélange toutes.

| | |
|---|---|
| ![La carte des planètes, réveillées ou endormies](docs/carte.webp) | ![Une course avec l'indice des doigts sur 7 × 8](docs/course.webp) |
| ![La correction de 7 + 3 avec les amis de 10](docs/correction.webp) | ![La page profil et les exemples de chaque aide](docs/profil.webp) |

## Le jeu

- **Une course dure 60 secondes.** Chaque bonne réponse détruit un astéroïde ; les séries donnent du turbo. Une erreur arrête le chrono, montre la réponse et revient un peu plus tard.
- **Une planète se réveille quand toute sa table est réussie** dans la même course. Le trou noir demande une réussite dans chaque table. Deux autres étoiles récompensent la vitesse, et les étoiles débloquent des vaisseaux.
- **Après la première étoile**, des opérations à trou apparaissent (`5 × ? = 40`).

## Les aides

Tant que la deuxième étoile d'une table n'est pas gagnée, un indice apparaît après 5 secondes d'hésitation. La troisième étoile se gagne sans aucune aide. Il montre une méthode, jamais le résultat. La touche → passe à la méthode suivante.

| Multiplications | Additions |
|---|---|
| Décomposer : `9 × 5 = 10 × 5 − 5` | Doubles : `8 + 9 = 8 + 8 + 1` |
| Doubles et moitiés : `7 × 6 = le double de 3 × 7` | Boîte de dix : `8 + 5 = 8 + 2 + 3` |
| Avec les doigts, de 6 à 9 | Plus 10, moins 1 : `7 + 9 = 7 + 10 − 1` |
| Rangées de points | Avancer sur la ligne |

La page « Mon profil » règle, pour chaque enfant, la méthode préférée, la planète qui le représente et l'affichage de la table complète pendant la course. Une case y désactive toutes les aides.

## Développer

Interface React, application de bureau Tauri, règles de tirage et sauvegarde en Rust.

```sh
pnpm install
pnpm tauri dev
```

Tests : `pnpm test` et `cargo test` dans `src-tauri`.

## Construire

- **Mac** : `pnpm tauri build --bundles app`, l'application sort dans `src-tauri/target/release/bundle/macos`.
- **Windows** : GitHub Actions construit l'installateur sur chaque PR (artefact `tables-galactiques-Windows`).

## Publier une version

Changer `version` dans `package.json`, `src-tauri/Cargo.toml` et `src-tauri/tauri.conf.json`, puis pousser un tag `v…` du même numéro. GitHub publie l'installateur Windows et l'application Mac dans les Releases.

## Plus tard

- Révision des conjugaisons.

## Sauvegarde

Un seul fichier, `profiles.json` :

- Mac : `~/Library/Application Support/io.github.hy0sh.tables-galactiques/`
- Windows : `%APPDATA%\io.github.hy0sh.tables-galactiques\`

Une sauvegarde illisible est mise de côté dans le même dossier (`profiles-unreadable-….json`), jamais écrasée.

## Vie privée

Le jeu n'envoie aucune donnée : les prénoms et les scores restent sur l'ordinateur. Seul l'installateur Windows peut se connecter à Internet, pour télécharger le composant WebView2 de Microsoft s'il manque.

*This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it.*

## Code signing policy

L'installateur Windows n'est pas encore signé : une demande de certificat gratuit auprès de [SignPath Foundation](https://signpath.org) est en préparation.

- Auteur, relecteur et approbateur des signatures : [Hy0sh](https://github.com/Hy0sh).
- Les installateurs sont construits par GitHub Actions à partir de ce dépôt. Chaque version signée sera approuvée à la main.
- Désinstallation : « Applications installées » dans les paramètres de Windows, ou la Corbeille sur Mac.

## Licence

[GPL 3.0](LICENSE). Les polices Lilita One et Grandstander sont sous licence SIL Open Font 1.1. Les images ont été générées par IA à partir des textes du dossier `prompts`.
