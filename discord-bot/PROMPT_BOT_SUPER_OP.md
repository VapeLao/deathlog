# PROMPT MAESTRO — Bot de verificación DEATHLOG "super OP"

> Copia todo lo que está debajo de la línea y pégalo en tu agente de código (OpenCode, Claude Code, Cursor, etc.).
> El prompt asume que el repositorio es `C:\Users\alxnzk\Documents\01_Proyectos\deathlog` (Next.js 15 + PostgreSQL + `discord-bot/` con discord.js v14).

---

Actúa como un **ingeniero senior de Node.js, Discord.js v14 y Next.js 15**, especializado en verificación de comunidades, anti-alt/anti-raid y sincronización en tiempo real entre Discord y una web con PostgreSQL.

## 0. Objetivo

Construye (o reescribe si hace falta) el bot oficial de DEATHLOG dentro de `discord-bot/` para que sea un bot de verificación **“super OP”**:

1. **Nadie puede ver un perfil de `deathlog.lol` sin tener cuenta registrada.** Los perfiles ya están protegidos por el muro de registro de la web; el bot debe reforzar ese modelo.
2. **Cada cuenta debe vincular Discord y estar dentro del servidor oficial** para que su perfil se active.
3. El bot debe **verificar automáticamente** al usuario, asignar roles, sincronizar badges, presencia, Spotify, boosts y membresía en tiempo real.
4. Debe ser **seguro, observable, idempotente y resistente a altos/raids**, sin romper los endpoints existentes.
5. Debe integrarse con la web mediante los endpoints `/api/bot/*` ya existentes (Bearer secret) y, si hace falta, proponer endpoints nuevos **sin debilitar la seguridad**.

Antes de escribir una sola línea:
- Lee `discord-bot/README.md`, `discord-bot/src/index.js`, `discord-bot/src/services/apiClient.js`, `discord-bot/src/services/presenceMapper.js`, `discord-bot/src/utils/config.js`, `discord-bot/.env.example`.
- Lee en la web `src/app/api/bot/verify-discord/route.ts`, `src/app/api/bot/presence-sync/route.ts`, `src/lib/discord-oauth.ts`, `src/lib/member-store.ts` (funciones `createDiscordLinkCode`, `verifyDiscordLinkCodeByBot`, `linkMemberDiscordOAuth`, `getPublishedMemberBySlug`) y `src/app/api/discord/callback/route.ts`.
- Respeta el estilo actual: JavaScript ESM, discord.js v14, sin TypeScript en el bot salvo que el repo ya lo use. No migres toolchains sin necesidad.

## 1. Contexto real del producto

- Web: Next.js 15 (App Router), PostgreSQL, deploy en Vercel. Los perfiles viven en `deathlog.lol/<slug>`.
- Un perfil solo se muestra si:
  - El visitante tiene sesión de miembro (`deathlog_member_session`), y
  - El dueño del perfil tiene `discord_verified = TRUE`, y
  - El dueño está dentro del guild oficial (`discord_presence_cache.is_in_guild = TRUE` o `member_accounts.discord_in_guild = TRUE`).
- Si el dueño no está verificado o se sale del servidor, su perfil muestra la pantalla “is inactive”.
- El bot actual ya sincroniza presencia, boosts y badges, y ya existe el comando `/verify` en el endpoint web, pero **la experiencia, la verificación y la automatización deben elevarse a nivel producción**.

## 2. Flujo de verificación end-to-end (obligatorio)

Diseña e implementa este flujo exacto:

1. El usuario se registra en `https://deathlog.lol/register`.
2. En `https://deathlog.lol/settings` puede:
   - **Conectar Discord con OAuth** (flujo `guilds.join`, ya existe), o
   - **Generar un código de vinculación** `DL-XXXXXX` válido por 10 minutos y de un solo uso.
