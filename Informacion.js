document.addEventListener('DOMContentLoaded', () => {
  if (!requerirSesion()) return;

  const ESCALAS = {
    temperatura: { unidad: '°C', minimo: 0, maximo: 40, paso: 10 },
    humedad:     { unidad: '%',  minimo: 0, maximo: 100, paso: 25 }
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
  const nombreParcela = params.get('parcela') || '';
  const idCampo = params.get('id') || '';
  const dispositivo = params.get('dispositivo') || '';

  document.getElementById('titulo-informacion').textContent = 'Campo “' + nombreParcela + '”';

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

  function etiquetaHace(fecha) {
    const minutos = Math.round((Date.now() - fecha.getTime()) / 60000);
    if (minutos < 2 || (estado.rango === '7d' && minutos < 1440)) {
      return 'ahora';
    }
    if (minutos >= 1440) {
      const dias = Math.round(minutos / 1440);
      return dias + (dias === 1 ? ' día' : ' días');
    }
    return Math.round(minutos / 5) * 5 + ' min';
  }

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

      const puntos = enRango.map(function (medicion) {
        return {
          x: new Date(medicion.dia_hora),
          y: medicion.medidas_tierras ? medicion.medidas_tierras[estado.tipo] : null
        };
      });

      const hayDatos = puntos.some(punto => punto.y !== null);
      if (hayDatos) {
        mensaje.hidden = true;
      } else {
        mensaje.textContent = 'No hay mediciones en el período seleccionado';
        mensaje.hidden = false;
      }

      const escala = ESCALAS[estado.tipo];
      let limiteMinimo = null;
      let limiteMaximo = null;
      const rangoCampo = rangos ? rangos[estado.tipo] : null;
      if (rangoCampo) {
        mensajeRangos.hidden = true;
        limiteMinimo = Number(rangoCampo.valorminimo);
        limiteMaximo = Number(rangoCampo.valormaximo);
      } else {
        mensajeRangos.textContent = 'No se pudieron cargar los límites; verificá el campo y la sesión';
        mensajeRangos.hidden = false;
      }

      grafico.data.datasets[0].data = puntos;
      grafico.data.datasets[1].data = puntos.map(punto => ({ x: punto.x, y: limiteMaximo }));
      grafico.data.datasets[2].data = puntos.map(punto => ({ x: punto.x, y: limiteMinimo }));
      grafico.options.scales.x.min = desde;
      grafico.options.scales.x.max = Date.now();
      grafico.options.scales.x.time.unit = estado.rango === '7d' ? 'day' : 'minute';
      grafico.options.scales.y.min = escala.minimo;
      grafico.options.scales.y.max = escala.maximo;
      grafico.options.scales.y.ticks.stepSize = escala.paso;
      grafico.options.scales.y.ticks.callback = (valor) => valor + escala.unidad;
      grafico.update();
    } catch (error) {
      console.error('Error al pedir datos:', error);
      mensaje.textContent = error.message || 'No se pudieron obtener los datos';
      mensaje.hidden = false;
    }
  }

  const grafico = new Chart(canvas, {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Medición',
          data: [],
          borderColor: COLORES.linea,
          backgroundColor: COLORES.linea,
          pointRadius: 4,
          tension: 0
        },
        {
          label: 'Máximo',
          data: [],
          borderColor: COLORES.limiteMaximo,
          borderDash: [6, 4],
          pointRadius: 0
        },
        {
          label: 'Mínimo',
          data: [],
          borderColor: COLORES.limiteMinimo,
          borderDash: [6, 4],
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          type: 'time',
          time: {
            unit: 'minute',
            tooltipFormat: 'dd/MM/yyyy HH:mm'
          },
          grid: { color: COLORES.rejilla },
          ticks: {
            color: COLORES.texto,
            callback: (valor) => etiquetaHace(new Date(valor))
          }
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
            label: (item) => item.dataset.label + ': ' + item.parsed.y + ESCALAS[estado.tipo].unidad
          }
        }
      }
    }
  });

  cargarDatos();
  setInterval(cargarDatos, 5000);
});
