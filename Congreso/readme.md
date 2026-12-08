# 2.° Congreso Internacional NEXT · UTXJ 2026 — Línea del Tiempo

- 🕒 **[Línea del Tiempo — 2.° Congreso Internacional NEXT · UTXJ 2026](https://jorgeeloygonzalezlopez.github.io/practicas_BND_240456/Congreso/linea del tiempo.html)** — Bitácora web interactiva en modo oscuro que reúne el recorrido cronológico, las reseñas por sesión, la sección de conclusiones, intereses y metas, y las evidencias fotográficas del congreso realizado del **23 al 27 de noviembre de 2026** en modalidad virtual y presencial (Universidad Tecnológica de Xicotepec de Juárez y Centro Cultural Xicotepec).

---

## Características principales

- **Línea del tiempo cronológica:** Recorrido organizado del lunes 23 al viernes 27 de noviembre de 2026 con eje vertical y marcadores diferenciados por tipo de actividad (*Conferencia Magistral* y *Taller*).
- **Ficha por ponencia:** Cada conferencia y taller cuenta con hora, ponente, fotografía, tarjeta de evidencia, sede o modalidad, una descripción redactada en tiempo pasado, una conclusión, puntos de interés y metas de aprendizaje.
- **Conclusiones, intereses y metas:** Apartado dedicado a sintetizar los aprendizajes obtenidos, los temas de interés tecnológico y las metas académicas y de desarrollo tras el congreso.
- **Filtro por día:** Navegación rápida para consultar todo el programa (`Todos`) o filtrar por jornada (`Lunes`, `Martes`, `Miércoles`, `Jueves`, `Viernes`).
- **Galería por carpeta y visor ampliado:** Incorporación de todas las imágenes almacenadas en las carpetas de cada día con vista ampliada (modal/lightbox).
- **Interfaz oscura:** Diseño de fondo oscuro de alto contraste pensado para una lectura clara y limpia.

---

## Estructura del proyecto

```text
├── Congreso/
│   ├── index.html      # Estructura principal de la línea del tiempo y visor modal
│   ├── styles.css      # Estilos de la interfaz oscura, tarjetas y línea vertical
│   ├── script.js       # Lógica de filtrado por día, renderizado y visor ampliado
│   ├── Lunes/          # Imágenes de evidencia del lunes 23 de noviembre
│   ├── Martes/         # Imágenes de evidencia del martes 24 de noviembre
│   ├── Miercoles/      # Imágenes de evidencia del miércoles 25 de noviembre
│   ├── Jueves/         # Imágenes de evidencia del jueves 26 de noviembre
│   └── Viernes/        # Imágenes de evidencia del viernes 27 de noviembre
└── README.md           # Documentación del proyecto