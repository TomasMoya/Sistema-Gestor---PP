# Rendimiento del mapa

Medido el 29/12/2026, en el build de producción (`next build` + `next start`) y en una sola computadora.

**Resultado:** con 2.000 puntos, el mapa los carga en 68 ms y filtra una categoría en 39 ms. Cumple los dos objetivos de tiempo que nos habíamos puesto. La fluidez al moverlo se estimó, no se vio en vivo.

## Resultados

| Prueba | 2.000 puntos | 10.000 puntos | Objetivo (2.000 puntos) |
|---|---|---|---|
| Cargar los puntos | 68 ms | 201 ms | menos de 500 ms |
| Ocultar una categoría (mediana de 5) | 39 ms | 143 ms | menos de 100 ms |

Costo de redibujar el mapa al moverlo y hacer zoom, con 10.000 puntos y 60 redibujados:

| Mediana | 95 % de los casos | Peor caso |
|---|---|---|
| 2,5 ms | hasta 5,5 ms | 10,4 ms |

Para verse fluido a 60 cuadros por segundo, cada cuadro tiene que tardar menos de 16,7 ms. Incluso el peor caso queda por debajo.

## Qué se probó

Se usó una página temporal, ya borrada, con el mapa y el panel reales de la app. Los puntos eran inventados, repartidos al azar sobre Nueva Zelanda, en 5 categorías más "Sin categoría". No se leyó ni se escribió nada en la base de datos.

- **Cargar:** desde que los puntos llegan a la pantalla hasta que el mapa los tiene listos para dibujar. Incluye agruparlos por categoría, armar el panel y juntar los puntos cercanos. Se midió una vez por cantidad.
- **Filtrar:** desde que se oculta una categoría hasta que el mapa tiene listos los puntos restantes. Se midió 5 veces por cantidad:
  - 2.000 puntos: 42, 37, 38, 49 y 39 ms.
  - 10.000 puntos: 137, 146, 191, 122 y 143 ms.
- **Mover:** se cambió la posición y el zoom 60 veces, midiendo cuánto tardaba cada redibujado. Es el tiempo del procesador; no incluye el de la placa de video.

## Qué no se midió

- **La carga completa con datos reales.** Faltan sumar la consulta a Supabase, la descarga de la librería del mapa la primera vez y la del fondo (OpenFreeMap). Dependen de la conexión.
- **La fluidez en vivo.** El navegador de prueba estaba en segundo plano y dibujaba 1,5 cuadros por segundo. Por eso se midió el costo de cada redibujado.
- **Un celular real.** Se revisó el diseño a 375 px de ancho, pero en la misma computadora. Un teléfono va a tardar más.

## Por qué es rápido

- Los puntos los dibuja la placa de video, en vez de ser un elemento de la página cada uno.
- Los puntos cercanos se agrupan en un círculo con la cantidad.
- Filtrar no vuelve a pedir datos al servidor.
- El panel muestra 5 lugares por categoría y el resto con "Ver más".
- El servidor manda solo lo necesario para dibujar; el detalle se pide al tocar un punto.
- La librería del mapa se descarga solo cuando hace falta, sin afectar a las demás pantallas.
- Al volver al mapa se muestra lo último visto mientras se actualiza de fondo.

Los tres últimos puntos son parte del diseño, pero su efecto no está medido en este informe.
