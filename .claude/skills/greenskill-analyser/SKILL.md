---
name: greenskill-analyser
description: Audite et corrige automatiquement les structures de code énergivores (surconsommation CPU, mémoire, GPU, réseau, E/S et appels IA) dans un projet logiciel ou une portion de code ciblée. S'active via /greenskill-analyser ou lorsqu'un utilisateur demande de « réduire la consommation », « optimiser l'impact écologique », « détecter les fuites mémoire/CPU » ou « éco-concevoir » du code.
argument-hint: "[fichier-ou-dossier-à-auditer]"
---

# GreenSkill Analyser — Éco-conception & Sobriété Logicielle

Ce skill guide l'assistant IA (Claude) pour détecter, chiffrer et corriger concrètement les structures de code qui provoquent une surconsommation de ressources (cycles CPU, allocations mémoire, GPU/Canvas, entrées/sorties, appels réseau/API ou tokens LLM).

## Quand activer ce skill

- Commande explicite : `/greenskill-analyser [cible]`
- Demande naturelle : *« réduis la consommation de [fichier/fonction] »*, *« audite l'empreinte écologique de ce composant »*, *« supprime les boucles / appels coûteux »*.

## Protocole d'audit en 4 étapes obligatoires

### Étape 1 — Cartographie ciblée (sans surcharge de contexte)
1. Si une cible est fournie, lire uniquement les fichiers demandés. Sinon, scanner les fichiers sources (`src/**`, `app/**`) en excluant `node_modules`, `.next`, `dist`, `build`.
2. Identifier la stack (Next.js/React/TS, Node, Python, C#/.NET, SQL) et charger la section correspondante de [references/rules-catalog.md](references/rules-catalog.md).

### Étape 2 — Détection par catégorie d'impact
Classer chaque anomalie détectée avec sa sévérité (`CRITIQUE`, `ÉLEVÉE`, `MOYENNE`) et sa ressource gaspillée :

| Code | Catégorie | Ressource gaspillée | Exemples typiques |
|---|---|---|---|
| `GS-CPU-01` | Boucle active à vide | CPU / GPU / Batterie | `requestAnimationFrame` ou `setInterval` tournant en continu alors que l'interface/le jeu est en pause ou hors écran |
| `GS-MEM-01` | Fuite d'objets natifs | RAM / Handles OS | `new AudioContext()` créé à chaque événement sans réutilisation ni `.close()`, timers/listeners non nettoyés au démontage |
| `GS-MEM-02` | Allocations répétées en boucle | RAM / GC / CPU | Concaténation de chaînes en boucle (`+=` au lieu de `StringBuilder`/tableau `join`), recalculs d'objets/filtres sans mémoïsation dans un rendu fréquent |
| `GS-NET-01` | Appels réseau redondants / N+1 | Réseau / Serveur / E/S | `fetch()` ou requête SQL/Redis exécuté dans une boucle `for`/`map`, absence de parallélisation `Promise.all` ou de cache court |
| `GS-AI-01` | Surconsommation IA | GPU Datacenter / Énergie | Envoyer toute une base de données dans un prompt LLM au lieu des extraits pertinents, ou appeler un LLM pour une requête invalide/piège filtrable localement |
| `GS-DOM-01` | Surcharge rendu & assets | CPU client / Bande passante | Polices externes tierces inutiles, images non dimensionnées, animations coûteuses ne respectant pas `prefers-reduced-motion` |

### Étape 3 — Refactorisation minimale et sûre
Pour chaque anomalie retenue :
1. Expliquer **pourquoi** le motif gaspille des ressources (mécanisme exact).
2. Proposer et appliquer le **correctif minimal** qui préserve strictement le comportement fonctionnel et l'accessibilité.
3. Ne jamais introduire de dépendance lourde pour résoudre un problème d'éco-conception.

### Étape 4 — Vérification & Bilan Avant / Après
1. Lancer la vérification du projet (`npm run typecheck`, `npm run build` ou tests du projet) pour prouver qu'aucune régression n'a été introduite.
2. Produire un **tableau de synthèse Avant / Après** précis contenant :
   - Fichier et règle (`GS-*`)
   - Comportement Avant vs Après
   - Gain concret (ex. `60 FPS idle → 0 FPS idle`, `N AudioContext créés → 1 singleton réutilisé`, `0 appel LLM sur requêtes hors-périmètre`).
