# Cogitator

PWA para consultar listas de Warhammer 40K exportadas desde [New Recruit](https://www.newrecruit.eu) (JSON), pensada para iPad mini.

- `app/`: la aplicación (HTML/CSS/JS sin dependencias).
- Se publica automáticamente en GitHub Pages al hacer push a `main`.
- Al cambiar archivos de `app/`, sube `VERSION` en `app/sw.js` para que el iPad descargue la versión nueva.

## Probar en local

```sh
cd app && python3 -m http.server 8000
```

## Instalar en el iPad

Abre la URL de GitHub Pages en Safari → Compartir → **Añadir a pantalla de inicio**.
En New Recruit: lista → Export → JSON, guárdalo en Archivos e impórtalo desde la app.
