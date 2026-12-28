# Centro Paz (CPAZ) — Manual de Medición de Conversiones & Google Ads

Este documento establece la arquitectura, taxonomía de eventos y procedimiento técnico paso a paso para medir conversiones, optimizar pujas en **Google Ads Search** y registrar la atribución exacta de pacientes captados a través de `www.centropaz.cl`.

---

## 1. Arquitectura de Medición y Flujo de Datos

```
                                  [ Paciente en Google Search ]
                                                │
                                                ▼ (Clic en Anuncio / Búsqueda Orgánica)
                                  [ www.centropaz.cl (Web 2.0) ]
                                                │
          ┌─────────────────────────────────────┴─────────────────────────────────────┐
          │                                                                           │
          ▼ (Interacciones en Web)                                                    ▼ (Clic en WhatsApp o correo)
  [ Eventos de intención ]                                                     [ Evento Principal: generate_lead ]
  • schedule_cta (botón de agendar, sin salir del sitio)                       • lead_type: whatsapp | email
  • Sin motivo clínico, sin Isapre y sin texto del mensaje                     • Valor WhatsApp: $45.000 CLP
                                                                               • Destino: +56 9 6516 3893 / contacto.centropaz@gmail.com
          │                                                                           │
          └─────────────────────────────────────┬─────────────────────────────────────┘
                                                │
                                                ▼
                                    [ window.dataLayer / gtag ]
                                                │
                      ┌─────────────────────────┴─────────────────────────┐
                      │                                                   │
                      ▼                                                   ▼
         [ Google Analytics 4 (GA4) ]                           [ Google Ads Tag (AW-) ]
         • Eventos de sesión y engagement                       • Conversión Primaria: Clic WhatsApp
         • Audiencias de remarketing                            • Optimización Smart Bidding (Target CPA / Max Conversions)
```

---

## 2. Taxonomía de Eventos Técnicos (`assets/ga-events.js`)

Los clics se miden en el navegador y se envían a GA4 con `gtag()`. El evento no incluye el texto del enlace, la URL con el mensaje precargado, el motivo del orientador ni la Isapre.

### A. Conversión Principal (Macro-Conversión)

| Nombre del Evento | Parámetros Enviados | Criterio de Activación | Rol en Google Ads |
| :--- | :--- | :--- | :--- |
| `generate_lead` | `lead_type: "whatsapp"`<br>`cta_id: nav \| banner \| float \| sticky \| footer \| inline`<br>`value: 45000`<br>`currency: "CLP"` | Clic en un enlace al WhatsApp de Centro Paz (`wa.me/56965163893`), incluidos los botones que `app.js` reescribe con `data-wa-action`. | **Acción Principal de Conversión** (Bidding). |
| `generate_lead` | `lead_type: "email"`<br>`cta_id` (misma ubicación) | Clic en `mailto:contacto.centropaz@gmail.com`. | Contacto secundario. No lleva valor monetario. |

### B. Intención de agendamiento

| Nombre del Evento | Parámetros Enviados | Criterio de Activación | Rol en Analítica |
| :--- | :--- | :--- | :--- |
| `schedule_cta` | `cta_id` | Clic en un enlace interno a `#orientador`, `#reservas` o `#contacto` (por ejemplo «Agendar consulta» en la política de privacidad). | Micro-conversión. No marcar como conversión de puja: el clic aún no abre WhatsApp ni correo. |

`cta_id` solo dice en qué zona de la página estaba el botón. No usa el nombre del motivo clínico (`ansiedad`, `depresion`, etc.).

El orientador y el simulador de reembolso siguen armando el mensaje de WhatsApp en el navegador. Ese texto lo envía la persona a WhatsApp si ella lo decide. No se manda a Google Analytics.

---

## 3. Configuración Paso a Paso en Plataformas de Google

### Paso 1: Etiqueta instalada

Propiedad GA4 `Centro Paz (centropaz.cl)` (`properties/571826162`), flujo `https://www.centropaz.cl`, ID `G-CDJNDTNRV1`.

El snippet está en el `<head>` de las páginas públicas del sitio (no en las plantillas de Instagram ni en los paneles internos de `tools/`):

```html
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-CDJNDTNRV1"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('set', 'allow_google_signals', false);
  gtag('set', 'allow_ad_personalization_signals', false);
  gtag('config', 'G-CDJNDTNRV1');
</script>
```

Señales de Google y personalización de anuncios quedan apagadas: el sitio es de atención clínica y la medición es de estadísticas agregadas, no de remarketing. No hay etiqueta de Google Ads (`AW-`) hasta que exista un ID de conversión propio.

---

### Paso 2: Marcar `generate_lead` como Conversión en Google Analytics 4 (GA4)

