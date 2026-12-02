# Ma ludothèque

Une liste de jeux légère pour votre serveur personnel. Recherchez un jeu dans le catalogue Steam en saisissant son nom, puis lancez la recherche avec le bouton ou la touche Entrée. Les suggestions apparaissent aussi pendant la saisie. Glissez-déposez une jaquette dans la colonne **À jouer**, **En cours** ou **Terminés** pour changer son statut, ou sélectionnez le statut depuis sa fiche détaillée.

L’interface utilise les polices Manrope et JetBrains Mono ainsi que les icônes Lucide, servies localement par le serveur.

## Déployer sur ZimaOS avec Docker Compose

1. Copiez ce dossier sur votre serveur ZimaOS.
2. Depuis ce dossier, lancez `docker compose up -d --build`.
3. Ouvrez `http://<adresse-de-votre-serveur-zimaos>:8080`.

L’application doit pouvoir accéder à Internet pour rechercher dans le catalogue Steam. Aucun compte ni aucune clé API ne sont nécessaires.

## Lancer avec Node.js

Node.js 20 ou plus récent est nécessaire. Installez les dépendances une première fois avec `npm install`, puis lancez depuis ce dossier :

```sh
npm start
```

Ouvrez `http://localhost:3000`. Définissez la variable d’environnement `PORT` pour utiliser un autre port.

## Stockage

La liste est enregistrée dans le stockage local du navigateur sur l’appareil utilisé. Elle n’est pas stockée dans le conteneur et n’est pas partagée entre appareils ou utilisateurs. Effacer les données du site dans le navigateur supprimera la liste.
