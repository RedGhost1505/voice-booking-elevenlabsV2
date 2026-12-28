# Plan: agente de voz para reservas

Un restaurante ficticio, Casa Naranjo, recibe reservas por voz. A un lado se habla con el agente; al otro, un calendario propio muestra cada reserva nueva, sin importar desde dónde se hizo.

**Idea central:** el agente conversa, pero Flask decide. Si no hay mesa, el agente no puede inventarla.

## Stack
| Parte | Herramienta |
|---|---|
| Página | React, Vite, TypeScript, Tailwind |
| Voz | ElevenLabs Agents y su SDK de React |
| API | Python, Flask, Pydantic |
| Datos | PostgreSQL, SQLAlchemy, Alembic |
| Calidad | pytest, Ruff, ESLint, GitHub Actions |
| Publicación | Docker en Render |

## Reglas del restaurante
- Lunes a domingo, de 8:00 a 18:00, hora del centro de México.
- 10 mesas: cuatro de 2, cuatro de 4 y dos de 6.
- Cada reserva dura 90 minutos; la última empieza a las 16:30.
- Inicio cada 15 minutos, máximo 6 personas y 60 días de anticipación.
- Se asigna la mesa libre más chica donde quepan.

Se cambian en `backend/app/rules.py`. Las mesas están en la migración `0001_initial.py`. Si cambias una regla, actualiza también el prompt.

## Decisiones para explicar en la entrevista
1. **Sin reservas dobles.** La regla vive en PostgreSQL (`no_double_booking`), no solo en Python. Si dos personas piden la misma mesa a la vez, la base rechaza una y Flask prueba con la siguiente.
2. **Repetir no duplica.** Si el agente manda dos veces la misma reserva, recibe la que ya existe.
3. **El calendario es público y no muestra datos personales.** Solo mesa, hora y número de personas.
4. **La clave de ElevenLabs nunca llega al navegador.** Flask pide una URL temporal por llamada.
5. **Límite de llamadas** por visitante y por día, para no agotar los minutos.
6. **El calendario consulta cada 3 segundos.** Es más simple que WebSockets y alcanza para una demo.

## Etapas
- [x] **1. Reservas:** consultar, crear, reglas y pruebas.
- [x] **2. Página:** calendario en vivo y panel de voz.
- [ ] **3. Publicar en Render.**
- [ ] **4. Configurar el agente** con `docs/AGENTE.md` y probar llamadas reales.
- [ ] **5. Presentación:** video de 1 a 2 minutos y capturas en el README. **Aquí ya puedes aplicar.**
- [ ] **6. Resumen de cada llamada:** webhook posterior con firma verificada.
- [ ] **7. Cambiar y cancelar** con el código.
- [ ] **8. Teléfono con Twilio** (opcional, puede costar).

## Límites conocidos
- En el plan gratis, Render duerme la app tras 15 minutos sin visitas y tarda cerca de un minuto en despertar. Ábrela antes de enseñarla.
- La base gratis de Render caduca a los 30 días. Créala cuando vayas a aplicar, o usa otra base PostgreSQL cambiando `DATABASE_URL`.
- Los datos de prueba no se borran solos.

## Reglas para quien programe aquí (personas o IA)
- Las reglas de negocio van en `rules.py` y `service.py`, nunca en el prompt ni en React.
- Todo cambio en reservas lleva una prueba.
- Nada de datos personales en `/api/calendar`.
- Ninguna clave en el código ni en el historial de Git.
