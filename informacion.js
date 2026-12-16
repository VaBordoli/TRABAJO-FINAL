document.addEventListener('DOMContentLoaded', function () {
  if (!requerirSesion()) return;

  const ESCALAS = {
    temperatura: { unidad: '°C', minimo: 0, maximo: 40, paso: 10 },
    humedad:     { unidad: '%',  minimo: 0, maximo: 100, paso: 25 }
  };

  const ETIQUETAS_X = {
    '30m': ['Hace 30 min', 'Hace 20 min', 'Hace 10 min', 'Hace 5 min', 'Ahora'],
    '7d': ['Hace 7 días', 'Hace 5 días', 'Hace 3 días', 'Hace 24 horas', 'Hace 12 horas']
  };

  const MARCAS_MIN = {
    '30m': [30, 20, 10, 5, 0],
    '7d': [7 * 1440, 5 * 1440, 3 * 1440, 24 * 60, 12 * 60]
  };

  const DURACIONES = {
    '30m': 30 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000
  };

  const COLORES = {
    fondo: '#472B2B',
    texto: '#FFFFFF',
    rejilla: '#FFFFFF',
    linea: '#98C35D',
    limiteMinimo: '#BAD98E',
    limiteMaximo: '#94AE70'
  };

  const params = new URLSearchParams(window.location.search);
  let nombreParcela = params.get('parcela');
  if (nombreParcela === null) {
    nombreParcela = '';
  }
  let idCampo = params.get('id');
  if (idCampo === null) {
    idCampo = '';
  }
  let dispositivo = params.get('dispositivo');
  if (dispositivo === null) {
    dispositivo = '';
  }

  document.getElementById('titulo-informacion').textContent = 'Campo “' + nombreParcela + '”';

  document.getElementById('boton-circulo').addEventListener('click', function () {
    window.location.href = PAGINAS.campo + '?id=' + idCampo +
      '&parcela=' + encodeURIComponent(nombreParcela) +
      '&dispositivo=' + encodeURIComponent(dispositivo);
  });

  const estado = { tipo: 'temperatura', rango: '30m' };
  let rangos = null;

  const canvas = document.getElementById('grafico');
  const mensaje = document.getElementById('mensaje-grafico');
  const mensajeRangos = document.getElementById('mensaje-rangos');

  if (typeof Chart === 'undefined') {
    mensaje.textContent = 'No se pudo cargar Chart.js. Revisá la conexión a Internet.';
    mensaje.hidden = false;
    return;
  }

  function activarToggle(idContenedor, atributo, clave) {
    const botones = document.querySelectorAll('#' + idContenedor + ' .opcion');
    botones.forEach(function (boton) {
      boton.addEventListener('click', function () {
        botones.forEach(function (b) { b.classList.remove('activa'); });
        boton.classList.add('activa');
        estado[clave] = boton.dataset[atributo];
        cargarDatos();
      });
    });
  }
  activarToggle('toggle-tipo', 'tipo', 'tipo');
  activarToggle('toggle-rango', 'rango', 'rango');

  async function cargarDatos() {
    try {
      if (!idCampo || !dispositivo) {
        throw new Error('No se recibió el ID del campo o del sensor para el gráfico');
      }
      if (!rangos) {
        rangos = await pedirRangos(idCampo);
      }
      const mediciones = await pedirMedicionesHistoricas(dispositivo);

      const desde = Date.now() - DURACIONES[estado.rango];
      const enRango = mediciones.filter(function (medicion) {
        const fecha = new Date(medicion.dia_hora);
        return !isNaN(fecha) && fecha.getTime() >= desde;
      });
      enRango.sort(function (a, b) {
        return new Date(a.dia_hora) - new Date(b.dia_hora);
      });

      const marcas = MARCAS_MIN[estado.rango];

      const valores = marcas.map(function () { return null; });

      enRango.forEach(function (medicion) {
        const minutos = (Date.now() - new Date(medicion.dia_hora).getTime()) / 60000;
        let mejor = 0;
        marcas.forEach(function (marca, indice) {
          if (Math.abs(minutos - marca) < Math.abs(minutos - marcas[mejor])) {
            mejor = indice;
          }
        });
        if (medicion.medidas_tierras) {
          valores[mejor] = medicion.medidas_tierras[estado.tipo];
        } else {
          valores[mejor] = null;
        }
      });

      const hayDatos = valores.some(function (valor) { return valor !== null; });
      if (hayDatos) {
        mensaje.hidden = true;
      } else {
        mensaje.textContent = 'No hay mediciones en el período seleccionado';
        mensaje.hidden = false;
      }

      const escala = ESCALAS[estado.tipo];
      let limiteMinimo = null;
      let limiteMaximo = null;
      let rangoCampo = null;
      if (rangos) {
        rangoCampo = rangos[estado.tipo];
      }
      if (rangoCampo) {
        mensajeRangos.hidden = true;
        limiteMinimo = Number(rangoCampo.valorminimo);
        limiteMaximo = Number(rangoCampo.valormaximo);
      } else {
        mensajeRangos.textContent = 'No se pudieron cargar los límites; verificá el campo y la sesión';
        mensajeRangos.hidden = false;
      }

      grafico.data.labels = ETIQUETAS_X[estado.rango];
      grafico.data.datasets[0].data = valores;
      grafico.data.datasets[1].data = marcas.map(function () { return limiteMaximo; });
      grafico.data.datasets[2].data = marcas.map(function () { return limiteMinimo; });
      grafico.options.scales.y.min = escala.minimo;
      grafico.options.scales.y.max = escala.maximo;
      grafico.options.scales.y.ticks.stepSize = escala.paso;
      grafico.options.scales.y.ticks.callback = function (valor) { return valor + escala.unidad; };
      grafico.update();
    } catch (error) {
      console.error('Error al pedir datos:', error);
      if (error.message) {
        mensaje.textContent = error.message;
      } else {
        mensaje.textContent = 'No se pudieron obtener los datos';
      }
      mensaje.hidden = false;
    }
  }

  const grafico = new Chart(canvas, {
    type: 'line',
    data: {
      labels: ETIQUETAS_X[estado.rango],
      datasets: [
        {
          label: 'Medición',
          data: [null, null, null, null, null],
          borderColor: COLORES.linea,
          backgroundColor: COLORES.linea,
          pointRadius: 4,
          tension: 0
        },
        {
          label: 'Máximo',
          data: [null, null, null, null, null],
          borderColor: COLORES.limiteMaximo,
          borderDash: [6, 4],
          pointRadius: 0
        },
        {
          label: 'Mínimo',
          data: [null, null, null, null, null],
          borderColor: COLORES.limiteMinimo,
          borderDash: [6, 4],
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: {
          grid: { color: COLORES.rejilla },
          ticks: { color: COLORES.texto }
        },
        y: {
          min: 0,
          grid: { color: COLORES.rejilla },
          ticks: { color: COLORES.texto }
        }
      },
      plugins: {
        legend: {
          labels: { color: COLORES.texto }
        },
        tooltip: {
          callbacks: {
            label: function (item) { return item.dataset.label + ': ' + item.parsed.y + ESCALAS[estado.tipo].unidad; }
          }
        }
      }
    }
  });

  cargarDatos();
  setInterval(cargarDatos, 5000);
});
