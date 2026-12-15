configurarCamposNumericos();

const idUsuario = requerirSesion();
const form = document.getElementById('form-agregar');

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  if (!idUsuario) return;
  if (!validarLimites()) {
    form.reportValidity();
    return;
  }

  const leer = function (id) { return valorNumerico(document.getElementById(id)); };
  const nombre = document.getElementById('nombre-parcela').value.trim();
  const sensor = document.getElementById('nSensor').value.trim();
  if (!nombre || !sensor) {
    alert('Completá el nombre del campo y el ID del sensor');
    return;
  }

  const cuerpo = {
    id_usuario: idUsuario,
    nombre: nombre,
    id_dispositivo: sensor,
    humedad: { valorminimo: leer('humedad-min'), valormaximo: leer('humedad-max') },
    temperatura: { valorminimo: leer('temperatura-min'), valormaximo: leer('temperatura-max') },
    conductividad: { valorminimo: leer('conductividad-min'), valormaximo: leer('conductividad-max') }
  };

  try {
    const respuesta = await fetch(API_URL + '/api/campos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(cuerpo)
    });

    if (!respuesta.ok) {
      const datosError = await respuesta.json();
      let mensajeError = 'Error HTTP: ' + respuesta.status;
      if (datosError.message) {
        mensajeError = datosError.message;
      }
      throw new Error(mensajeError);
    }

    window.location.href = PAGINAS.home;
  } catch (err) {
    alert(err.message);
  }
});
