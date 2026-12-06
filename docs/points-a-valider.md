# Points à valider avec le backend / le métier

Ces décisions ne sont pas tranchées par le cahier des charges. Le front a fait un choix **provisoire**
(colonne « Choix actuel du front ») ; il est marqué `x-a-valider` dans `openapi-draft.yaml` quand il touche au contrat.

| #   | Sujet                               | Choix actuel du front                                                               | À décider                                                                                   |
| --- | ----------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1   | Connexion                           | e-mail + mot de passe ; code SMS (OTP démo `123456`) en option                      | mot de passe seul, OTP seul, ou les deux ? téléphone et/ou e-mail comme identifiant ?       |
| 2   | Jetons                              | access + refresh en `localStorage` (web) / SecureStore (mobile)                     | cookies httpOnly pour le web ? durées de vie ? rotation du refresh ?                        |
| 3   | Enveloppe & erreurs                 | `{code,message,data,pagination,errors}` ; codes dans `API_ERROR_CODES`              | liste définitive des codes, format des erreurs de champ                                     |
| 4   | Prestataire de paiement             | Orange Money / Wave, redirection ou attente de confirmation + polling               | prestataire réel, opérateurs supportés, USSD vs redirection, délais d'expiration            |
| 5   | Paiement à la livraison / échelonné | cash et échelonné proposés dans l'UI                                                | politique : acompte ? nombre d'échéances ? pénalités ? paiement complet avant préparation ? |
| 6   | Remboursements                      | non géré                                                                            | processus, délais, qui déclenche                                                            |
| 7   | Fusion du panier anonyme            | stratégie `SUM` (cumul) ; `MAX` et `SERVER_WINS` codées                             | règle définitive (côté serveur de préférence)                                               |
| 8   | Quantités min/max                   | `maxQuantity` optionnel par variante                                                | bornes par produit/kit                                                                      |
| 9   | Kit sur mesure                      | doit contenir au moins 1 riz **et** 1 huile ; vérifié par `/kits/validate`          | catégories requises, quantités mini, remplacement d'un composant d'un kit fixe              |
| 10  | Livraison                           | communes dans `COMMUNES` (liste indicative), frais renvoyés par le serveur          | zones desservies, barème, créneaux, preuve de livraison                                     |
| 11  | Rôles du back-office                | matrice dans `packages/shared/src/permissions.ts` (masquage d'interface uniquement) | matrice réelle ; le serveur doit refuser (403) toute action non permise                     |
| 12  | Pièces jointes des réclamations     | non gérées                                                                          | upload (taille, types, stockage)                                                            |
| 13  | Prix                                | entiers en XOF, sans décimales ; `price-preview` fait foi                           | arrondis, TVA, promotions                                                                   |
| 14  | Annulation                          | demande d'annulation (`cancel-request`) validée par le staff                        | délais, statuts autorisant l'annulation                                                     |
| 15  | Notifications                       | liste in-app + préférences ; pas de push                                            | canaux (SMS, WhatsApp, e-mail, push), modèles de messages                                   |
| 16  | Identité visuelle                   | palette verte provisoire, pas de logo/images                                        | charte, logo, photos produits, hébergement des images                                       |
| 17  | Textes légaux, FAQ, À propos        | placeholders                                                                        | rédaction CGV, confidentialité, mentions légales                                            |
| 18  | Formulaire de contact               | non relié                                                                           | endpoint à définir (ou passage par les tickets)                                             |
