# ⚡️Hack CRUD de usuarios 🚀🤓
**Realizado por :** 
### Jorbi Fernandez (`BaramDev`)

URL 🚀: [proyecto-crud](https://oplesk-crud.vercel.app/)

# Oplesk-crud

# Entregables
## 1. Guardrail y preset configurados: capturas, respuesta que muestre [EMAIL] y log con el proveedor usado:

![prueba](./images//2.1.guardrails.png)
![prueba](./images//2.2.guardrails.png)
![prueba](./images//2.3.guardrails.png)
![prueba](./images//3.preset.png)

## 2. CRUD funcionando en Vercel, con soft delete demostrado en la vista y en la base de datos 
![prueba](./images//7.crud.png)

## 3. Proyecto conectado por CLI, con migraciones de Supabase en el repositorio
### GitHub CLI
![prueba](./images//5.1.github.png)
### Supabase CLI
![prueba](./images//5.2.supabase.png)
### Vercel CLI
![prueba](./images//5.3.vercel.png)

## 4. CI en verde: linter, tests de código y tests de endpoints

![prueba](./images//8.test.png)

## 5. Ramas GitFlow, pull requests y tags de versión
![prueba](./images//9.ramas.png)
![prueba](./images//9.1.tags.png)

## 6. Deploy bloqueado cuando un test falla (captura de una ejecución en rojo) 

![prueba](./images//10.deploy.png)

## 7. AGENTS.md, PLAYBOOK.md, skills adaptados y memoria de Engram (.engram/ en el repositorio)

```
### Anexo B: PLAYBOOK.md (plantilla)

# PLAYBOOK

| Fase | Pídele a la IA | Terminada cuando |
| :--- | :--- | :--- |
| **0. Gobierno** | "Responde con una frase de prueba." | La traza aparece en Langfuse |
| **Al abrir sesión** | "Consulta Engram y resume dónde nos quedamos." | Recupera la sesión anterior |
| **Al cerrar sesión** | "Guarda en Engram el resumen de la sesión." | Se ve en `engram tui` |
| **1. Plan** | "Lee AGENTS.md y propón el plan, la estructura y las ramas feature. No escribas código todavía." | Entiendes y apruebas el plan |
| **2. Datos** | "Crea la migración de usuarios con soft delete, RLS y permisos mínimos." | `db push` sin errores |
| **3. API** | "Escribe primero los tests de los endpoints y luego las funciones." | Tests en verde en local |
| **4. Vista** | "Crea una vista simple para el CRUD que consuma /api." | CRUD probado en `vercel dev` |
| **5. Errores** | "Integra Sentry en la web y en /api sin enviar datos personales." | El error de prueba aparece |
| **6. CI/CD** | "Crea el workflow: tests y, solo si pasan, deploy." | Deploy desde `main` en verde |
| **7. Revisión** | "Busca secretos expuestos, borrados físicos y casos sin test." | Hallazgos corregidos |
```
## skill 1
```
---
name: supabase-soft-delete
description: Usar al crear o cambiar tablas y consultas de usuarios en Supabase.
---
1. Crea el cambio con: supabase migration new <nombre>
2. Activa RLS y concede solo los permisos que la API necesita.
3. Toda lectura excluye los registros con eliminado_en.
4. Eliminar = actualizar eliminado_en.
5. Aplica con supabase db push y confirma el resultado.

```
## skill 2
```
---
name: tests-y-ci
description: Usar antes de terminar una tarea o al tocar el workflow de GitHub.
---
1. Ejecuta lint, tests de código y tests de endpoints.
2. Cubre el caso correcto y el error de cada endpoint.
3. Los tests no usan la base de datos real.
4. El deploy depende del job de tests (needs: test) y solo sale de main.
5. Sigue GitFlow: el pull request va a develop, salvo release y hotfix.
```
## skill 3

```
---
name: vercel-functions
description: Usar al crear o modificar endpoints en la carpeta /api.
---
1. Un archivo por recurso; exporta un handler por método HTTP.
2. Valida la entrada y devuelve códigos HTTP correctos.
3. La lógica y el acceso a datos viven fuera de /api, para poder probarlos.
4. No devuelvas errores internos ni claves al cliente.
5. Captura los errores inesperados en Sentry y haz flush antes de responder.

```

## ./engram
Guardado en el repositorio.

## 8. Observabilidad en Langfuse: captura de trazas y preguntas respondidas.

![prueba](./images//11.traces.png)

| Pregunta | Tu respuesta |
| :--- | :--- |
| ¿Cuántas peticiones hiciste y con qué modelo? | 412 con el modelo deepseek/deepseek-v4.1-flash-1017 |
| ¿Cuántos tokens consumiste y cuál fue el coste total? | tokens consumidos 35M tokens y Costo $0.31|
| ¿Cuál fue la petición más cara o más lenta? ¿Por qué? | Creacion del CRUD con $0.004, porque fue una carga de trabajo algo exigente |
| ¿Qué cambiarías para gastar menos? | Diseñar propmpts mas precisos |

## 9. Sentry: error capturado sin datos personales y corregido con un hotfix 

![prueba](./images//12.sentry.png)

[Detalle](https://github.com/baramdev/oplesk-crud/commit/cf3860026693db50835a23896f2d93860611bdf5)

## 10. Herdr: el agente controlado desde escritorio y desde móvil 

![prueba](./images//13.herdr.png)

***

<div style="text-align: center;">
  <h3 style="font-size: 2.5rem;">BaramDev</h3>
</div>