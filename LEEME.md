# Gastos Brasil

Una aplicación de viaje en español, hecha solo con HTML, CSS y JavaScript. No necesita paquetes, base de datos, cuentas de usuario ni un servidor propio. Todos los importes están en pesos argentinos.

## Archivos

- `index.html`: las cinco pantallas y los formularios.
- `styles.css`: diseño adaptable, colores de mar y controles grandes.
- `app.js`: gastos, efectivo, cálculos, CSV, copias, validaciones y 60 frases.
- `manifest.json`: instalación y nombre de la aplicación.
- `service-worker.js`: descarga y conserva los archivos para funcionar sin conexión.
- `icon-192.png`, `icon-512.png` y `apple-touch-icon.png`: iconos del velero.
- `LEEME.md`: esta guía; no es necesario publicarla.

## Probar en la computadora

Podés abrir `index.html` con doble clic para probar formularios, cálculos y copias. La instalación como PWA y el funcionamiento sin conexión requieren HTTPS o `localhost`; no se activan al abrir un archivo con doble clic. Los datos guardados al abrir el archivo local son distintos de los de la dirección publicada.

Para probar también la PWA en esta Mac, abrí Terminal y ejecutá:

```sh
cd /Users/ricardofarbman/gastos-brasil
python3 -m http.server 8080 --bind 127.0.0.1
```

Abrí `http://localhost:8080` en el navegador. Este comando solo sirve para la prueba local: no forma parte de la aplicación ni hace falta cuando está publicada. Para detenerlo, volvé a Terminal y presioná Control + C.

1. Creá un viaje con $100.000 de efectivo inicial.
2. Registrá un gasto de $10.000 en efectivo y uno de $20.000 con Visa Galicia.
3. Agregá $30.000 de efectivo. Debe mostrar $120.000 disponibles y $30.000 de gasto total.
4. Editá, eliminá o deshacé un gasto y comprobá los nuevos totales.
5. En Configuración, probá exportar CSV, guardar JSON y restaurar la copia.
6. Esperá el mensaje **«Lista para usar sin conexión»**. Desconectá la red y recargá la página: la aplicación debe seguir funcionando. En la prueba con localhost también podés detener el comando de Terminal antes de recargar.

## Publicar con HTTPS

Podés usar alojamiento estático gratuito, por ejemplo GitHub Pages:

1. En GitHub, creá un repositorio público llamado `gastos-brasil`.
2. Subí los ocho archivos de la aplicación directamente a la raíz del repositorio, sin otra carpeta intermedia. No subas tus CSV ni tus copias JSON personales.
3. Abrí **Settings → Pages → Deploy from a branch**.
4. Elegí **main → /(root) → Save**.
5. GitHub mostrará una dirección HTTPS como `https://TU-USUARIO.github.io/gastos-brasil/`.

Los enlaces y el service worker son relativos: funciona también dentro de una subcarpeta, como en GitHub Pages. El repositorio y la página serán públicos; los gastos no están en esos archivos ni se envían a GitHub. La aplicación no incluye contraseña ni cifrado. Protegé el acceso a tu dispositivo y tus copias de seguridad.

## Instalar en el iPhone

1. Abrí la dirección HTTPS en una ventana normal de **Safari**.
2. Esperá a que Inicio muestre **«Lista para usar sin conexión»**.
3. Tocá **Compartir → Agregar a pantalla de inicio**. Si aparece **Abrir como app web**, activalo.
4. Tocá **Agregar**. Abrí el icono **Gastos Brasil** una vez con conexión y verificá de nuevo el mensaje de disponibilidad sin conexión.
5. Antes de viajar, activá modo avión y comprobá que podés abrirla desde el icono y registrar un gasto.

Según el tamaño del iPhone, el nombre debajo del icono podría abreviarse visualmente. La aplicación se llama Gastos Brasil.

Conviene instalar antes de cargar los datos y usarla siempre desde el icono. Si los datos cargados en Safari no aparecen allí, exportá una copia desde Safari y restaurala desde la aplicación instalada. Tampoco se trasladan automáticamente los datos de la computadora al iPhone: para eso están las copias JSON.

