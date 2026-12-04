# Tueste Norte Club

Aplicación web desarrollada con **Next.js, React, TypeScript y Tailwind CSS** para representar el área de socios de Tueste Norte, un club de suscripción mensual de café de especialidad.

## Descripción del proyecto

Tueste Norte Club permite consultar la información de la suscripción, explorar el catálogo de cafés y acceder a los detalles de cada producto.


## Tecnologías utilizadas

- Next.js con App Router.
- React.
- TypeScript.
- Tailwind CSS.

## Instalación y ejecución

Para ejecutar el proyecto en local:

1. Clonar el repositorio:

   ```bash
   git clone URL_DEL_REPOSITORIO
   ```

2. Entrar en la carpeta:

   ```bash
   cd tueste-norte-club
   ```

3. Instalar las dependencias:

   ```bash
   npm install
   ```

4. Iniciar el servidor de desarrollo:

   ```bash
   npm run dev
   ```

5. Abrir en el navegador:

   ```text
   http://localhost:3000
   ```

## Estructura y funcionalidades

### Páginas principales

- `/` — Página de inicio del club.
- `/suscripcion` — Dashboard con el estado y los datos de la suscripción, además del selector de bolsas.
- `/cafes` — Catálogo de cafés disponibles.
- `/cafes/[slug]` — Página de detalle de cada café. Si el café no existe, se muestra la página 404.

### Ejercicios adicionales

- `/metodos` — Listado de métodos de preparación del café.
- `/metodos/[slug]` — Detalle de cada método.
- `/entradas` — Consulta de entradas mediante la API REST de WordPress.

## Fuente de datos

Para el catálogo de cafés se utiliza un módulo local de datos tipado en TypeScript (`app/data/cafes.ts`).

Se ha elegido esta opción para trabajar con datos de ejemplo de forma sencilla y mantener la información organizada y tipada, sin depender de una conexión externa para mostrar el catálogo.

La ruta `/entradas` utiliza la API REST de WordPress como ejercicio independiente.

## Componentes

Los componentes reutilizables se encuentran en `app/components/`:

- `EtiquetaTueste.tsx`: muestra el nivel de tueste de cada café.
- `BotonFavorito.tsx`: permite marcar un café como favorito.
- `SelectorBolsas.tsx`: permite seleccionar la cantidad de bolsas de café, con un mínimo de 1 y un máximo de 5.

## Uso de Client Components

El componente `BotonFavorito.tsx` utiliza la directiva `'use client'` y el hook `useState` para controlar si un café está marcado como favorito.

El componente `SelectorBolsas.tsx` también utiliza `'use client'` y `useState` para actualizar la cantidad de bolsas seleccionadas al interactuar con los botones.

Estos componentes necesitan ejecutarse en el navegador porque gestionan interacciones y cambios de estado.

El resto de las páginas y componentes se mantienen como Server Components cuando no necesitan interactividad en el cliente.

## Diseño responsive

La aplicación utiliza Tailwind CSS para adaptar la presentación a diferentes tamaños de pantalla mediante clases de diseño responsive, como `sm:grid-cols-2`.

