/* =========================================================================
   LADO A · Notas de ejemplo para la portada
   Se muestran solo mientras no haya notas publicadas desde la Redacción.
   En cuanto publiques la primera, la web muestra únicamente las reales.
   "min" = hace cuántos minutos se publicó · "arte" = ilustración de reemplazo
   ========================================================================= */
window.LADOA_EJEMPLOS = [
  { id:'ej-camioneta', sec:'Policiales', ciudad:'Río Grande', titulo:'Una camioneta terminó adentro de un comercio', bajada:'Mirá las imágenes del lugar y todo lo que se sabe hasta ahora.', min:25, img:'assets/foto-ejemplo.jpg', destacada:true },
  { id:'ej-viento', sec:'Servicios', ciudad:'Río Grande', titulo:'Alerta por vientos fuertes: las recomendaciones para hoy', bajada:'Qué hacer en casa y en la calle mientras dure el aviso.', min:41, arte:'clima' },
  { id:'ej-legislatura', sec:'Provinciales', ciudad:'Ushuaia', titulo:'La Legislatura debatirá el presupuesto provincial en la próxima sesión', bajada:'La discusión arranca en comisión y llegaría al recinto antes de fin de año.', min:58, arte:'politica' },
  { id:'ej-moto', sec:'Policiales', ciudad:'Ushuaia', titulo:'Recuperaron una moto robada tras un operativo en el centro', min:74, arte:'policiales' },
  { id:'ej-feria', sec:'Sociedad', ciudad:'Tolhuin', titulo:'Vuelve la feria de emprendedores a la plaza del pueblo', min:96, arte:'sociedad' },
  { id:'ej-congreso', sec:'Política nacional', titulo:'Qué se discute esta semana en el Congreso y cómo impacta en la provincia', bajada:'Las claves del temario y qué votarán los legisladores fueguinos.', min:110, arte:'politica' },
  { id:'ej-precios', sec:'Economía nacional', titulo:'Precios: cómo cerró el mes en los comercios de la isla', bajada:'Un recorrido por las góndolas de las tres ciudades.', min:125, arte:'economia' },
  { id:'ej-final', sec:'Deportes', ciudad:'Río Grande', titulo:'El club del barrio se prepara para la final del torneo local', min:140, arte:'deportes' },
  { id:'ej-turismo', sec:'Provinciales', ciudad:'Ushuaia', titulo:'Temporada de cruceros: qué se espera para el verano en el puerto', min:165, arte:'barco' },
  { id:'ej-salud', sec:'Provinciales', titulo:'Salud: refuerzan las guardias de verano en los hospitales de la provincia', min:180, arte:'salud' },
  { id:'ej-farmacias', sec:'Servicios', ciudad:'Ushuaia', titulo:'Qué farmacias están de turno este fin de semana', min:200, arte:'salud' },
  { id:'ej-talleres', sec:'Cultura', ciudad:'Tolhuin', titulo:'Abrió la inscripción a los talleres culturales de verano', min:220, arte:'cultura' },
  { id:'ej-gobernadores', sec:'Política nacional', titulo:'Gobernadores y Nación: lo que se sabe de la reunión por los fondos', min:240, arte:'politica' },
  { id:'ej-industria', sec:'Economía nacional', titulo:'Promoción industrial: qué cambia para las fábricas fueguinas', min:260, arte:'economia' },
  { id:'ej-colonias', sec:'Sociedad', ciudad:'Río Grande', titulo:'Colonias de vacaciones: cuándo y cómo anotarse', min:290, arte:'sociedad' },
  { id:'ej-maraton', sec:'Deportes', ciudad:'Ushuaia', titulo:'Maratón solidaria: abrió la inscripción para diciembre', min:320, arte:'deportes' },
  { id:'ej-lago', sec:'Sociedad', ciudad:'Tolhuin', titulo:'El pueblo se prepara para la temporada de verano en el lago', min:350, arte:'montana' },
  { id:'ej-calendario', sec:'Provinciales', titulo:'Educación: cómo será el calendario escolar del próximo ciclo lectivo', min:380, arte:'sociedad' },
  { id:'ej-estafas', sec:'Policiales', titulo:'Estafas telefónicas: cinco señales para detectarlas a tiempo', min:410, arte:'policiales' },
  { id:'ej-paritarias', sec:'Economía nacional', titulo:'Salarios: qué esperan los gremios para las paritarias de fin de año', min:440, arte:'economia' },
  { id:'ej-reforma', sec:'Política nacional', titulo:'Una reforma en debate, explicada en cinco puntos', min:470, arte:'politica' },
  { id:'ej-pavimento', sec:'Sociedad', ciudad:'Río Grande', titulo:'Obras de pavimento en los barrios: cuándo terminan', min:520, arte:'transito' },
  { id:'ej-ruta', sec:'Servicios', ciudad:'Tolhuin', titulo:'Ruta 3: qué tramos están en obra y cómo circular', min:560, arte:'transito' },
  { id:'ej-costanera', sec:'Servicios', ciudad:'Ushuaia', titulo:'Cortes de tránsito por obras en la costanera: los desvíos', min:600, arte:'transito' },
  { id:'ej-disco', sec:'Cultura', ciudad:'Río Grande', titulo:'Una banda local presenta su primer disco', min:700, arte:'cultura' },
  { id:'ej-escuelita', sec:'Deportes', ciudad:'Tolhuin', titulo:'La escuelita de fútbol suma una categoría femenina', min:760, arte:'deportes' },
  /* Lado B: historias, opinión y agenda */
  { id:'ej-bosque', lado:'B', sec:'Historias', titulo:'Un día con quienes cuidan el bosque fueguino', bajada:'Una crónica entre lengas, turba y viento.', min:900, arte:'arbol' },
  { id:'ej-oficios', lado:'B', sec:'Historias', titulo:'Oficios que resisten: los talleres familiares de la isla', min:1300, arte:'cultura' },
  { id:'ej-memoria', lado:'B', sec:'Historias', titulo:'Memoria fueguina: cómo eran los barrios hace cincuenta años', min:1700, arte:'faro' },
  { id:'ej-op1', lado:'B', sec:'Opinión', titulo:'Por qué el periodismo local importa más que nunca', autor:'Equipo editorial', min:1200, opinion:true },
  { id:'ej-op2', lado:'B', sec:'Opinión', titulo:'La ciudad que queremos también se construye en los barrios', autor:'Columna invitada', min:1500, opinion:true },
  { id:'ej-op3', lado:'B', sec:'Opinión', titulo:'Vivir en la isla: lo que no se ve desde el continente', autor:'Columna invitada', min:1800, opinion:true }
];
window.LADOA_AGENDA = [
  { dia:'SÁB', hora:'20 h', texto:'Ciclo de cine en el centro cultural', ciudad:'Río Grande' },
  { dia:'DOM', hora:'11 h', texto:'Feria de artesanos en la plaza', ciudad:'Tolhuin' },
  { dia:'MAR', hora:'19 h', texto:'Charla abierta sobre historia local', ciudad:'Ushuaia' },
  { dia:'JUE', hora:'18 h', texto:'Muestra de fotografía de lectores', ciudad:'Río Grande' }
];
