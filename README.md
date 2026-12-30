# Tables galactiques

Jeu spatial pour réviser les tables de multiplication et d'addition. Interface React, application de bureau Tauri, règles de tirage et sauvegarde en Rust.

## Développer

```sh
pnpm install
pnpm tauri dev
```

Tests : `pnpm test` et `cargo test` dans `src-tauri`.

## Construire

- **Mac** : `pnpm tauri build --bundles app`, l'application sort dans `src-tauri/target/release/bundle/macos`.
- **Windows** : GitHub Actions, workflow « Windows installer », puis télécharger l'artefact `tables-galactiques-windows`.

## Sauvegarde

Un seul fichier, `profiles.json` :

- Mac : `~/Library/Application Support/io.github.hy0sh.tables-galactiques/`
- Windows : `%APPDATA%\io.github.hy0sh.tables-galactiques\`

Une sauvegarde illisible est mise de côté dans le même dossier (`profiles-unreadable-….json`), jamais écrasée.
