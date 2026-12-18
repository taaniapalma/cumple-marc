# Assets Pixel Art (`public/assets/`)

Todos los gráficos del juego cargan automáticamente desde esta carpeta con `imageSmoothingEnabled = false`. Mientras un PNG no exista, el motor dibuja un placeholder pixel-art 16-bit limpio para que el juego sea 100% jugable desde el primer momento.

## 1. Paquete de regalo final (aislado y reemplazable)
- **Ruta:** `public/assets/gift_box.png`
- **Módulo:** `src/ui/GiftReveal.ts`
- **Formato:**
  - Imagen cuadrada (ej. `32x32` o `64x64` px), **o**
  - Spritesheet horizontal de **2 frames** (ej. `64x32` o `128x64` px): izquierda = paquete cerrado, derecha = paquete abierto.

## 2. Tileset de exteriores e interiores
- **Ruta:** `public/assets/tilesets/overworld.png`
- **Tamaño de cada tile:** `16x16` px (`896x16` px en tira horizontal para los 56 tiles `0–55`):
  - `0–27`: Exterior (hierba, flores, caminos, árboles, Su Casa, Escola d'Enginyeria de ladrillo + cartel gris, SAF + pista deportiva).
  - `28–36`: `casa_interior` (madera, pared, alfombra roja de salida `30`, alfombra salón, cama, sofá, mesa, estantería).
  - `37–42`: `saf_interior` (suelo deportivo, pared, colchoneta, mancuernas, banco pesas, recepción).
  - `43–47`: `enginyeria_interior` (baldosa, ladrillo/zócalo gris, pizarra, mesa con ordenador, pupitre).
  - `48–55`: `abuela_interior` y telecos (tejado Casa Abuela `48–49`, suelo vintage `50`, alfombra bordada `51`, sillón `52`, mesita té/galletas `53`, maceta `54`, panel telecos `55`).

## 3. Sprites de personajes y gatitos (`public/assets/sprites/`)
Formato: **3 columnas × 4 filas** (`48x64` px si cada frame es `16x16` px; filas: abajo, arriba, izquierda, derecha; columnas: paso izq., quieto, paso der.):
- **Marc (jugador con 3 skins):** `marc1.png` *(si no existe, carga `marc.png`)*, `marc2.png`, `marc3.png`
- **Tania (`npc_novia`):** `tania.png`
- **Familia:** `laia.png` *(o `hermana.png`)*, `iaia.png` *(o `abuela.png`)*
- **Amigos y profesor:** `alexandra.png`, `tommi.png`, `aitana.png`, `antoni.png` *(Antoni Morell — hablan en bafarada sin retrato)*
- **Gatitos:** `mel.png`, `mato.png`, `bonic.png`

## 3b. Vistas previas animadas de skins de Marc (`public/assets/skins/`)
Spritesheets de alta resolución (**`888×1184` px** = 3 columnas × 4 filas de `296×296` px por frame) que animan a Marc caminando en las 4 direcciones dentro del selector de skins:
- `public/assets/skins/marc1_preview.png`
- `public/assets/skins/marc2_preview.png`
- `public/assets/skins/marc3_preview.png`

## 4. Objetos interactuables (`public/assets/sprites/`)
- `chest.png` (`32x16` px, 2 frames: cerrado y abierto)
- `prop_flowers.png` (`16x16` px, ramo de flores para la Iaia)
- `prop_dumbbells.png` (`16x16` px, barra/rack del reto del SAF)
- `prop_telecom.png` (`16x16` px, consola de telecomunicaciones)

## 5. Retratos detallados para diálogos (`public/assets/portraits/`)
Formato: cuadrado (`32x32` o `64x64` px), solo para Tania, familia y gatitos:
- `tania.png`, `laia.png` *(o `hermana.png`)*, `iaia.png` *(o `abuela.png`)*
- `mel.png`, `mato.png`, `bonic.png`
