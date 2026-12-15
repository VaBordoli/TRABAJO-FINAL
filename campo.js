document.addEventListener('DOMContentLoaded', function () {
  if (!requerirSesion()) return;

  const params = new URLSearchParams(window.location.search);
  let parcela = params.get('parcela');
  if (parcela === null) {
    parcela = '';
  }
  let idCampo = params.get('id');
  if (idCampo === null) {
    idCampo = '';
  }
  let dispositivo = params.get('dispositivo');
  if (dispositivo === null) {
    dispositivo = '';
  }

  document.getElementById('nombre-campo').textContent = parcela;

  function volverACampo(pagina) {
    window.location.href = pagina + '?id=' + idCampo +
      '&parcela=' + encodeURIComponent(parcela) +
      '&dispositivo=' + encodeURIComponent(dispositivo);
  }

  function mostrar(id, valor) {
    if (valor === null || valor === undefined) {
      document.getElementById(id).textContent = '--';
      return;
    }
    const numero = Number(valor);
    if (isNaN(numero)) {
      document.getElementById(id).textContent = valor;
    } else {
      document.getElementById(id).textContent = Math.round(numero * 100) / 100;
    }
  }

  async function cargarDatos() {
    try {
      const medidas = await pedirValorActual(dispositivo);
      mostrar('temperatura', medidas.temperatura);
      mostrar('humedad', medidas.humedad);
      mostrar('conductividad', medidas.conductividad);
    } catch (error) {
      mostrar('temperatura', null);
      mostrar('humedad', null);
      mostrar('conductividad', null);
      console.error(error);
    }
  }

  cargarDatos();
  setInterval(cargarDatos, 5000);

  document.getElementById('boton-circulo').addEventListener('click', function () {
    window.location.href = PAGINAS.home;
  });

  document.getElementById('boton-historial').addEventListener('click', function () {
    volverACampo(PAGINAS.historial);
  });

  document.getElementById('boton-informacion').addEventListener('click', function () {
    volverACampo(PAGINAS.informacion);
  });
});
