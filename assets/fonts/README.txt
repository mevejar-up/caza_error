Fuentes locales esperadas (100% offline, formato .woff2)
=======================================================

Coloca en esta carpeta los archivos .woff2 correspondientes si deseas usar
tipografía embebida idéntica en cualquier equipo sin conexión:

1. Sans-serif de interfaz y especificación (Atkinson Hyperlegible o Inter):
   - AtkinsonHyperlegible-Regular.woff2   (peso 400)
   - AtkinsonHyperlegible-SemiBold.woff2  (peso 600)
   - AtkinsonHyperlegible-Bold.woff2      (peso 700)
   - AtkinsonHyperlegible-ExtraBold.woff2 (peso 800)

2. Monoespaciada de pseudocódigo, relojes y marcadores (JetBrains Mono):
   - JetBrainsMono-Medium.woff2           (peso 500)
   - JetBrainsMono-Bold.woff2             (peso 700)

Nota: css/tokens.css declara @font-face locales hacia estas rutas con
font-display: swap y una pila de fallback del sistema de alta legibilidad
(system-ui / Segoe UI y Cascadia Mono / Consolas / monospace), por lo que la
aplicación funciona de inmediato aunque los binarios .woff2 aún no estén presentes.