1. Ingresa a [analytics.google.com](https://analytics.google.com/).
2. Ve a **Administrador** (ícono de engranaje abajo a la izquierda) > **Visualización de datos** > **Eventos**.
3. En la lista de eventos, busca `generate_lead` (aparecerá tras el primer clic en la web, o puedes crearlo manualmente con el botón *Crear evento*).
4. Activa el interruptor **Marcar como conversión**.

---

### Paso 3: Vincular GA4 con Google Ads

1. En GA4, ve a **Administrador** > **Vinculaciones de productos** > **Vinculaciones de Google Ads**.
2. Haz clic en **Vincular** y selecciona tu cuenta de Google Ads (número de 10 dígitos).
3. Habilita el etiquetado automático (Auto-tagging). Deja desactivada la publicidad personalizada: esta propiedad no debe usarse para remarketing sobre temas de salud.

---

### Paso 4: Importar la Conversión en Google Ads

1. Ingresa a [ads.google.com](https://ads.google.com/).
2. Ve a **Objetivos** > **Conversiones** > **Resumen**.
3. Haz clic en **Nueva acción de conversión**.
4. Selecciona **Importar** > **Propiedades de Google Analytics (GA4)** > **Web**.
5. Selecciona el evento `generate_lead` y haz clic en **Importar y continuar**.
6. Configura la acción importada:
   - **Objetivo y optimización de la acción:** Contacto / Cliente potencial (Acción Principal para optimización de pujas).
   - **Valor:** Asignar $45.000 CLP (o el valor de arancel de sesión).
   - **Recuento:** *Una sola* (si un mismo usuario hace clic 3 veces en WhatsApp durante la misma sesión, se cuenta como 1 lead único).
   - **Ventana de conversión post-clic:** 30 días.
   - **Modelo de atribución:** Basado en datos (*Data-driven*).

---

### Paso 5: Verificación y QA (Control de Calidad)

1. Abre `https://www.centropaz.cl/?debug=true` en Google Chrome.
2. Abre la consola de desarrollo (`F12` o `Cmd + Option + J`).
3. Haz clic en el botón de WhatsApp del Hero, del Orientador o de la Calculadora de Isapre.
4. En la consola verás solo el tipo de clic y la zona del botón, sin texto del mensaje:
   ```
   [CPAZ Analytics] generate_lead whatsapp banner
   ```
5. En Google Analytics 4, ve a **Administrador** > **DebugView** para confirmar la recepción en vivo del evento.

---

## 4. Glosario Técnico

### 1. Google Tag Manager (GTM)
* **¿Qué es?** Un sistema de gestión de etiquetas que permite desplegar, actualizar y gestionar fragmentos de código JavaScript (etiquetas de analítica, píxeles de conversión y scripts de seguimiento) desde una interfaz web sin requerir modificaciones continuas en el código fuente del servidor o repositorio.
* **¿Para qué lo usamos?** Para centralizar el envío de eventos de la web hacia múltiples plataformas (Google Ads, GA4, Meta) de forma modular, ordenada y sin alterar la lógica de negocio ni sobrecargar el tiempo de carga del sitio.

### 2. Google Analytics 4 (GA4)
* **¿Qué es?** La plataforma de medición y analítica web de Google basada íntegramente en un modelo de datos orientado a eventos y parámetros (a diferencia del antiguo Universal Analytics basado en sesiones e hits).
* **¿Para qué lo usamos?** Para entender el comportamiento y procedencia de los usuarios en `centropaz.cl`: qué canales traen más tráfico, qué artículos clínicos se leen por más tiempo, cómo interactúan con el orientador y cuántos visitantes terminan iniciando contacto en WhatsApp.

### 3. DataLayer (Capa de Datos)
* **¿Qué es?** Un objeto estructurado en memoria de JavaScript (`window.dataLayer = []`) que funciona como canal intermediario seguro entre la aplicación web y las herramientas de medición. Almacena pares clave-valor sobre el contexto del usuario y las acciones que ejecuta.
* **¿Para qué lo usamos?** Para desacoplar el diseño visual del tracking. Si modificamos un botón o cambiamos el texto, los eventos de conversión continúan disparándose de forma robusta y confiable a través del objeto `dataLayer`.

### 4. Smart Bidding (Pujas Inteligentes)
* **¿Qué es?** Un subconjunto de estrategias de puja automatizadas de Google Ads que utilizan algoritmos de aprendizaje automático (*machine learning*) para optimizar las ofertas en cada subasta individual en tiempo real (por ejemplo, *Maximizar conversiones* o *CPA objetivo*).
* **¿Para qué lo usamos?** Para que el algoritmo de Google Ads priorice mostrar los anuncios a personas que buscan psicólogo en Ñuñoa o TDAH y que poseen mayor probabilidad real de hacer clic en WhatsApp y agendar sesión, optimizando el presupuesto publicitario.

### 5. Conversiones Mejoradas (Enhanced Conversions)
* **¿Qué es?** Una función de Google Ads que complementa las etiquetas de conversión tradicionales capturando datos de primera parte generados por el usuario de forma encriptada (hashing unidireccional SHA-256) para recuperar conversiones que no pudieron medirse mediante cookies de terceros.
* **¿Para qué lo usamos?** Para proteger la exactitud de los informes de rendimiento ante bloqueadores de anuncios o restricciones de privacidad de navegadores como Safari (ITP).

---

## 5. Política de Privacidad & Criterio Ético en Salud Mental

1. **Privacidad Médica Rigurosa:** Ningún dato clínico sensible (motivo de consulta detallado, antecedentes de salud, diagnósticos previos) es enviado a Google ni a terceros.
2. **Eventos Agregados:** Los eventos de analítica solo registran categorías generales de interés (`adulto`, `infantil`, `isapre`) y el hecho técnico de hacer clic hacia WhatsApp.
3. **Conversación 100% Humana:** Al llegar a WhatsApp, el paciente entra en un canal privado de atención directa con la profesional **Valentina Castro Núñez**, resguardando el secreto profesional y la ética clínica.
