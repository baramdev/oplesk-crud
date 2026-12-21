# Memoria del proyecto (Engram)

Carpeta gestionada por [Engram](https://github.com/Gentleman-Programming/engram). Guarda la memoria
persistente del proyecto para que el agente recupere contexto entre sesiones.

## Contenido

| Archivo | Qué es |
| :--- | :--- |
| `config.json` | Vincula este directorio al proyecto `oplesk-crud`. |
| `manifest.json` | Índice de los chunks exportados. |
| `chunks/*.jsonl.gz` | Export incremental comprimido (sesiones y observaciones). Se importa con `engram sync --import`. |
| `memoria-oplesk-crud.json` | Volcado legible en JSON (sesiones, observaciones y relaciones). |

## Comandos

```bash
engram init oplesk-crud                 # crea/actualiza config.json
engram sync --project oplesk-crud       # exporta lo nuevo a chunks/
engram sync --import                    # importa chunks en otra máquina
engram export .engram/memoria-oplesk-crud.json --project oplesk-crud
```

## Privacidad

- `engram sync` excluye los prompts por defecto y `memoria-oplesk-crud.json` se publica **sin** el
  array `prompts`, porque los prompts pueden contener datos o credenciales.
- No guardes secretos (claves de Supabase, tokens de Sentry o Vercel) en la memoria del proyecto.
