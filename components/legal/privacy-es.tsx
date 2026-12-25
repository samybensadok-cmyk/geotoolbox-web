// Native Spanish (Spain) privacy policy body for /es/privacy. Mirrors components/legal/privacy-content.tsx
// (EN, last updated 2026-11-19) section for section; the note at the top states the EN version prevails.
export function PrivacyEs() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Política de privacidad</h1>
      <p className="mt-2 text-sm text-gray-600">Última actualización: 25 de diciembre de 2026</p>
      <p className="mt-2 text-xs text-gray-500">
        Esta traducción se facilita únicamente a título informativo. En caso de divergencia, prevalece la{" "}
        <a href="/privacy" className="underline">versión en inglés</a>.
      </p>

      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-gray-600">
        <section>
          <h2 className="text-lg font-semibold text-gray-900">1. Datos que recopilamos</h2>
          <p className="mt-2">
            Cuando el usuario inicia sesión con Google, recibimos de su cuenta de Google su <strong>nombre</strong>, su <strong>dirección de correo electrónico</strong>, su <strong>foto de perfil</strong>, si Google ha verificado esa dirección y el identificador único de su cuenta de Google. Guardamos el identificador y, en una cuenta nueva, también el nombre y la dirección de correo electrónico, para reconocer la cuenta; la foto de perfil no se usa ni se guarda.
          </p>
          <p className="mt-3">
            Si el usuario conecta Google Search Console, accedemos a su lista de propiedades de GSC y a sus <strong>datos de rendimiento en la búsqueda</strong> (consultas, clics, impresiones, CTR, posición media, país, dispositivo, página, fecha, aspecto en los resultados de búsqueda y rendimiento en Google Discover) de los sitios que autorice, con el alcance <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">https://www.googleapis.com/auth/webmasters.readonly</code>.
          </p>
          <p className="mt-3">
            Si el usuario conecta Google Analytics 4, accedemos a su lista de propiedades de GA4 y a sus <strong>métricas de tráfico</strong> (sesiones, usuarios, usuarios nuevos y recurrentes, sesiones con interacción, tasa de interacción, duración media de la sesión, páginas y pantallas vistas por sesión, eventos clave/conversiones, ingresos, fecha, páginas de destino, fuentes de tráfico, campañas, términos de campaña y contenido de anuncio, grupos de canales predeterminados, país, dispositivo) con el alcance <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">https://www.googleapis.com/auth/analytics.readonly</code>. Utilizamos estos datos para identificar el tráfico procedente de motores de búsqueda y asistentes con IA (ChatGPT, Gemini, Claude, Perplexity, Copilot, Grok, DeepSeek y otros). Para los informes por página y de conversión, también podemos leer los nombres de eventos, las rutas y los títulos de página, los nombres de host, y la fuente y el medio por los que los visitantes llegaron por primera vez al sitio del usuario.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">2. Cómo utilizamos los datos</h2>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Para autenticar al usuario y mostrar la información de su cuenta</li>
            <li>Para mostrar sus datos de Google Search Console y Google Analytics 4 en el panel de GEO Toolbox</li>
            <li>Para cruzar, en la pestaña Analytics de la aplicación, las cifras de Search Console y Google Analytics 4 de las páginas del usuario con datos de GEO Toolbox (sus citas del Tracker y sus puntuaciones de citabilidad, y el último análisis público de Agent Readiness de su dominio); este cruce se hace en nuestros servidores y no se envía nada a terceros</li>
            <li>Para ejecutar las funciones de IA que inicia el propio usuario: agrupar sus consultas de búsqueda, redactar briefs de contenido y proponer un prompt del Tracker a partir de una búsqueda que el usuario decida seguir (véase más abajo)</li>
            <li>Para enviarle por correo electrónico un resumen semanal de sus resultados, incluidos los clics, las impresiones y las páginas principales de Search Console de los últimos 7 días</li>
            <li>Para generar informes de visibilidad en IA de sus dominios</li>
            <li>Para enviarle ocasionalmente correos electrónicos sobre las funciones y ofertas de GEO Toolbox (véase más abajo; el usuario puede darse de baja en cualquier momento)</li>
          </ul>
          <p className="mt-3">
            <strong>Los datos de Search Console y de Google Analytics se usan únicamente para prestar las funciones indicadas arriba (el panel y las herramientas de la aplicación, las funciones de IA que inicia el usuario y su resumen semanal), nunca para correos sobre el producto y las ofertas, publicidad, decisiones de crédito ni venta a intermediarios de datos.</strong> No utilizamos los datos de usuario de Google para desarrollar, mejorar ni entrenar modelos generalizados de inteligencia artificial o de aprendizaje automático. No transferimos datos de usuario de Google a terceros, salvo cuando sea necesario para prestar o mejorar el Servicio o cuando lo exija la ley. Nuestro tratamiento de los datos de usuario de Google se ajusta a la <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-accent-700 underline hover:text-accent-800">Google API Services User Data Policy</a>, incluidos sus requisitos de uso limitado (Limited Use).
          </p>
          <p className="mt-3">
            <strong>Funciones de IA que usan datos de Search Console.</strong> Tres funciones que inicia el propio usuario envían datos de Search Console a nuestro proveedor de IA, Anthropic (API de Claude), para generar el resultado solicitado: &laquo;Refine with AI&raquo; en el informe Clusters envía las consultas de búsqueda del usuario para agruparlas, un brief de contenido para una de sus páginas incluye las métricas de Search Console de esa página (posición, clics, impresiones, su evolución y hasta 10 consultas de búsqueda relacionadas), y &laquo;+ Track&raquo; envía la búsqueda que el usuario ha elegido para proponer a partir de ella un prompt para el Tracker (véase &laquo;Seguimiento de una búsqueda de Search Console&raquo; más abajo). El resultado se muestra en la cuenta del usuario, y el propio usuario puede compartir un brief de contenido, mediante su enlace privado o enviándolo por correo electrónico a la dirección que indique; su texto generado puede incluir métricas o consultas de Search Console de esa página, y se guarda junto con sus demás análisis. Anthropic trata estos datos por cuenta nuestra, y sus condiciones comerciales no le permiten usarlos para entrenar modelos. Los datos de Google Analytics 4 nunca se envían a un proveedor de IA.
          </p>
          <p className="mt-3">
            <strong>Etiquetas de intención de búsqueda.</strong> Cuando se carga el informe Keywords, el texto de las consultas de Search Console del usuario con al menos 10 impresiones se envía a DataForSEO, que devuelve una etiqueta de intención de búsqueda para cada consulta. Solo se envía el texto de las consultas, sin los datos de la cuenta del usuario.
          </p>
          <p className="mt-3">
            <strong>Seguimiento de una búsqueda de Search Console.</strong> En el informe Questions (&laquo;+ Track&raquo;) y en el informe Quick Wins (&laquo;+ Tracker&raquo;), el usuario puede añadir una búsqueda a su AI Visibility Tracker. El texto de esa única búsqueda se envía a Anthropic, junto con el nombre y el dominio de la marca del usuario para que la propuesta no mencione su propia marca, y Anthropic propone un prompt redactado a partir de esa búsqueda; no se envían clics, impresiones, posiciones ni páginas. El usuario revisa el prompt y puede modificarlo antes de añadirlo. Una vez añadido, pasa a ser uno de sus prompts en seguimiento y, como cualquier prompt que añada el propio usuario, su texto se envía en cada ejecución del Tracker a los motores de respuesta de IA y a los proveedores de datos que utiliza el Tracker (véase la sección 4). Guardamos la búsqueda de origen junto con ese prompt, para que la vista Questions pueda marcarla como en seguimiento.
          </p>
          <p className="mt-3">
            <strong>Correos electrónicos sobre el producto y las ofertas.</strong> Si el usuario ha creado una cuenta o ha realizado un escaneo gratuito, podemos enviarle ocasionalmente correos electrónicos sobre las funciones y ofertas de GEO Toolbox, sobre la base de nuestro interés legítimo en informar a los usuarios existentes de un servicio similar. Para ello solo utilizamos su dirección de correo electrónico y su nombre, nunca sus datos de Search Console o de Analytics. Cada uno de estos correos incluye un enlace para darse de baja con un solo clic, y el usuario puede oponerse en cualquier momento respondiendo al correo o escribiendo a <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">3. Almacenamiento y conservación de los datos</h2>
          <p className="mt-2">
            <strong>Salvo lo indicado en la lista siguiente, no almacenamos en nuestros servidores los datos sin procesar de Google Search Console ni de Google Analytics 4 del usuario.</strong>{" "}Las respuestas de la API de Search Console se guardan en caché en el localStorage del navegador del usuario durante un máximo de 6 horas; las copias caducadas se eliminan la próxima vez que el usuario abre la aplicación y, al borrar el almacenamiento del navegador, se eliminan de inmediato.
          </p>
          <p className="mt-3">
            El almacenamiento en el servidor se limita a:
          </p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Los tokens OAuth del usuario (de acceso y de actualización), cifrados en reposo, guardados con cada propiedad de Search Console conectada y conservados hasta que el usuario desconecte esa propiedad (Google Analytics usa la misma conexión de Google: desconectar solo Google Analytics elimina el vínculo con la propiedad y las copias de informes, pero no los tokens)</li>
            <li>Los identificadores de las propiedades de GSC y GA4 conectadas, que se eliminan cuando el usuario desconecta la integración</li>
            <li>Copias temporales de las respuestas de la API de GA4 y de los informes elaborados a partir de ellas (que pueden incluir los clics, las impresiones y las posiciones de Search Console de las páginas del usuario), guardadas en archivos en nuestro servidor de aplicaciones para que las páginas carguen rápido: cada copia se reutiliza durante entre 15 minutos y 6 horas. Las copias con más de 6 horas se eliminan automáticamente cada vez que se usan los informes de GA4, y todas las copias se eliminan cuando el usuario desconecta Google Analytics o Search Console.</li>
            <li>El texto de las consultas de búsqueda procedentes de Search Console, con una etiqueta de intención de búsqueda, en una caché que usamos para clasificar la intención de búsqueda. No está vinculado a la cuenta del usuario, y las entradas con más de 30 días se eliminan automáticamente cuando se ejecuta el informe Keywords.</li>
            <li>Las búsquedas de Search Console que el usuario ha añadido al Tracker con &laquo;+ Track&raquo; o &laquo;+ Tracker&raquo;, guardadas junto con el prompt del Tracker creado a partir de cada una para que la vista Questions pueda marcarlas como en seguimiento. Se conservan aunque el usuario desconecte Search Console o elimine el prompt o su marca, y se eliminan junto con la cuenta; el usuario puede pedirnos que las eliminemos en cualquier momento.</li>
            <li>Las cifras del resumen semanal por correo electrónico (incluidos los clics, las impresiones y las páginas principales de Search Console), que se eliminan junto con la cuenta</li>
            <li>Los registros de autenticación (intentos de inicio de sesión, cookies de sesión) — se eliminan automáticamente tras un máximo de 7 días de inactividad</li>
            <li>La caché de páginas descargadas (HTML renderizado que descargamos en nombre del usuario para analizarlo) — se conserva hasta 24 horas y después se sustituye en la siguiente descarga</li>
            <li>Los resultados de análisis que genera el usuario (informes de escaneo, resúmenes de dominio, comprobaciones de agent-readiness, briefs de contenido, análisis de citabilidad, escaneos de radar de competidores, transformaciones de exportación AI-ready, seguimiento de la visibilidad en IA) — <strong>se conservan indefinidamente</strong> para que el usuario y su equipo puedan comparar el rendimiento a lo largo del tiempo. El plan contratado determina qué parte de ese historial se muestra en el panel: los planes inferiores muestran un periodo limitado del historial de escaneos (por ejemplo, 180 días en <strong>Starter</strong>), mientras que los superiores muestran el historial completo. Los datos más antiguos que quedan fuera del periodo del plan no se muestran, pero nunca se modifican ni se eliminan mientras la cuenta esté activa.</li>
            <li>Los registros internos de costes y de auditoría para la supervisión de nuestra propia infraestructura, que no contienen datos personales más allá de un ID de cuenta seudonimizado</li>
            <li>La telemetría de errores (anonimizada, sin datos personales) durante un máximo de 90 días</li>
            <li>Los registros de facturación y contractuales &mdash; la aceptación por parte del usuario de los <a href="/terms" className="text-accent-700 underline hover:text-accent-800">Términos del servicio</a> (versión, fecha y hora, dirección IP, plan y precio indicados en el momento del pago), los identificadores de cliente y de suscripción de Stripe, y las copias de las comunicaciones de facturación que le enviamos (confirmación del periodo de prueba, recordatorios, confirmaciones de cancelación). Se conservan durante la vigencia de la cuenta más 5 años (plazo de prescripción de las acciones contractuales); las facturas se conservan 10 años, conforme exige la legislación mercantil francesa. Estos registros se utilizan para responder a consultas de facturación y a reclamaciones relacionadas con pagos.</li>
          </ul>
          <p className="mt-3">
            <strong>Cómo protegemos los datos de Google.</strong> Nuestro sitio web y nuestra aplicación solo se sirven por HTTPS, y nuestro servidor se conecta a nuestra base de datos mediante TLS. Los tokens OAuth se cifran con AES-256-GCM antes de almacenarse, solo se descifran en nuestro servidor y nunca se envían al navegador del usuario. Nuestro proveedor de base de datos (Neon) cifra los datos almacenados con AES-256. Los archivos temporales de GA4 se guardan fuera de la carpeta que sirve nuestro servidor web.
          </p>
          <p className="mt-3">
            <strong>Derecho de supresión.</strong> El usuario puede eliminar sus datos en cualquier momento eliminando su cuenta o escribiendo a{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>. Tramitamos la eliminación completa de la cuenta en un plazo de 14 días. La eliminación de la cuenta borra todo lo vinculado a ella, salvo los registros de facturación y contractuales descritos arriba; la caché de intención de búsqueda (no vinculada a ninguna cuenta) y los archivos temporales de GA4 siguen las reglas de eliminación descritas arriba. Al retirar una marca seguida del panel, esta se elimina de inmediato de forma lógica (soft delete), junto con su lista de seguimiento.
          </p>
        </section>

        <section>
          <h2 id="subprocessors" className="scroll-mt-24 text-lg font-semibold text-gray-900">4. Comunicación de datos a terceros</h2>
          <p className="mt-2">
            No vendemos, alquilamos ni compartimos los datos personales del usuario con terceros con fines de marketing. Para prestar el Servicio recurrimos a los siguientes encargados del tratamiento:
          </p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Google OAuth: autenticación</li>
            <li>API de Google Search Console: datos de rendimiento en la búsqueda</li>
            <li>API de datos de Google Analytics: informes de tráfico procedente de IA y de tráfico por página</li>
            <li>Google Analytics 4: analítica de uso agregada de nuestro sitio web</li>
            <li>Microsoft Clarity: analítica de uso agregada de nuestro sitio web (mapas de calor y grabaciones de sesión con el texto sensible y los campos de entrada enmascarados)</li>
            <li>DataForSEO: etiquetas de intención de búsqueda para las consultas de Search Console del informe Keywords (solo el texto de las consultas)</li>
            <li>Anthropic: procesamiento con IA (API de Claude) para las funciones que inicia el usuario, incluidas las tres funciones de Search Console descritas en la sección 2, y clasificación de las respuestas recogidas por el AI Visibility Tracker</li>
            <li>Stripe: procesamiento de pagos (nunca almacenamos nosotros los números de tarjeta)</li>
            <li>Resend: envío de correo electrónico (verificación, enlaces mágicos, resúmenes periódicos y correos ocasionales sobre el producto y las ofertas)</li>
            <li>Vercel: alojamiento de la aplicación</li>
            <li>Replit: alojamiento de la aplicación (backend PHP)</li>
            <li>Neon: alojamiento de la base de datos PostgreSQL</li>
            <li>Sentry: supervisión de errores (no se transmiten datos personales)</li>
          </ul>
          <p className="mt-3">
            <strong>Prompts del AI Visibility Tracker.</strong> Para obtener las respuestas que mide el Tracker, el texto de los prompts en seguimiento del usuario (incluidos los añadidos con &laquo;+ Track&raquo;) se envía en cada ejecución del Tracker a motores de respuesta de IA, directamente o a través de proveedores de datos que los consultan por cuenta nuestra. Los motores son OpenAI, Google (Gemini, AI Overviews y AI Mode), Microsoft (Copilot) y Perplexity, así como, cuando se usan los motores Claude, Grok o DeepSeek, Anthropic, xAI y DeepSeek; los proveedores de datos son DataForSEO, SerpApi, Apify, querying.ai, Anakin y OpenRouter. Los motores de respuesta de IA reciben el prompt como una pregunta y la responden según sus propias condiciones.
          </p>
          <p className="mt-3">
            <strong>Conector para asistentes de IA (Claude y ChatGPT).</strong> El usuario puede conectar Claude o ChatGPT a GEO Toolbox. No se envía nada de su cuenta hasta que inicia sesión y hace clic en Allow. A partir de ese momento, cuando pregunta por sus datos, el asistente los solicita y enviamos la respuesta a la empresa que gestiona el asistente (Anthropic en el caso de Claude, OpenAI en el de ChatGPT): las marcas del usuario y sus sitios web, temas, competidores, prompts en seguimiento, resultados de los escaneos, extractos breves de respuestas de IA, sitios web citados y acciones recomendadas. Esa empresa trata estos datos según sus propias condiciones y su política de privacidad. El conector no lee los datos de Search Console ni de Google Analytics del usuario; un prompt creado a partir de una búsqueda de Search Console con &laquo;+ Track&raquo; forma parte de los prompts en seguimiento y puede estar incluido.
          </p>
          <p className="mt-3">
            Recibimos la solicitud que hace el asistente (por ejemplo, una marca, un filtro o la dirección del sitio web que se quiere comprobar), no la conversación del usuario. Conservamos un registro de estas solicitudes durante 90 días: hora, herramienta, aplicación, resultado y duración, además de identificadores codificados de la cuenta y del sitio web comprobado. Este registro no contiene direcciones IP. Las claves que mantienen conectado el asistente se guardan únicamente como hash. El asistente renueva la conexión por sí mismo mientras se usa; una conexión termina 30 días después de su última renovación y sus registros se eliminan 30 días más tarde. El usuario puede terminar una conexión en cualquier momento en &laquo;Connected apps&raquo;, dentro de su cuenta. Las comprobaciones de sitios web del conector funcionan sin cuenta: en una comprobación de preparación para la IA conservamos la dirección y la puntuación del sitio web, y un informe que el usuario nos pide crear es una página pública que puede abrir cualquier persona que tenga el enlace.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">5. Derechos del usuario</h2>
          <p className="mt-2">El usuario puede:</p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Revocar en cualquier momento el acceso de GEO Toolbox a su cuenta de Google en <a href="https://myaccount.google.com/permissions" className="text-accent-700 underline hover:text-accent-800">https://myaccount.google.com/permissions</a></li>
            <li>Desconectar GSC o GA4 desde la pestaña Analytics de la aplicación (el enlace &laquo;disconnect&raquo; situado bajo la etiqueta de la cuenta conectada)</li>
            <li>Solicitar la supresión de todos los datos almacenados en el servidor vinculados a su cuenta (salvo los registros de facturación y contractuales descritos en la sección 3) escribiendo a <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>; respondemos en un plazo de 14 días</li>
            <li>Eliminar los datos guardados en la caché local borrando el almacenamiento del navegador</li>
          </ul>
          <p className="mt-3">
            Si el usuario se encuentra en el Espacio Económico Europeo, el Reino Unido o Suiza, dispone además de los derechos de <strong>acceso</strong>, <strong>rectificación</strong>, <strong>supresión</strong>, <strong>limitación del tratamiento</strong>, <strong>portabilidad de los datos</strong> y <strong>oposición</strong> previstos en el RGPD (artículos 15 a 21), así como del derecho a <strong>retirar el consentimiento en cualquier momento</strong>, sin que ello afecte a la licitud del tratamiento anterior. Para ejercer cualquiera de estos derechos, basta con escribir a{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>. El usuario también tiene derecho a presentar una reclamación ante su autoridad de control: en Francia, la CNIL (<a href="https://www.cnil.fr" className="text-accent-700 underline hover:text-accent-800">cnil.fr</a>); en España, la Agencia Española de Protección de Datos (AEPD, <a href="https://www.aepd.es" className="text-accent-700 underline hover:text-accent-800">aepd.es</a>).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">6. Cookies y consentimiento</h2>
          <p className="mt-2">
            Utilizamos <strong>cookies estrictamente necesarias</strong> para la gestión de la sesión, la seguridad (protección CSRF) y para recordar la elección del usuario sobre las cookies. Están siempre activas y no requieren consentimiento.
          </p>
          <p className="mt-3">
            También utilizamos cookies de analítica, tal como se describe a continuación; cuando la legislación aplicable exige consentimiento &mdash;incluido el caso de los visitantes del EEE, el Reino Unido y Suiza&mdash;, estas herramientas solo se activan después de que el usuario acepte el banner de consentimiento. Las instalan <strong>Google Analytics 4</strong> (tráfico agregado, páginas vistas, tipo de dispositivo, ubicación aproximada) y <strong>Microsoft Clarity</strong> (patrones de interacción agregados, incluidos mapas de calor y grabaciones de sesión que ocultan el texto sensible y los campos de formulario). Ninguna de las dos se utiliza con fines publicitarios ni para el seguimiento entre sitios.
          </p>
          <p className="mt-3">
            Si el usuario nos visita desde el EEE, el Reino Unido o Suiza, <strong>no se ejecuta ninguna herramienta de analítica hasta que acepte</strong> el banner de consentimiento. Puede rechazarlas con un solo clic (el rechazo se recuerda durante 6 meses / 180 días; la aceptación, durante 12 meses / 365 días) y cambiar su elección en cualquier momento mediante el enlace <strong>Configuración de cookies</strong> del pie de página del sitio web, el enlace <strong>Cookie settings</strong> de la página de cuenta (Account) de la aplicación, o borrando la cookie <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">sg_consent</code>. También instalamos una cookie de corta duración, <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">sg_cc</code>, que contiene únicamente el código de país del usuario (o el valor <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">unknown</code>{" "}cuando no se puede determinar) y que sirve para decidir si el banner es aplicable; no contiene ningún identificador.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">7. Transferencias internacionales de datos</h2>
          <p className="mt-2">
            Estamos establecidos en la Unión Europea, y varios de los encargados del tratamiento enumerados en la sección 4 (entre ellos Google, Microsoft, Anthropic, Vercel, Neon, Stripe y Sentry) tratan datos en los Estados Unidos. Cuando se transfieren a los Estados Unidos datos personales de personas que se encuentran en el EEE, el Reino Unido o Suiza, nos basamos en el <strong>Marco de Privacidad de Datos UE&ndash;EE.&nbsp;UU.</strong> (EU&ndash;U.S. Data Privacy Framework, y sus extensiones para el Reino Unido y Suiza) cuando el proveedor cuenta con una certificación activa y, en caso contrario, en las <strong>cláusulas contractuales tipo</strong>{" "}de la Comisión Europea incorporadas al contrato de encargo del tratamiento del proveedor. Por otra parte, los motores de respuesta de IA y los proveedores de datos que utiliza el AI Visibility Tracker (sección 4) reciben el texto de los prompts en seguimiento del usuario, y los motores los responden según sus propias condiciones; algunos están establecidos fuera de la UE, en particular en los Estados Unidos, y DeepSeek indica que almacena los datos en servidores situados en la República Popular China. Los datos de analítica (Google Analytics, Microsoft Clarity) solo se tratan, en el caso de los visitantes del EEE, el Reino Unido y Suiza, tras su consentimiento explícito (véase la sección 6).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">8. Contacto</h2>
          <p className="mt-2">
            Las consultas sobre privacidad y las solicitudes de supresión de datos pueden dirigirse a{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>.
          </p>
        </section>
      </div>
    </div>
  )
}
