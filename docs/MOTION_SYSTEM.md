# Système de mouvement

**De la complexité à la clarté.** Quatre couches SVG indépendantes associent verre bleu translucide, métal graphite et tracés de circuit. Au fil du défilement, les décalages et rotations tendent vers un axe commun et l’espacement vertical se resserre. La convergence termine pendant que l’illustration est encore visible. Le défilement est natif. La scène occupe son espace dès le chargement et reste lisible en SVG statique.

- L’accueil charge GSAP et ScrollTrigger par import dynamique au premier défilement. L’entrée du hero utilise CSS.
- Sur les appareils avec mouvement autorisé, la séquence d’entrée suit le titre, le texte et les actions. Les révélations éditoriales sont courtes et se jouent une fois au fil du parcours.
- Le mobile réduit la distance de révélation et suit directement le défilement. Aucun moteur 3D ne s’exécute.
- Les paramètres GSAP (0,64 s, stagger 90 ms, distances 12/22 px) sont centralisés dans `src/lib/motion/home.ts`. Les transitions CSS (180/280 ms) résident dans `src/styles/global.css`.
- Le contexte GSAP restaure les transformations lors d’un changement de préférence ou d’un départ hors cache de navigation. Le mode mouvement réduit conserve les positions initiales. La méthode et la FAQ conservent un rendu sans JS.
