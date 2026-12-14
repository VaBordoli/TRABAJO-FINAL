const API_URL = 'http://localhost:3000';
const CLAVE_SESION = 'id_usuario';

const PAGINAS = {
  bienvenida: 'Bienvenida.html',
  home: 'Home.html',
  perfil: 'Perfil.html',
  campo: 'campo.html',
  informacion: 'Informacion.html',
  historial: 'Historial.html',
  editar: 'editar.html',
  agregar: 'lista.html'
};

// Validacion de los valores minimos y maximos de cada variable.
// La usan las paginas de agregar (lista.html) y editar (editar.html).
function validarLimites() {
  const rangos = [
    { nombre: 'Humedad', minimo: 'humedad-min', maximo: 'humedad-max' },
    { nombre: 'Temperatura', minimo: 'temperatura-min', maximo: 'temperatura-max' },
    { nombre: 'Conductividad', minimo: 'conductividad-min', maximo: 'conductividad-max' }
  ];
  let validos = true;

  rangos.forEach(function (rango) {
    const inputMinimo = document.getElementById(rango.minimo);
    const inputMaximo = document.getElementById(rango.maximo);
    const textoMinimo = inputMinimo.value.replace(/\D/g, '');
    const textoMaximo = inputMaximo.value.replace(/\D/g, '');

    if (textoMinimo === '') {
      inputMinimo.setCustomValidity('Completá el valor mínimo de ' + rango.nombre.toLowerCase() + '.');
      validos = false;
    } else {
      inputMinimo.setCustomValidity('');
    }
    if (textoMaximo === '') {
      inputMaximo.setCustomValidity('Completá el valor máximo de ' + rango.nombre.toLowerCase() + '.');
      validos = false;
    } else {
      inputMaximo.setCustomValidity('');
    }

    if (textoMinimo === '' || textoMaximo === '') {
      return;
    }

    const valorMinimo = parseInt(textoMinimo, 10);
    const valorMaximo = parseInt(textoMaximo, 10);
    if (valorMinimo > valorMaximo) {
      const unidad = inputMinimo.dataset.sufijo;
      inputMinimo.setCustomValidity(
        rango.nombre + ': el valor mínimo (' + valorMinimo + unidad +
        ') no puede ser mayor que el valor máximo (' + valorMaximo + unidad + ').'
      );
      inputMaximo.setCustomValidity(
        rango.nombre + ': el valor máximo (' + valorMaximo + unidad +
        ') no puede ser menor que el valor mínimo (' + valorMinimo + unidad + ').'
      );
      validos = false;
    } else {
      inputMinimo.setCustomValidity('');
      inputMaximo.setCustomValidity('');
    }
  });

  return validos;
}

// Los inputs de numeros muestran el valor con su unidad (%, °C, S)
// y no dejan escribir letras.
function valorNumerico(input) {
  const n = parseInt(input.value.replace(/\D/g, ''), 10);
  if (isNaN(n)) {
    return 0;
  }
  return n;
}

function mostrarValor(input, n) {
  let max = Infinity;
  if (input.dataset.max) {
    max = Number(input.dataset.max);
  }
  n = Math.max(0, Math.min(n, max));
  input.value = n + input.dataset.sufijo;
  return n;
}

function configurarCamposNumericos() {
  document.querySelectorAll('.campo-num').forEach(function (input) {
    input.addEventListener('input', function () {
      const texto = input.value.replace(/\D/g, '');
      if (texto === '') {
        input.value = '';
        validarLimites();
        return;
      }

      const n = mostrarValor(input, parseInt(texto, 10));
      const pos = String(n).length;
      input.setSelectionRange(pos, pos);
      validarLimites();
    });
  });
}

function guardarSesion(id) {
  localStorage.setItem(CLAVE_SESION, String(id));
}

function obtenerIdUsuario() {
  const n = Number(localStorage.getItem(CLAVE_SESION));
  if (n > 0) {
    return n;
  }
  return null;
}

function requerirSesion() {
  const id = obtenerIdUsuario();
  if (!id) {
    window.location.href = PAGINAS.bienvenida;
    return null;
  }
  return id;
}

// Boton con icono para mostrar u ocultar la contraseña.
function configurarVisibilidadContrasena(idEntrada, idBoton) {
  const entrada = document.getElementById(idEntrada);
  const boton = document.getElementById(idBoton);
  const icono = boton.querySelector('img');

  const ocultar = () => {
    entrada.type = 'password';
    icono.src = 'img/contrasena-oculta.png';
  };

  ocultar();
  boton.addEventListener('click', () => {
    const mostrar = entrada.type === 'password';
    if (mostrar) {
      entrada.type = 'text';
      icono.src = 'img/contrasena-visible.png';
    } else {
      entrada.type = 'password';
      icono.src = 'img/contrasena-oculta.png';
    }
  });
  return ocultar;
}

