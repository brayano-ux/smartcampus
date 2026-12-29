## Objet

<!-- Que fait cette PR ? Lien vers l'issue : Closes #<numéro> -->

## Type de changement

- [ ] ✨ Nouvelle fonctionnalité
- [ ] 🐛 Correction de bug
- [ ] ♻️ Refactorisation
- [ ] 📝 Documentation
- [ ] 🔧 Configuration / DevOps

## Partie concernée

- [ ] Backend
- [ ] Frontend
- [ ] Base de données (nouvelle migration Flyway `V{n}__...sql`)
- [ ] Keycloak / Docker / Déploiement

## Vérifications

- [ ] Le code compile et les tests passent en local (`mvn verify` / `npm run build`)
- [ ] Aucun secret (mot de passe, clé API, `.env`) n'est commité : **le dépôt est public**
- [ ] Les migrations déjà appliquées (V1, V2…) n'ont pas été modifiées
- [ ] Le contrat d'API (`docs/02-contrat-api.md`) est à jour si une route a changé
- [ ] La collection Postman est à jour si une route a été ajoutée

## Captures d'écran (frontend)