Instrucciones de Apple: [convertir un sitio web en una app](https://support.apple.com/es-ar/guide/iphone/iphea86e5236/ios).

## Uso diario

- **Inicio:** dinero inicial, incorporaciones de efectivo, efectivo gastado, disponible, gasto total y desglose por forma de pago.
- **Agregar gasto:** importe, categoría, medio de pago, descripción opcional, fecha y hora. El resumen aparece antes de guardar. Se recuerda el último medio de pago.
- **Deshacer:** aparece durante 10 segundos después de guardar un gasto nuevo. Quita ese gasto y recalcula los totales. Después podés eliminarlo desde Movimientos.
- **Agregar efectivo:** aumenta el dinero disponible sin sumarse al gasto total. También podés corregirlo o eliminarlo desde Movimientos.
- **Movimientos:** lista ordenada por la fecha y hora registradas, de más reciente a más antigua. Permite editar o eliminar, con confirmación al eliminar.
- **Resúmenes:** gastos por día, categoría y medio de pago; total general y efectivo restante. Las incorporaciones de efectivo no cuentan como gastos.
- **Configuración:** CSV, copia JSON, restauración y borrado con doble confirmación.

Podés ingresar `25800`, `25.800`, `25800,50`, `25.800,50` o `25800.50`. Los gastos y el efectivo agregado deben ser mayores que cero. El efectivo inicial sí puede ser cero. Los cálculos se hacen en centavos para evitar diferencias por decimales.

No hay presupuestos ni límites de consumo. Si los gastos en efectivo superan el dinero registrado, se muestra el saldo negativo y un aviso para revisar los movimientos; el gasto se guarda igualmente.

Las fechas y horas usan el horario local del dispositivo. Si editás una fecha fuera del período del viaje también se guarda: es una corrección permitida, no un cambio automático del viaje.

## CSV y Apple Numbers

En Configuración, tocá **Exportar a Numbers/CSV**. En computadora se descarga directamente: buscá el archivo en las descargas del navegador, normalmente en la carpeta Descargas. Hacé un clic normal en el botón, sin mantener presionado. En iPhone se intenta abrir Compartir para elegir Guardar en Archivos. Si compartir archivos no está disponible o falla, se usa la descarga normal. Cancelar voluntariamente Compartir no inicia otra descarga.

El archivo se llama, por ejemplo, `Gastos_Mar_del_Plata_2026.csv` y tiene las ocho columnas solicitadas. Usa UTF-8 con BOM, punto y coma como separador, coma decimal y filas con terminación CRLF. La columna importe contiene números sin `$` ni separadores de miles.

Incluye una fila **Efectivo inicial** con la fecha de inicio y hora `00:00`, las filas **Incorporación de efectivo** y todos los **Gastos**. Los importes son positivos; para sumar solamente gastos en Numbers, filtrá la columna tipo de movimiento por **Gasto**. El efectivo inicial y las incorporaciones no forman parte del gasto total del viaje.

Abrí el CSV desde Archivos con Numbers. Si tu configuración regional no detecta las columnas, elegí **punto y coma** como delimitador y **UTF-8** como codificación; usá la región Argentina para interpretar la coma decimal. Los textos con apariencia de fórmula se protegen para que no se ejecuten como fórmulas al abrirlos.

Ayuda de Apple: [importación de archivos delimitados](https://support.apple.com/es-es/guide/numbers/tan9f3c54bdc/mac).

## Copias y privacidad

La copia JSON contiene el viaje, todos los gastos, las incorporaciones de efectivo, la última forma de pago y el historial de frases. La restauración valida el archivo y pide confirmación: reemplaza los datos actuales, no los mezcla. Una copia inválida no modifica los datos existentes.

Los datos se guardan únicamente en `localStorage`, con el número de versión 1 y una clave propia de esta aplicación. No hay analítica, fuentes externas, consultas de cotizaciones ni envío de gastos a Internet. Solo se descargan los archivos estáticos al abrir o actualizar la aplicación. Compartir un archivo lo entrega a la opción que vos elijas.

No uses el modo privado como almacenamiento habitual. Cerrar la página o apagar el dispositivo conserva los datos, pero borrar los datos del sitio o de Safari puede eliminarlos. El sistema también puede limpiar almacenamiento web: guardá copias periódicas, especialmente antes y después del viaje. Los JSON y CSV no están cifrados.

Si el almacenamiento está dañado, se avisa y no se reemplaza silenciosamente. Podés restaurar una copia o usar Borrar todos los datos. Si el navegador impide guardar o no hay espacio, no se confirma el cambio ni se altera el estado anterior.

## Finalizar y borrar

**Finalizar viaje y borrar datos** recomienda exportar, pide dos confirmaciones y borra el viaje con todos sus movimientos. Conserva el historial de frases para no repetirlas al empezar otro viaje.

**Borrar todos los datos** también pide dos confirmaciones y borra además las preferencias y el historial de frases de esta aplicación. Ninguno de los botones borra los datos de otras aplicaciones ni desinstala la PWA. Las categorías, medios de pago y las 60 frases siguen incluidos en el código.

## Mantenimiento

Las categorías, formas de pago y frases están al principio de `app.js`. Las frases salen al azar sin repetirse hasta completar las 60. Se recuerda el historial después de cerrar, y se elige una nueva al cargar la app o volver a ella desde segundo plano.

Después de modificar archivos publicados, incrementá la versión de `CACHE_NAME` dentro de `service-worker.js` (por ejemplo, de `v2` a `v3`). Esto actualiza la copia sin conexión cuando la aplicación vuelva a conectarse. No borra los datos del viaje. Mantené la misma dirección y la misma clave de almacenamiento para conservarlos.
