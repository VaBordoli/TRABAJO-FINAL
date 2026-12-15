configurarCamposNumericos();

(async function () {
  const idUsuario = requerirSesion();
  if (!idUsuario) return;

  const params = new URLSearchParams(window.location.search);
  const idCampo = params.get('id');
  const irHome = function () { window.location.href = PAGINAS.home; };
  if (!idCampo) {
    irHome();
    return;
  }

  const inputNombre = document.getElementById('nombre-parcela');
  const inputSensor = document.getElementById('nSensor');

  let campo;
  try {
    const campos = await listarCampos();
    campos.forEach(function (c) {
      if (String(c.id) === idCampo) {
        campo = c;
      }
    });
  } catch (err) {
    alert(err.message);
    return;
  }
  if (!campo) {
    alert('El campo no existe');
    irHome();
    return;
  }

  inputNombre.value = campo.nombre;
  inputSensor.value = campo.id_dispositivo;
  inputSensor.readOnly = true;

  const IDS_RANGOS = [
    ['humedad-min', 'humedad', 'valorminimo'],
    ['humedad-max', 'humedad', 'valormaximo'],
    ['temperatura-min', 'temperatura', 'valorminimo'],
    ['temperatura-max', 'temperatura', 'valormaximo'],
    ['conductividad-min', 'conductividad', 'valorminimo'],
    ['conductividad-max', 'conductividad', 'valormaximo']
  ];
  try {
    const rangos = await pedirRangos(campo.id);
    if (rangos) {
      IDS_RANGOS.forEach(function (fila) {
        const numero = Number(rangos[fila[1]][fila[2]]);
        if (numero) {
          mostrarValor(document.getElementById(fila[0]), numero);
        } else {
          mostrarValor(document.getElementById(fila[0]), 0);
        }
      });
    }
  } catch (err) {
    console.error(err);
  }
  validarLimites();

  document.getElementById('form-editar').addEventListener('submit', async function (e) {
    e.preventDefault();
    const nuevoNombre = inputNombre.value.trim();
    if (nuevoNombre === '') {
      alert('Completá el nombre del campo');
      inputNombre.focus();
      return;
    }
    if (!validarLimites()) {
      e.currentTarget.reportValidity();
      return;
    }
    const leer = function (id) { return valorNumerico(document.getElementById(id)); };

    try {
      if (nuevoNombre !== campo.nombre) {
        const respuestaNombre = await fetch(
          API_URL + '/api/campos/' + campo.id + '?id_usuario=' + idUsuario,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nombre: nuevoNombre })
          }
        );
        if (!respuestaNombre.ok) {
          const datosError = await respuestaNombre.json();
          let mensajeError = 'Error HTTP: ' + respuestaNombre.status;
          if (datosError.message) {
            mensajeError = datosError.message;
          }
          throw new Error(mensajeError);
        }
      }

      const respuestaRangos = await fetch(
        API_URL + '/api/campos/' + campo.id + '/valores-predeterminados?id_usuario=' + idUsuario,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            humedad: { valorminimo: leer('humedad-min'), valormaximo: leer('humedad-max') },
            temperatura: { valorminimo: leer('temperatura-min'), valormaximo: leer('temperatura-max') },
            conductividad: { valorminimo: leer('conductividad-min'), valormaximo: leer('conductividad-max') }
          })
        }
      );
      if (!respuestaRangos.ok) {
        const datosError = await respuestaRangos.json();
        let mensajeError = 'Error HTTP: ' + respuestaRangos.status;
        if (datosError.message) {
          mensajeError = datosError.message;
        }
        throw new Error(mensajeError);
      }

      irHome();
    } catch (err) {
      alert(err.message);
    }
  });
})();
