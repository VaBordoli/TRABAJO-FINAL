document.addEventListener('DOMContentLoaded', function () {
  if (!requerirSesion()) return;

  const parametros = new URLSearchParams(window.location.search);
  let idCampo = parametros.get('id');
  if (idCampo === null) {
    idCampo = '';
  }
  let parcela = parametros.get('parcela');
  if (parcela === null) {
    parcela = '';
  }
  let dispositivo = parametros.get('dispositivo');
  if (dispositivo === null) {
    dispositivo = '';
  }
  const titulo = document.getElementById('titulo-historial');
  const estado = document.getElementById('estado-historial');
  const contenedorTabla = document.getElementById('tabla-contenedor');
  const filas = document.getElementById('filas-historial');

  titulo.textContent = 'Historial de "' + parcela + '"';

  document.getElementById('boton-regresar').addEventListener('click', function () {
    if (!idCampo || !dispositivo) {
      window.location.href = PAGINAS.home;
      return;
    }
    window.location.href = PAGINAS.campo + '?id=' + idCampo +
      '&parcela=' + encodeURIComponent(parcela) +
      '&dispositivo=' + encodeURIComponent(dispositivo);
  });

  function formatearFecha(valor) {
    if (!valor) {
      return 'Fecha no disponible';
    }
    const fecha = new Date(valor);
    if (isNaN(fecha.getTime())) {
      return String(valor);
    }
    return fecha.toLocaleString('es-AR');
  }

  function formatearMedida(valor, unidad) {
    if (valor === null || valor === undefined || valor === '') {
      return '—';
    }
    const numero = Number(valor);
    if (isNaN(numero)) {
      return '—';
    }
    return Math.round(numero * 100) / 100 + unidad;
  }

  function agregarFila(medicion) {
    let medidas = medicion.medidas_tierras;
    if (!medidas) {
      medidas = {};
    }

    const fila = document.createElement('tr');

    const celdaFecha = document.createElement('td');
    celdaFecha.textContent = formatearFecha(medicion.dia_hora);

    const celdaTemperatura = document.createElement('td');
    celdaTemperatura.textContent = formatearMedida(medidas.temperatura, ' °C');

    const celdaHumedad = document.createElement('td');
    celdaHumedad.textContent = formatearMedida(medidas.humedad, ' %');

    const celdaConductividad = document.createElement('td');
    celdaConductividad.textContent = formatearMedida(medidas.conductividad, ' S');

    fila.append(celdaFecha, celdaTemperatura, celdaHumedad, celdaConductividad);
    filas.appendChild(fila);
  }

  async function cargarMediciones() {
    if (!idCampo || !dispositivo) {
      estado.textContent = 'No se encontró la información del campo para cargar el historial.';
      return;
    }

    try {
      const mediciones = await pedirMedicionesHistoricas(dispositivo);

      if (mediciones.length === 0) {
        estado.textContent = 'Todavía no hay mediciones históricas para este sensor.';
        return;
      }

      mediciones.sort(function (a, b) { 
        return new Date(b.dia_hora) - new Date(a.dia_hora); 
      });

      mediciones.forEach(agregarFila);
      estado.textContent = mediciones.length + ' mediciones históricas';
      contenedorTabla.hidden = false;
    } catch (problema) {
      console.error(problema);
      estado.textContent = 'No se pudieron cargar las mediciones: ' + problema.message;
    }
  }

  cargarMediciones();
});
