document.addEventListener('DOMContentLoaded', () => {
  if (!requerirSesion()) return;

  const ESCALAS = {
    temperatura: { unidad: '°C', minimo: 0, maximo: 40, paso: 10 },
    humedad:     { unidad: '%',  minimo: 0, maximo: 100, paso: 25 }
  };

  const ETIQUETAS_X = {
    '30m': ['Hace 30 min', 'Hace 20 min', 'Hace 10 min', 'Hace 5 min', 'Ahora'],
    '7d': ['Hace 7 días', 'Hace 5 días', 'Hace 3 días', 'Hace 24 horas', 'Hace 12 horas']
  };

  const COLORES = {
    fondo: '#472B2B',
    texto: '#FFFFFF',
    rejilla: 'rgba(255, 255, 255, 0.3)',
    linea: '#98C35D',
    limiteMinimo: '#BAD98E',
    limiteMaximo: '#94AE70'
  };

  const params = new URLSearchParams(window.location.search);
  const nombreParcela = params.get('parcela') || '';
  const idCampo = params.get('id') || '';
  const dispositivo = params.get('dispositivo') || '';

  document.getElementById('titulo-informacion').textContent = 'Campo "' + nombreParcela + '"';

  document.getElementById('boton-circulo').addEventListener('click', () => {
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

  // Botones de temperatura/humedad y de 30 min/7 dias.
  function activarToggle(idContenedor, atributo, clave) {
    const botones = document.querySelectorAll('#' + idContenedor + ' .opcion');
    botones.forEach(boton => {
      boton.addEventListener('click', () => {
        botones.forEach(b => b.classList.remove('activa'));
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
      const valores = await pedirHistorial(dispositivo, estado.tipo, estado.rango);

      const hayDatos = valores.some(valor => valor !== null);
      if (hayDatos) {
        mensaje.hidden = true;
      } else {
        mensaje.textContent = 'No hay mediciones en el período seleccionado';
        mensaje.hidden = false;
      }

      const rangoCampo = rangos ? rangos[estado.tipo] : null;
      if (rangoCampo) {
        mensajeRangos.hidden = true;
        dibujar(valores, Number(rangoCampo.valorminimo), Number(rangoCampo.valormaximo));
      } else {
        mensajeRangos.textContent = 'No se pudieron cargar los límites; verificá el campo y la sesión';
        mensajeRangos.hidden = false;
        dibujar(valores, null, null);
      }
    } catch (error) {
      console.error('Error al pedir datos:', error);
      dibujar([null, null, null, null, null], null, null);
      mensaje.textContent = error.message || 'No se pudieron obtener los datos';
      mensaje.hidden = false;
    }
  }

  function dibujar(valores, limiteMinimo, limiteMaximo) {
    const escala = ESCALAS[estado.tipo];
    const limitar = (valor) => {
      if (valor === null || isNaN(valor)) return null;
      return Math.min(Math.max(valor, escala.minimo), escala.maximo);
    };

    grafico.data.labels = ETIQUETAS_X[estado.rango];
    grafico.data.datasets[0].data = valores;
    grafico.data.datasets[1].data = [limiteMaximo, limiteMaximo, limiteMaximo, limiteMaximo, limiteMaximo].map(limitar);
    grafico.data.datasets[2].data = [limiteMinimo, limiteMinimo, limiteMinimo, limiteMinimo, limiteMinimo].map(limitar);
    grafico.options.scales.y.min = escala.minimo;
    grafico.options.scales.y.max = escala.maximo;
    grafico.options.scales.y.ticks.stepSize = escala.paso;
    grafico.options.scales.y.ticks.callback = (valor) => valor + escala.unidad;
    grafico.update('none');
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
          borderWidth: 2.5,
          pointRadius: 5,
          spanGaps: false,
          tension: 0
        },
        {
          label: 'Máximo',
          data: [],
          borderColor: COLORES.limiteMaximo,
          borderDash: [6, 4],
          borderWidth: 2,
          pointRadius: 0
        },
        {
          label: 'Mínimo',
          data: [],
          borderColor: COLORES.limiteMinimo,
          borderDash: [6, 4],
          borderWidth: 2,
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
          ticks: { color: COLORES.texto, font: { size: 13 }, maxRotation: 0, autoSkip: false }
        },
        y: {
          min: 0,
          max: 40,
          grid: { color: COLORES.rejilla },
          ticks: { color: COLORES.texto, font: { size: 13 }, stepSize: 10 }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          filter: (item) => item.datasetIndex === 0,
          callbacks: {
            label: (item) => item.parsed.y.toFixed(1) + ESCALAS[estado.tipo].unidad
          }
        }
      }
    }
  });

  cargarDatos();
  setInterval(cargarDatos, 5000);
});