3. El usuario entra al servidor oficial de Discord.
4. En el canal `#verify` (o el configurado) ejecuta `/verify codigo:DL-XXXXXX` o pulsa el botón **“Verificar mi cuenta”** del panel persistente.
5. El bot:
   - Valida que el comando se ejecute **solo dentro del guild oficial**.
   - Valida que el usuario no sea bot, que su cuenta tenga una antigüedad mínima configurable (`MIN_ACCOUNT_AGE_DAYS`, por defecto 7), que no esté en lista negra y que no esté ya vinculado a otra cuenta DEATHLOG.
   - Llama a `POST /api/bot/verify-discord` con `{ code, discordUserId }` y `Authorization: Bearer <DISCORD_BOT_API_SECRET>`.
   - Según la respuesta, asigna el rol **Verified** y los roles de badge que correspondan.
   - Responde de forma **efímera** con el resultado y el enlace al perfil: `https://deathlog.lol/<profileSlug>`.
6. La web activa el perfil automáticamente; el bot no necesita que el usuario vuelva a la web.
7. Si el usuario sale del servidor (`guildMemberRemove`), el bot avisa a la web para desactivar el perfil y quitar roles.
8. Si vuelve a entrar (`guildMemberAdd`), el bot reactiva la membresía y vuelve a sincronizar.

**Importante:** el código de vinculación debe estar atado a la cuenta web que lo generó. Un tercero no puede usar el código de otra persona. El endpoint web ya lo valida; el bot solo transporta el `discordUserId` autenticado por Discord.

## 3. Comandos y experiencia de usuario

Implementa como mínimo:

| Comando | Quién | Comportamiento |
|---|---|---|
| `/verify <codigo>` | Todos | Verifica el código, vincula la cuenta y asigna roles. Respuesta efímera con perfil y próximos pasos. |
| `/status` | Todos | Muestra si el usuario está vinculado, si está en el guild, si es booster y su URL de perfil. |
| `/profile` | Todos | Devuelve el enlace `deathlog.lol/<slug>` si está verificado; si no, explica cómo verificarse. |
| `/link` | Todos | Explica cómo obtener el código en la web y abre el panel de verificación. |
| `/help` | Todos | Guía corta con botones: “Crear cuenta”, “Abrir ajustes”, “Unirme al servidor”. |
| `/badges` | Todos | Lista sus badges oficiales y cómo desbloquearlas (early, developer, donor, booster, verified, recruiter). |
| `/sync` | Todos | Fuerza la sincronización de presencia/roles del usuario. |
| `/panel` | Staff | Publica el panel persistente de verificación en el canal actual (solo admins). |
| `/lookup <usuario>` | Staff | Consulta el estado de vinculación de un usuario de Discord sin exponer datos sensibles. |
| `/verify-reset <usuario>` | Staff | Desvincula una cuenta (con confirmación y auditoría). |
| `/raidmode <on/off>` | Staff | Activa/desactiva el modo anti-raid. |

### Panel persistente de verificación

Publica un mensaje con embed y botones:

- **“Verificar mi cuenta”** → abre un modal para pegar el código `DL-XXXXXX`.
- **“Obtener mi código”** → enlace a `https://deathlog.lol/settings`.
- **“Crear cuenta”** → enlace a `https://deathlog.lol/register`.
- **“Estado”** → ejecuta la lógica de `/status`.

El panel debe ser **persistente** (usa `customId` estables y maneja `interaction.isButton()` / `isModalSubmit()`), sobrevivir reinicios y no duplicarse.

## 4. Reglas de verificación y anti-abuso

Implementa una capa de seguridad configurable por variables de entorno:

- `MIN_ACCOUNT_AGE_DAYS` (por defecto `7`): rechaza cuentas de Discord demasiado nuevas.
- `MIN_GUILD_AGE_MINUTES` (por defecto `10`): evita entrar y verificar al instante.
- `VERIFY_COOLDOWN_SECONDS` (por defecto `30`): cooldown por usuario.
- `MAX_VERIFY_ATTEMPTS_PER_HOUR` (por defecto `5`): límite de intentos por usuario y por IP no disponible (Discord no expone IP; usa user ID + guild).
- `RAID_MODE` (`on/off`): si está activo:
  - Expulsa o pone en cuarentena cuentas con menos de `RAID_MIN_ACCOUNT_AGE_DAYS` (por defecto `14`) que entren en ráfaga.
  - Detecta más de `RAID_JOIN_THRESHOLD` ingresos en `RAID_WINDOW_SECONDS` y activa alerta al canal staff.
  - Registra cada acción en el canal de auditoría.
