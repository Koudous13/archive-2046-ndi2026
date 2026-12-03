# Rapport d'Audit Éco-conception — `/greenskill-analyser` (Défi Salvia Développement)

Ce rapport documente l'exécution réelle du skill Claude [`.claude/skills/greenskill-analyser/SKILL.md`](.claude/skills/greenskill-analyser/SKILL.md) sur le code source de **L'Archive 2046** (sujet national Nuit de l'Info 2026).

## Synthèse Avant / Après

| Règle | Fichier audité | Problème détecté (Avant) | Correctif appliqué (Après) | Impact mesurable |
|---|---|---|---|---|
| **`GS-CPU-01`** | `src/components/CasseSiteCanvas.tsx` | La boucle `requestAnimationFrame` tournait à **60 FPS en continu**, même lorsque le jeu était sur l'écran d'attente (`ready`), terminé (`won`/`lost`) ou en arrière-plan. | Rendu statique unique hors partie ; boucle `rAF` démarrée uniquement quand `status === 'playing'` et mise en pause si `document.hidden`. | **60 FPS → 0 FPS au repos** (~100 % d'économie CPU/GPU hors jeu). |
| **`GS-MEM-01`** | `src/components/CasseSiteCanvas.tsx` | Instanciation d'un `new AudioContext()` non fermé à chaque rebond/brique + `setTimeout` de secousse non annulé au démontage. | Singleton `AudioContext` conservé via `useRef`, fermé dans le cleanup `useEffect`, et `clearTimeout` systématique sur `shakeTimerRef`. | **N handles audio créés → 1 instance unique**, 0 fuite mémoire/timer. |
| **`GS-MEM-02`** | `src/components/CasseSiteCanvas.tsx` | Mise à jour des particules via `.map(...).filter(...)` dans la boucle 60 FPS (2 nouveaux tableaux + ~14 objets alloués par frame). | Compactage **in-place** dans le tableau `s.particles` avec curseur `writeIdx`. | **0 allocation mémoire par frame** pour les particules (pression GC supprimée). |
| **`GS-MEM-02`** | `src/lib/museum-service.ts` | Concaténation et normalisation Unicode (`NFD` + regex) recalculées sur toutes les archives à chaque requête (UI, Copilote et MCP). | Cache `Map<string, string>` borné à 200 entrées (`getNormalizedHaystack`). | **O(N) normalisations par requête → O(1) lookup** sur les recherches répétées. |
| **`GS-AI-01`** | `src/lib/groq.ts` *(conception native)* | Risque d'envoyer tout le catalogue au LLM et d'appeler Groq sur les requêtes pièges. | Filtrage local top-6 archives max, `max_tokens: 320`, interception locale des requêtes pièges (`0 appel IA`), mode dégradé local sans LLM. | **0 token consommé** sur requêtes hors-périmètre & mode dégradé. |

## Reproduire l'audit avec Claude

Dans Claude Code (ou tout agent compatible Claude Skills), ouvrez le dossier `archive-2046` et exécutez :

```text
/greenskill-analyser src/components/CasseSiteCanvas.tsx
```

Ou en langage naturel :

```text
Réduis la consommation CPU et mémoire du composant src/components/CasseSiteCanvas.tsx
```
