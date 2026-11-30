# Mesa Clara

Demo de una mesa de servicio para incidencias de Microsoft 365 y soporte TI. Usa casos ficticios de Outlook, Teams, Excel y permisos de acceso.

## Probar la demo

Abre la demo publicada en https://brandonffkl-stack.github.io/mesa-clara/ o abre `dist/index.html` en un navegador. Para ver el flujo completo, abre el caso N.º 106 de Outlook, escribe una nota técnica y pulsa "Resolver incidencia". Aparecerá el sello de resuelta y la incidencia pasará a la bandeja de resueltas con su historial.

Prueba también con una ventana estrecha para ver la versión móvil, y con el modo oscuro de tu sistema.

## Funciones

- Bandejas de incidencias abiertas y resueltas. Las abiertas se ordenan por urgencia (primero lo vencido y lo que vence antes, después la prioridad) o por las más recientes; las resueltas, de la más reciente a la más antigua.
- Panel de la mesa con casos abiertos, plazos vencidos, tiempo medio de resolución y casos resueltos; casos abiertos por técnico (incluidos los que no tienen responsable), incidencias por categoría y actividad reciente.
- Búsqueda por asunto o número y filtros por estado y prioridad. Los filtros activos se ven como etiquetas que se pueden quitar.
- Creación de incidencias, notas técnicas y cambios de estado, con contador de caracteres en cada campo de texto.
- Asignación de técnicos: cada caso tiene un responsable que se elige al crearlo o desde su detalle, y se puede filtrar la bandeja por responsable.
- Vista "Mis casos": eliges quién eres en "Trabajas como" y ves los casos abiertos que tienes asignados, ordenados por urgencia. Desde cualquier caso puedes asignártelo con "Asignármela". La elección se recuerda en ese navegador.
- Plazos de atención que avisan cuando un caso está vencido o vence en menos de una hora.
- Exportación a CSV de los casos que estás viendo, con el mismo orden y filtros. El archivo usa punto y coma y UTF-8 para abrirse directamente en Excel en español.
- Historial de cada caso con la hora de cada paso.
- Guardado local y restablecimiento de los datos de ejemplo.

## Diseño

Cada incidencia se presenta como una orden de trabajo de una mesa de servicio física:

- **Sello foliador:** el número del caso aparece estampado en azul. Al resolverlo, cae un sello verde de "Resuelta".
- **Colores de papel carbón para la prioridad:** rosa para alta, canario para media y verde para baja. Cada caso muestra también su prioridad escrita, así que el color nunca es la única señal.
- **Paleta:** papel frío y tinta azul de bolígrafo, con modo claro y oscuro según la preferencia del sistema.
- **Tipografía:** [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) para el texto, pensada para leer bien durante toda la jornada, y [Big Shoulders Display](https://fonts.google.com/specimen/Big+Shoulders+Display) para los sellos. Se cargan desde Google Fonts; sin conexión se usan las fuentes del sistema.
- **Móvil:** se ve la lista o el detalle de un caso, nunca los dos a la vez, con un botón para volver a la lista.
- **Accesibilidad:** textos con contraste de al menos 5:1 y bordes de campos de al menos 3:1, foco visible con teclado, errores vinculados a su campo y animación desactivada si el sistema pide reducir el movimiento.

## Datos de ejemplo

Los casos y los técnicos (Lucía Méndez y Diego Romero en nivel 1, Marta Ibáñez y Pablo Herrera en nivel 2) son ficticios. Sus plazos se calculan desde el momento en que abres la demo, para que siempre haya casos vencidos, próximos a vencer y holgados.

## Tecnología

La aplicación usa HTML, CSS y JavaScript, sin dependencias ni compilación. Está en la carpeta `dist/`:

- `index.html`: estructura de la página y diálogos.
- `mesa.css`: estilos y sistema visual.
- `mesa.js`: lógica de la bandeja, el detalle, los filtros y el guardado.

Los cambios se guardan en el navegador con `localStorage`.

## Publicación

Cada cambio en `dist/` que llega a `main` se publica automáticamente en GitHub Pages con el flujo `.github/workflows/pages.yml`. Para que funcione, en **Settings → Pages → Build and deployment → Source** debe estar elegido **GitHub Actions**.
