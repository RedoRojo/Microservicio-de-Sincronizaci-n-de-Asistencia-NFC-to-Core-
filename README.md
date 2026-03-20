# Microservicio de Sincronización de Asistencia (NFC-to-Core)

Este proyecto es un MVP desarrollado en **NestJS** con **TypeScript** y **SQLite** (a través de TypeORM). Su objetivo es procesar las lecturas "crudas" de dispositivos NFC, aplicar reglas de negocio de asistencia (idempotencia, cálculo de sesión y cierres forzosos) y preparar la información estructurada para el ERP de Nómina.

## Cómo ejecutar el proyecto

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Iniciar el servidor en modo desarrollo:
   ```bash
   npm run start:dev
   ```
3. El servidor estará escuchando en `http://localhost:3000`. La base de datos SQLite (`attendance.sqlite`) se generará automáticamente en la raíz del proyecto al iniciar.
4. El microservicio esta en el endpoint: `POST /attendance`



## Esquema de Base de Datos y Aislamiento

Para garantizar que el proceso de marcado sea instantáneo y aislar nuestro dominio del ERP principal, se diseñaron dos tablas principales:

* **`raw_logs` (Logs Crudos):** Almacena absolutamente todas las peticiones entrantes. Actúa como log de auditoría. Incluye un flag `is_duplicate` para registrar rebotes técnicos (debouncing) sin afectar la lógica de negocio.
* **`processed_shifts` (Jornadas Procesadas):** Consolida los eventos en sesiones lógicas. Rastrea el `check_in_time`, `check_out_time` y el estado del turno (`OPEN`, `COMPLETED`, `INCOMPLETE`).

---

## Respuestas a Decisiones Arquitectónicas

### 1. Manejo de Zonas Horarias

Para evitar problemas de consistencia, el servidor **opera exclusivamente en UTC**. 

* **Almacenamiento:** Todas las fechas y horas se procesan y persisten en la base de datos como UTC absoluto (estándar ISO 8601).
* **Responsabilidad del Cliente:** Si el lector NFC envía el *timestamp*, debe enviarlo con su zona horaria explícita (ej. `-06:00` para México) o ya convertido a `Z` (UTC). El microservicio lo normaliza a UTC.
* **Presentación:** La conversión a la hora local es un problema de presentación. Se delega al Frontend o al sistema ERP al momento de visualizar o generar reportes.

### 2. Estrategia de Comunicación con el ERP

Para notificar al ERP que una jornada se completó, la estrategia elegida es la **Mensajería (Event-Driven Architecture usando un Message Broker como RabbitMQ o AWS SQS)**.

* **¿Por qué no API Polling?** Obligaría al ERP a hacer consultas constantes (desperdiciando recursos).
* **¿Por qué no Webhooks directos?** Si el ERP está caído o es muy lento, nuestro microservicio tendría que manejar reintentos complejos o quedarse bloqueado esperando respuesta, haciendo que el marcado debe ser instantáneo.
* **La solución: mensajería:** Cuando un turno pasa a estado `COMPLETED` o `INCOMPLETE`, el microservicio publica un evento ligero en la cola de mensajes y continúa su trabajo inmediatamente. El ERP, consumirá esos mensajes a su propio ritmo cuando tenga capacidad.