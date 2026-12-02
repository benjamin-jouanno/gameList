# Mon backlog

Un backlog de jeux léger pour votre serveur personnel. Recherchez un jeu dans le catalogue Steam en saisissant son nom, puis ajoutez-le à votre backlog depuis les suggestions. Triez chaque colonne par date d’ajout ou par titre, faites avancer un jeu avec son bouton d’action, ou glissez-déposez sa jaquette dans la colonne **À jouer**, **En cours** ou **Terminés** pour changer son statut. Le statut peut aussi être modifié depuis la fiche détaillée.

L’interface utilise les polices Manrope, JetBrains Mono et Press Start 2P ainsi que les icônes Lucide, servies localement par le serveur.

## Déployer sur ZimaOS avec Docker Compose

1. Copiez ce dossier sur votre serveur ZimaOS.
2. Depuis ce dossier, lancez `docker compose up -d --build`.
3. Ouvrez `http://<adresse-de-votre-serveur-zimaos>:8080`.

L’application doit pouvoir accéder à Internet pour rechercher dans le catalogue Steam. Aucun compte ni aucune clé API ne sont nécessaires.

## Déployer sur Vercel

1. Poussez le dépôt sur GitHub, puis importez-le dans Vercel en tant que nouveau projet.
2. Gardez le répertoire racine du dépôt. Le fichier `vercel.json` sélectionne le preset **Other**, lance la commande de build et définit le dossier de sortie.
3. Lancez le déploiement. Vercel installe les dépendances, construit les ressources statiques et déploie les routes API Steam comme fonctions Node.js.

Aucune variable d’environnement n’est nécessaire. Le backlog reste enregistré dans le stockage local du navigateur et n’est pas synchronisé entre appareils.

## Lancer avec Node.js

Node.js 20 ou plus récent est nécessaire. Installez les dépendances une première fois avec `npm install`, puis lancez depuis ce dossier :

```sh
npm start
```

Ouvrez `http://localhost:3000`. Définissez la variable d’environnement `PORT` pour utiliser un autre port.

## Stockage

Le backlog est enregistré dans le stockage local du navigateur sur l’appareil utilisé. Il n’est pas stocké dans le conteneur et n’est pas partagé entre appareils ou utilisateurs. Effacer les données du site dans le navigateur supprimera le backlog.
