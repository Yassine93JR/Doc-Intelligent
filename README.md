# DOC INTELLIGENCE

Application web d’analyse documentaire, utilisable sur ordinateur et sur téléphone.

Les documents restent dans le navigateur. Aucun fichier n’est envoyé vers un service externe.

## Fonctions

- Import de PDF, DOCX, TXT et images
- Bibliothèque locale avec dossiers
- Lecture, OCR et extraction du texte
- Résumé, fiche et quiz
- Assistant documentaire
- Réglages et suppression des données locales

## Lancer en local

```bash
npm install
npm run dev
```

Puis ouvrir l’adresse affichée, en général `http://localhost:5173`.

## Mise en ligne

Le site est prévu pour GitHub Pages. Le workflow `.github/workflows/deploy.yml` construit le projet et le publie automatiquement.
