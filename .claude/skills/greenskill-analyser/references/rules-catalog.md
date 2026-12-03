# Catalogue de règles GreenSkill (`GS-*`)

Référence rapide des anti-patterns énergivores et de leurs remplacements recommandés.

## 1. Boucles actives & Animations (`GS-CPU-01`)
- **Anti-pattern :** Lancer `requestAnimationFrame(tick)` en continu dans un `useEffect(..., [])` même lorsque le jeu/composant est en état `ready`, `paused`, `won`, `lost` ou lorsque l'onglet est caché (`document.hidden`).
- **Correctif :** Ne planifier la boucle `requestAnimationFrame` que pendant l'état actif (`playing`) et effectuer un unique rendu statique lors des transitions d'état ou du redimensionnement ; mettre en pause sur `visibilitychange`.

## 2. Fuites mémoire & Handles natifs (`GS-MEM-01`)
- **Anti-pattern :** Instancier `new AudioContext()` à chaque clic/collision sans le fermer, ou créer des `setTimeout` sans nettoyer le timer précédent ni au démontage du composant.
- **Correctif :** Conserver une instance unique réutilisable (`useRef<AudioContext | null>`) fermée proprement au démontage (`ctx.close()`), et stocker/annuler les `setTimeout` via `clearTimeout`.

## 3. Allocations & Concaténations en boucle (`GS-MEM-02`)
- **Anti-pattern :**
  - C# : `result += item;` dans une boucle → utiliser `StringBuilder`.
  - JS/TS : créer des tableaux/objets intermédiaires ou recalculer des tris/normalisations dans une boucle chaude (60 FPS) au lieu de muter en place ou pré-calculer hors boucle.
- **Correctif :** Pré-allouer/réutiliser les buffers ou muter en place dans les boucles temps réel (`for` avec écriture in-place plutôt que `.map(...).filter(...)` 60 fois par seconde).

## 4. Réseau, E/S & N+1 (`GS-NET-01`)
- **Anti-pattern :** Appeler `await fetch(...)` ou `await db.query(...)` séquentiellement dans une boucle, ou relire un fichier JSON / store plusieurs fois par requête HTTP.
- **Correctif :** Regrouper les lectures via `Promise.all` ou une requête batch unique, et mettre en cache mémoire court les données de référence immuables.

## 5. Sobriété IA (`GS-AI-01`)
- **Anti-pattern :** Envoyer l'intégralité du catalogue dans chaque prompt LLM, ou appeler le LLM sur des entrées hors-périmètre / invalides.
- **Correctif :** Pré-filtrer localement (RAG léger top-K), bloquer les requêtes pièges côté serveur avant tout appel API (`0 token consommé`), borner `max_tokens`, et fournir un mode dégradé local sans IA.