- **Anti-alt heuristics** (no bloqueo ciego, solo puntuación/alerta):
  - Avatar por defecto de Discord.
  - Nombre sospechoso o patrón de nombres similares.
  - Cuenta creada hace pocos días.
  - Ingresos agrupados en el tiempo.
  - Mismo código de vinculación usado desde varias cuentas (la web ya lo impide; el bot debe reportarlo).
- **Lista negra** local/remota (`BLACKLISTED_DISCORD_IDS`) y comando staff para gestionarla.
- **Nunca** banear/kickear automáticamente sin una regla explícita y sin dejar auditoría. En modo raid, usa timeout/cuarentena antes de expulsar.
- Todos los rechazos deben explicar el motivo de forma clara y efímera, sin filtrar información sensible.

## 5. Roles y badges

- Mapea roles por **ID configurado** y, como fallback, por **nombre** (ya existe `presenceMapper.js`).
- Badges oficiales de la web: `early`, `developer`, `donor`, `booster`, `verified`, `recruiter`.
- El bot debe:
  - Asignar `Verified` al completar la verificación.
  - Sincronizar `booster` cuando el usuario empieza/deja de boostear.
  - Sincronizar `developer`, `donor` y `verified` desde roles del guild.
  - **Nunca revocar** badges ganadas en la base de datos (`early`, `recruiter`) por el simple hecho de quitar un rol.
  - Respetar la jerarquía de roles: si el bot no puede gestionar un rol, loguear y continuar sin romper el flujo.
  - Evitar bucles: si el bot cambia roles y eso dispara `guildMemberUpdate`, usa una marca/idempotencia para no re-sincronizar infinitamente.

## 6. Sincronización en tiempo real con la web

Mantén y mejora los endpoints existentes:

### `POST /api/bot/verify-discord`
```http
Authorization: Bearer <DISCORD_BOT_API_SECRET>
Content-Type: application/json

{ "code": "DL-ABC123", "discordUserId": "123456789012345678" }
```
Respuesta exitosa:
```json
{ "ok": true, "uid": 42, "username": "user", "profileSlug": "user", "officialBadges": ["verified"] }
```

### `POST /api/bot/presence-sync`
```http
Authorization: Bearer <DISCORD_BOT_API_SECRET>
Content-Type: application/json

{
  "items": [
    {
      "discordUserId": "123456789012345678",
      "isInGuild": true,
      "isBoosting": false,
      "roleBadges": ["verified"],
      "presence": { "ok": true, "status": "online", "spotify": null, "activity": null }
    }
  ]
}
```

Requisitos:
- Enviar en lotes de máximo 50 (el servidor corta en 100).
- Reintentos con backoff exponencial y jitter para `429`, `5xx` y errores de red.
- Respetar `Retry-After`.
- No bloquear el event loop: usa colas/`p-limit` o un pequeño worker interno.
- En el arranque, hacer un **full sync** del guild con `members.fetch({ withPresences: true })`.
- En `presenceUpdate`, enviar solo si cambió algo relevante (status, actividad, Spotify, avatar, custom status).
- En `guildMemberAdd`, `guildMemberUpdate` y `guildMemberRemove`, sincronizar membresía y roles.
- Si la web responde `401/503`, loguear y reintentar; nunca crashear el bot.

Si necesitas endpoints nuevos en la web (por ejemplo, auditoría o consulta de estado), propón el contrato y impleméntalo con el mismo patrón de seguridad Bearer + `timingSafeStringEqual`, rate limit y `Cache-Control: no-store`. No expongas datos de miembros sin autenticación.

## 7. Seguridad