async function cerrarSesion() {
  try {
    await fetch(API_URL + '/api/auth/logout', { method: 'POST' });
  } catch (e) {
    console.error(e);
  }
  localStorage.removeItem(CLAVE_SESION);
  window.location.href = PAGINAS.bienvenida;
}

async function pedir(url) {
  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    const datosError = await respuesta.json();
    throw new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
  }
  return respuesta.json();
}

async function listarCampos() {
  const url = API_URL + '/api/campos?id_usuario=' + obtenerIdUsuario();
  const datos = await pedir(url);
  return datos.campos;
}

async function pedirRangos(idCampo) {
  const url = API_URL + '/api/campos/' + idCampo + '/valores-predeterminados?id_usuario=' + obtenerIdUsuario();
  try {
    const datos = await pedir(url);
    return datos.valores;
  } catch (e) {
    // El campo todavia no tiene rangos guardados.
    return null;
  }
}

async function pedirValorActual(dispositivo) {
  const ruta = API_URL + '/api/sensores/' + encodeURIComponent(dispositivo) + '/ultimos-datos';
  const url = ruta + '?id_usuario=' + obtenerIdUsuario();
  try {
    const datos = await pedir(url);
    return datos.dato.medidas_tierras;
  } catch (e) {
    // Si el sensor todavia no mando nada, mostramos los valores vacios.
    return { temperatura: null, humedad: null, conductividad: null };
  }
}

async function pedirMedicionesHistoricas(dispositivo) {
  const ruta = API_URL + '/api/sensores/' + encodeURIComponent(dispositivo) + '/datos';
  const url = ruta + '?id_usuario=' + obtenerIdUsuario();
  const datos = await pedir(url);
  return datos.datos;
}

// Devuelve 5 valores para el grafico: promedio de cada quinto
// del periodo elegido (ultimos 30 minutos o ultimos 7 dias).
async function pedirHistorial(dispositivo, tipo, rango) {
  const datos = await pedirMedicionesHistoricas(dispositivo);
  const duraciones = {
    '30m': 30 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000
  };
  const ventana = duraciones[rango] || duraciones['30m'];
  const ahora = Date.now();
  const inicio = ahora - ventana;
  const valores = [];

  for (let i = 0; i < 5; i++) {
    const desde = inicio + (ventana / 5) * i;
    const hasta = inicio + (ventana / 5) * (i + 1);
    let suma = 0;
    let cantidad = 0;

    datos.forEach(function (medicion) {
      const t = new Date(medicion.dia_hora).getTime();
      const valor = medicion.medidas_tierras ? medicion.medidas_tierras[tipo] : null;
      if (t >= desde && t < hasta && typeof valor === 'number') {
        suma = suma + valor;
        cantidad++;
      }
    });

    if (cantidad > 0) {
      valores.push(suma / cantidad);
    } else {
      valores.push(null);
    }
  }

  return valores;
}

// Trae las notificaciones del usuario desde el servidor.
async function pedirNotificaciones() {
  const url = API_URL + '/api/notificaciones?id_usuario=' + obtenerIdUsuario();
  const datos = await pedir(url);
  return datos.notificaciones;
}

// Paginas de editar usuario (nombre, mail o contraseña).
function configurarEdicionUsuario({ dato, idNuevo, idConfirmar, idContraActual }) {
  const idUsuario = requerirSesion();
  if (!idUsuario) return;
  const leer = (id) => document.getElementById(id).value.trim();

  document.getElementById('boton-circulo').addEventListener('click', () => {
    window.location.href = PAGINAS.perfil;
  });
  document.getElementById('cerrar-sesion').addEventListener('click', cerrarSesion);

  document.getElementById('link-regresar').addEventListener('click', async (e) => {
    e.preventDefault();
    const nuevo = leer(idNuevo);
    const confirmar = leer(idConfirmar);
    const actual = leer(idContraActual);
    if (!nuevo || !confirmar || !actual) {
      alert('Completá todos los campos');
      return;
    }
    try {
      const respuesta = await fetch(API_URL + '/api/auth/usuario', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id_usuario: idUsuario,
          contraseñaActual: actual,
          dato: dato,
          nuevoValor: nuevo,
          confirmarValor: confirmar
        })
      });

      if (!respuesta.ok) {
        const datosError = await respuesta.json();
        throw new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
      }

      window.location.href = PAGINAS.home;
    } catch (err) {
      alert(err.message);
    }
  });
}
