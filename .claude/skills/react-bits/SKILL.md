---
name: react-bits
description: Add animated React components from React Bits (reactbits.dev) - text animations (SplitText, BlurText, ShinyText, CountUp...), scroll/entrance animations, interactive components (carousels, galleries, docks, cards), animated backgrounds and micro-interactions - to a React project, from a local offline copy of the free registry (JavaScript + Tailwind variant). Use when the user asks for a React Bits component, an animated text/background/effect for a React site, or names one of its components.
---

# React Bits (registro local, JS + Tailwind)

Copia local y gratuita (licencia MIT + Commons Clause, ver `LICENSE.md`) de los 221 componentes de
reactbits.dev en su variante **JavaScript + Tailwind**, que es la que encaja con proyectos React + Vite +
Tailwind como ComboFiesta. Funciona sin red: reactbits.dev puede estar bloqueado desde la sesión.

`<skill>` es esta carpeta.

## Archivos
- `catalog.md`: todos los componentes por categoría, con descripción y dependencias npm. Leelo primero
  para elegir.
- `registry/<Nombre>-JS-TW.json`: cada componente (formato registry de shadcn: `files[].content`,
  `dependencies`).
- `llms.txt`: documentación oficial para agentes (props, URLs de demo).
- `scripts/add.py`: copia un componente al proyecto.

## Cómo agregar uno
1. Elegí en `catalog.md`. Para ver sus props buscá su nombre en `llms.txt` o leé el `.jsx` en el JSON.
2. Desde la raíz del proyecto: `python3 -I <skill>/scripts/add.py <Nombre> src/components/bits`.
3. Instalá las dependencias que imprime (`npm install ...`), salvo las que el proyecto ya tenga.
   Las pesadas (`three`, `@react-three/*`, `ogl`, `postprocessing`, `matter-js`) solo si el usuario
   acepta el peso extra.
4. Importalo y usalo. Adaptá colores y tipografías a los tokens del proyecto (por ejemplo
   `--color-rojo`, `--color-celeste`, `--font-display` en ComboFiesta), no dejes los colores de la demo.

## Criterio
- Antes de agregar movimiento, aplicá las skills `animate` / `find-animation-opportunities`: un efecto
  por sección como mucho, nada que trabe la compra o la lectura en celular.
- Respetá `prefers-reduced-motion`: si el componente no lo hace, envolvelo para mostrar la versión
  estática.
- Fondos WebGL (Backgrounds con three/ogl) cuestan batería y rendimiento en celulares: usalos solo en
  zonas chicas y avisá al usuario.
- Si el usuario pide no tocar la web, probá en una copia aparte.