- El secreto `DISCORD_BOT_API_SECRET` debe tener **mínimo 32 caracteres**; falla el arranque si falta o es corto.
- Nunca loguees tokens, códigos de vinculación completos ni secretos. En logs, enmascara (`DL-AB****`).
- Valida el `guildId` en **todos** los eventos y comandos; ignora DMs y otros guilds.
- Ignora bots en todos los flujos.
- Verifica permisos del bot antes de intentar gestionar roles; si faltan, muestra un error claro al staff.
- Usa `ephemeral: true` en todas las respuestas de verificación.
- Añade rate limiting local por usuario para comandos y botones.
- Protege contra doble clic / doble submit con `deferReply`/`deferUpdate` e idempotencia.
- No confíes en el `discordUserId` que venga de un formulario; solo usa `interaction.user.id`.
- Maneja `SIGINT`/`SIGTERM` con cierre limpio y health check.
- Si usas webhooks HTTP para la web, firma con HMAC o usa Bearer; nunca ambos sin verificar.

## 8. Persistencia y estado

- La fuente de verdad es PostgreSQL de la web. El bot debe ser lo más stateless posible.
- Para cooldowns, raid mode y ventanas de ingresos, puedes usar memoria local con TTL; si el bot se reinicia, se resetea (aceptable) o persiste en un archivo JSON/SQLite si el despliegue lo permite.
- No guardes datos personales innecesarios.
- Si añades una tabla, crea migración idempotente (`CREATE TABLE IF NOT EXISTS`) y documéntala. No rompas `db.ts` existente.

## 9. Observabilidad y operación

- Logs estructurados en JSON con: `level`, `event`, `guildId`, `discordUserId` (hasheado o parcial), `latencyMs`, `error`.
- Health check `GET /health` con:
  - `ok`, `ready`, `wsPingMs`, `guildId`, `syncedMembersCount`, `lastSyncAt`, `uptimeSec`, `raidMode`.
- Opcional: endpoint `/metrics` compatible con Prometheus (contadores de verificaciones, fallos, latencia de API).
- Alertas al canal staff para: raid mode activado, fallo de sincronización repetido, permisos faltantes, errores 401/403 de la API.
- Reconexión automática de Discord y reintentos de la API.
- No uses `process.exit(0)` en medio de una operación; espera a que termine el shutdown.

## 10. Despliegue

- Mantén el `Dockerfile` y el health server.
- Variables de entorno mínimas (actualiza `.env.example`):
  - `DISCORD_BOT_TOKEN`
  - `DISCORD_CLIENT_ID`
  - `DISCORD_GUILD_ID`
  - `DEATHLOG_API_URL=https://deathlog.lol`
  - `DISCORD_BOT_API_SECRET`
  - `HEALTH_PORT=8080`
  - `VERIFY_CHANNEL_ID`
  - `AUDIT_CHANNEL_ID`
  - `STAFF_ROLE_ID`
  - `MIN_ACCOUNT_AGE_DAYS=7`
  - `MIN_GUILD_AGE_MINUTES=10`
  - `VERIFY_COOLDOWN_SECONDS=30`
  - `MAX_VERIFY_ATTEMPTS_PER_HOUR=5`
  - `RAID_MODE=off`
  - `RAID_JOIN_THRESHOLD=15`
  - `RAID_WINDOW_SECONDS=120`
  - `RAID_MIN_ACCOUNT_AGE_DAYS=14`
  - `BLACKLISTED_DISCORD_IDS=`
  - `ROLE_EARLY`, `ROLE_DEVELOPER`, `ROLE_DONOR`, `ROLE_BOOSTER`, `ROLE_VERIFIED`, `ROLE_RECRUITER`
- Documenta permisos del bot: `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`, `Manage Roles`, `Create Instant Invite`, `Moderate Members` (solo si raid mode lo requiere).
- Intents obligatorios: `Guilds`, `GuildMembers`, `GuildPresences`, `GuildModeration` (si aplica).
- No ejecutes el bot en Vercel serverless: necesita WebSocket persistente.

## 11. Tests

Añade tests con `node:test`/`vitest` (lo que ya use el repo) y mocks de Discord/HTTP:

1. `presenceMapper` produce el payload correcto para online, idle, dnd, offline, Spotify y actividad.
2. `buildPresenceItem(..., isInGuild=false)` desactiva `ok` y limpia roles.
3. El cliente API reintenta `429`, `5xx` y errores de red con backoff.
4. `/verify` rechaza: código vacío, código inválido, usuario bot, guild incorrecto, cuenta demasiado nueva, cooldown, usuario ya vinculado.
5. `/verify` exitoso llama al endpoint con el `interaction.user.id` correcto y responde efímero.
6. `guildMemberAdd` dispara sync de membresía; `guildMemberRemove` desactiva.
7. `guildMemberUpdate` no entra en bucle al cambiar roles.
8. El health check responde `200` solo cuando el bot está listo.
9. Los secretos faltantes/cortos impiden el arranque.
10. Sanitización de `next` en la web (si tocas auth) no permite open redirects.

Ejecuta `npm test` (o el comando existente) y deja todo en verde. Añade un script `test` si no existe.

## 12. Criterios de aceptación

- [ ] Un usuario nuevo se registra, genera código, ejecuta `/verify` y su perfil queda activo sin intervención manual.
- [ ] Un usuario sin cuenta o sin Discord vinculado **no puede ver perfiles** (la web ya lo bloquea; el bot no debe saltarse ese muro).
- [ ] Al salir del guild, el perfil se desactiva en menos de 30 segundos.
- [ ] Al volver a entrar, el perfil se reactiva automáticamente.
- [ ] Los badges `early`, `developer`, `donor`, `booster`, `verified`, `recruiter` se sincronizan correctamente y no se revocan por error.
- [ ] El bot sobrevive reinicios, 429, 5xx y caídas temporales de la web.
- [ ] No hay bucles de `guildMemberUpdate`.
- [ ] Todos los comandos responden en español o inglés consistente con la web, de forma efímera cuando corresponde.
- [ ] `npm test` y `npm run typecheck` (en la raíz) pasan.
- [ ] README actualizado con setup, permisos, variables y despliegue.
- [ ] `.env.example` actualizado.
- [ ] Logs sin secretos ni tokens.

## 13. Entregables

1. Código del bot completo en `discord-bot/src/` (comandos, eventos, servicios, utilidades).
2. Panel persistente de verificación.
3. Tests nuevos y script de test.
4. `discord-bot/README.md` actualizado.
5. `discord-bot/.env.example` actualizado.
6. Si haces cambios en la web: endpoints nuevos con Bearer, rate limit, `no-store`, tests y documentación.
7. Un resumen final con:
   - Archivos tocados.
   - Cómo ejecutar y desplegar.
   - Variables que el usuario debe rellenar.
   - Riesgos o decisiones pendientes.

## 14. Restricciones

- **No** debilites el muro de registro de perfiles ni el gate de admin (`ADMIN_GATE_SLUG`, `ADMIN_ACCESS_KEY`).
- **No** expongas el `DISCORD_BOT_TOKEN` ni el `DISCORD_BOT_API_SECRET` en logs, respuestas o código cliente.
- **No** elimines ni renombres endpoints existentes sin mantener compatibilidad.
- **No** toques datos de producción ni ejecutes migraciones destructivas.
- **No** añadas dependencias pesadas sin justificarlo.
- Mantén el estilo del repo y no reformatees archivos que no necesites.

## 15. Orden de trabajo recomendado

1. Auditoría del estado actual y lista de gaps.
2. Configuración/validación de env y cliente API robusto.
3. Comando `/verify` + modal + panel persistente.
4. Verificación con reglas anti-abuso y roles.
5. Eventos de guild y sincronización completa.
6. Anti-raid, auditoría y alertas.
7. Tests, README y `.env.example`.
8. Verificación final con `npm test`, `npm run typecheck` y una prueba manual en un guild de staging.

Empieza inspeccionando el repo y devolviendo un plan corto de archivos a tocar. Después implementa sin pedir confirmación para cambios locales no destructivos.
