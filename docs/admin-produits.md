# Back-office — écran Produits (v0.3)

Écran : `apps/admin/src/pages/ProductsPage.tsx` (route `/produits`), d'après la maquette Stitch `admin_produits_kits`
(partie « Catalogue produits » uniquement ; les kits ne sont pas traités ici).

L'admin peut **créer, modifier, supprimer** un produit (suppression avec confirmation), rechercher, filtrer par
catégorie et par statut, activer/désactiver un produit, et gérer **plusieurs images** (aperçu, principale, ordre, retrait).

## Règle : aucune API inventée

Tous les appels « produits » passent par **un seul module** : `apps/admin/src/api/products.ts`.

| `VITE_USE_MOCKS` | Implémentation                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `true` (défaut)  | `createMockProductsApi` : faux backend en mémoire (`@ktr/mocks`) ; images gardées en mémoire (data URL).               |
| `false`          | `createHttpProductsApi` : **aucun appel réseau**, chaque méthode lève `non branché : en attente de l'OpenAPI FastAPI`. |

Quand l'OpenAPI de FastAPI sera livré : écrire `createHttpProductsApi` (et seulement elle), puis adapter les types si besoin.

## À valider avec le développeur FastAPI

Interface attendue du module (`AdminProductsApi`) : `listCategories`, `list`, `get`, `create`, `update`, `remove`.

- **Endpoints** : chemins, méthodes, enveloppe de réponse, format des erreurs, authentification admin (aucun n'est supposé).
- **Liste** : pagination, recherche (`q`), filtres catégorie et statut (noms de paramètres et sémantique provisoires).
- **Statuts affichés** : « Publié » = `active` et en stock, « Désactivé » = `active=false`, « Rupture » = `inStock=false` (champs du type `Product`).
- **Champs du formulaire** (sous-ensemble du schéma partagé `productUpsertSchema`) : `sku`, `name`, `categoryId`, `price` (FCFA entier ≥ 0),
  `description`, `stockQuantity` (entier ≥ 0, facultatif), `active` (valeur par défaut du formulaire : publié, à confirmer).
- **Champs vus dans la maquette mais non confirmés** : unité affichée à côté du stock (« sacs », « bidons » : le front lit `unit`, non modifiable ici),
  statut « Rupture » comme état distinct, recherche « par nom ou référence », filtres « Toutes catégories » / « Tous statuts »,
  compteur « Catalogue produits (N) ».
- **Images** : mode d'envoi (multipart, URL pré-signée, endpoint dédié), champs retournés (`url`, `alt`), suppression d'une image,
  convention « la première image du tableau est l'image principale », texte alternatif (le front envoie le nom du produit par défaut).
- **Limites d'images PROVISOIRES** (`PROVISIONAL_IMAGE_LIMITS`, non issues du cahier des charges) : JPEG/PNG/WebP, 8 images max, 5 Mo max par image.
- **Suppression** : suppression définitive ou désactivation ? comportement si le produit est dans un kit ou une commande.

La galerie d'images côté boutique (`apps/web`) reste à faire (suite).
