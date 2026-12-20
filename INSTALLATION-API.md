# Mise en ligne de l'API LSH

La page `index.html` reste publiée sur GitHub Pages. `worker.js` est le petit intermédiaire Cloudflare qui conserve le jeton GitHub côté serveur.

## 1. Créer le Worker Cloudflare

1. Ouvrir https://dash.cloudflare.com/
2. Aller dans **Workers & Pages** puis **Create** > **Create Worker**.
3. Nommer le Worker, par exemple `lsh-maisons-api`.
4. Remplacer le code proposé par le contenu de `worker.js`, puis déployer.

## 2. Ajouter les secrets du Worker

Dans le Worker : **Settings** > **Variables and Secrets**. Ajouter deux secrets :

- `GITHUB_TOKEN` : un jeton GitHub fine-grained limité au dépôt `Cskrh13/LSH`, avec la permission **Contents: Read and write**.
- `WRITE_KEY` : une longue clé secrète personnelle (par exemple une suite aléatoire d'au moins 32 caractères).

Ne jamais mettre ces valeurs dans `index.html`, dans GitHub Pages ou dans un dépôt public.

## 3. Configurer l'adresse de l'API

Après le déploiement, Cloudflare affiche une adresse du type :

`https://lsh-maisons-api.<votre-identifiant>.workers.dev`

Dans `index.html`, remplacer :

`https://VOTRE-WORKER.VOTRE-COMPTE.workers.dev`

par l'adresse réelle du Worker. Enregistrer et envoyer `index.html` sur le dépôt GitHub `LSH`.

## 4. Utilisation

- À l'ouverture, la page charge les annonces depuis le fichier `maisons.json` du dépôt.
- Ajouter, supprimer, voter ou importer déclenche une écriture immédiate dans GitHub.
- À la première modification de chaque session, la page demande la `WRITE_KEY` configurée dans Cloudflare. Elle reste uniquement en mémoire dans l'onglet.
- Le bouton de téléchargement JSON reste disponible pour faire une sauvegarde.

## 5. Jeton GitHub

Créer un jeton fine-grained dans https://github.com/settings/personal-access-tokens/new :
- Repository access : **Only select repositories** > `LSH`
- Repository permissions : **Contents** > **Read and write**

Le jeton est conservé uniquement comme secret Cloudflare. Ne le communiquer à personne.

## Remarque

GitHub conserve l'historique des commits. Chaque enregistrement crée un commit. Pour une petite liste personnelle, cela convient ; pour des modifications très fréquentes ou plusieurs personnes travaillant simultanément, une vraie base de données serait plus adaptée.
