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

  const VARIABLES = [
    { nombre: 'humedad', minimo: 'humedad-min', maximo: 'humedad-max' },
    { nombre: 'temperatura', minimo: 'temperatura-min', maximo: 'temperatura-max' },
    { nombre: 'conductividad', minimo: 'conductividad-min', maximo: 'conductividad-max' }
  ];
  try {
    const rangos = await pedirRangos(campo.id);
    if (rangos) {
      VARIABLES.forEach(function (v) {
        const datos = rangos[v.nombre];
        let MIN = Number(datos.valorminimo);
        let MAX = Number(datos.valormaximo);
        if (!MIN) {
          MIN = 0;
        }
        if (!MAX) {
          MAX = 0;
        }
        mostrarValor(document.getElementById(v.minimo), MIN);
        mostrarValor(document.getElementById(v.maximo), MAX);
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
            body: JSON.stringify({
               nombre: nuevoNombre
               })
          }
        );
        if (!respuestaNombre.ok) {
          const datosError = await respuestaNombre.json();
          throw new Error(datosError.message);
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
        throw new Error(datosError.message);
      }

      irHome();
    } catch (err) {
      alert(err.message);
    }
  });
})();
