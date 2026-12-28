# Devis Hono

API Hono sur Bun qui calcule le prix d’une configuration de démonstration. Les montants sont en centimes d’euro.

Ce dépôt public temporaire sert à tester le déploiement depuis GitHub dans Ploydok.

## Installation

Sélectionner le [Dockerfile](Dockerfile) à la racine, le port `8080` et le contrôle de santé `/health`. Définir `CATALOG_ORIGIN` à l’exécution avec l’origine HTTP ou HTTPS du catalogue Python, sans chemin.

## Utilisation

`GET /` donne un exemple. Envoyer un corps JSON `{"model":"air-13","finish":"sky","memory":16,"storage":256}` à `POST /v1/quote` avec le type `application/json`. Le [service](quote.ts) calcule le montant depuis le catalogue. Le client ne peut pas imposer son propre prix.

## Vérification

`bun install --frozen-lockfile --ignore-scripts`, puis `bun test quote.test.ts` et `bunx --no-install tsc --noEmit`.

Aucun workflow de CI n’est configuré dans ce dépôt.
