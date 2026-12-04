# Confidentialité et conformité (enfants)

## Ce que le jeu collecte

| Donnée | Où | Pourquoi | Partagée |
| --- | --- | --- | --- |
| Sauvegarde, réglages | sur l'appareil (Capacitor Preferences) | jouer | non |
| Droits d'achat (cache signé) | sur l'appareil | jouer hors ligne | non |
| Historique d'achats et identifiant anonyme RevenueCat | RevenueCat, Apple ou Google | valider et restaurer les achats | prestataire de paiement seulement |

Le jeu n'utilise ni publicité, ni analytics, ni crash reporting tiers, ni compte, ni e-mail, ni localisation, ni micro, ni caméra, ni contact. Les voix des personnages passent par la synthèse vocale de l'appareil.

## Apple

- [ ] Catégorie Kids. Guideline 1.3 : pas de lien sortant, d'achat ou de réglage sans contrôle parental. Vérifier que le contrôle parental précède chaque achat, chaque restauration, le lien de confidentialité et les réglages de données.
- [ ] 5.1.4 : pas d'analytics ni de publicité tiers, et aucune donnée personnelle envoyée à un tiers. Le SDK RevenueCat est configuré sans diagnostics ni collecte d'identifiants.
- [ ] Étiquette de confidentialité (App Privacy) : déclarer **Achats → Historique d'achats**, pour la fonctionnalité de l'app. Pas de suivi (tracking : non). Confirmer avec la page RevenueCat « Apple App Privacy » au moment de la soumission.
- [ ] `PrivacyInfo.xcprivacy` : celui fourni par le SDK RevenueCat, plus les API à motif requis utilisées par l'app (UserDefaults par Preferences).
- [ ] URL de politique de confidentialité : https://layjou.com/privacy (modèle dans `docs/legal/privacy-policy.fr.md`).

## Google Play

- [ ] Programme Familles : public cible de moins de 13 ans. Respecter la politique Familles (pas d'identifiant publicitaire, SDK certifiés pour les familles uniquement). Vérifier que la version du SDK RevenueCat figure dans la liste des SDK autorisés au moment de la soumission.
- [ ] Data safety :
  - collecte **Achats in-app → Historique d'achats**, pour la fonctionnalité de l'app et non partagée ;
  - données chiffrées en transit : oui ;
  - suppression : sur demande (voir la politique).
- [ ] Pas de permission `AD_ID`. Vérifier le manifeste fusionné : `./gradlew :app:processReleaseManifest`, puis chercher `AD_ID`.
- [ ] Annonces : non.

## RGPD (France et UE) et droit de rétractation

- Base légale : exécution du contrat (achat). Aucune donnée personnelle n'est traitée par Layjou au-delà de ce que le store transmet à RevenueCat.
- Mineurs : pas de consentement à recueillir, puisqu'il n'y a pas de traitement fondé sur le consentement. Le contrôle parental protège l'achat.
- Rétractation (contenu numérique, article L221-28 13° du Code de la consommation) : la boutique affiche, sous chaque bouton d'achat, la demande d'exécution immédiate et la renonciation au délai de 14 jours. Les remboursements passent par Apple ou Google, et le jeu reverrouille le contenu remboursé sans toucher à la sauvegarde.
- Effacement : désinstaller l'app efface les données locales. Pour RevenueCat, l'identifiant est anonyme ; une demande peut passer par l'adresse de contact de la politique, qui fait supprimer le client dans RevenueCat.

## À chaque nouvelle version

- [ ] Aucun nouveau SDK avec identifiant (`npm ls`, puis `grep -r "AD_ID\|advertising" android/app/build/intermediates/merged_manifests`).
- [ ] Le contrôle parental est toujours présent sur chaque nouvel écran qui mène à un achat, à un lien ou à des données.
- [ ] Les déclarations App Privacy et Data safety sont toujours exactes.
