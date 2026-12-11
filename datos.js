const API_URL = 'http://localhost:3000';
const CLAVE_SESION = 'id_usuario';

const PAGINAS = {
  bienvenida: 'Bienvenida.html',
  home: 'Home.html',
  perfil: 'perfil.html',
  campo: 'campo.html',
  informacion: 'Informacion.html',
  historial: 'Historial.html',
  editar: 'editar.html',
  agregar: 'lista.html'
};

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
    } else {
      entrada.type = 'password';
    }
    if (mostrar) {
      icono.src = 'img/contrasena-visible.png';
    } else {
      icono.src = 'img/contrasena-oculta.png';
    }
  });
  return ocultar;
}
function requerirSesion() {
  const id = obtenerIdUsuario();
  if (!id) {
    window.location.href = PAGINAS.bienvenida;
    return null;
  }
  return id;
}

async function cerrarSesion() {
  try {
    const respuesta = await fetch(API_URL + '/api/auth/logout', {
      method: 'POST'
    });

    if (!respuesta.ok) {
      const datosError = await respuesta.json();
      throw new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
    }
  }
  catch (e) { console.error(e); }
  localStorage.removeItem(CLAVE_SESION);
  window.location.href = PAGINAS.bienvenida;
}

async function listarCampos() {
  const parametros = new URLSearchParams();
  parametros.set('id_usuario', obtenerIdUsuario());

  const respuesta = await fetch(API_URL + '/api/campos?' + parametros.toString());
  if (!respuesta.ok) {
    const datosError = await respuesta.json();
    throw new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
  }

  const datos = await respuesta.json();
  return datos.campos;
}

async function pedirRangos(idCampo) {
  const parametros = new URLSearchParams();
  parametros.set('id_usuario', obtenerIdUsuario());

  const url = API_URL + `/api/campos/${idCampo}/valores-predeterminados?` + parametros.toString();
  const respuesta = await fetch(url);

  if (respuesta.status === 404) {
    return null;
  }
  if (!respuesta.ok) {
    const datosError = await respuesta.json();
    throw new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
  }

  const datos = await respuesta.json();
  return datos.valores;
}

async function pedirValorActual(dispositivo) {
  const parametros = new URLSearchParams();
  parametros.set('id_usuario', obtenerIdUsuario());

  const ruta = `/api/sensores/${encodeURIComponent(dispositivo)}/ultimos-datos`;
  const url = API_URL + ruta + '?' + parametros.toString();
  const respuesta = await fetch(url);

  if (respuesta.status === 404) {
    return { temperatura: null, humedad: null, conductividad: null };
  }
  if (!respuesta.ok) {
    const datosError = await respuesta.json();
    throw new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
  }

  const datos = await respuesta.json();
  const medidas = datos.dato.medidas_tierras;
  return {
    temperatura: medidas.temperatura,
    humedad: medidas.humedad,
    conductividad: medidas.conductividad
  };
}

async function pedirMedicionesHistoricas(dispositivo) {
  const parametros = new URLSearchParams();
  parametros.set('id_usuario', obtenerIdUsuario());

  const ruta = `/api/sensores/${encodeURIComponent(dispositivo)}/datos`;
  const url = API_URL + ruta + '?' + parametros.toString();
  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    const datosError = await respuesta.json();
    throw new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
  }

  const datos = await respuesta.json();
  return datos.datos;
}

async function pedirHistorial(dispositivo, tipo, rango) {
  const datos = await pedirMedicionesHistoricas(dispositivo);
  const clave = tipo;
  const dia = 24 * 3600 * 1000;
  let edades;
  if (rango === '30m') {
    edades = [30 * 60 * 1000, 20 * 60 * 1000, 10 * 60 * 1000, 5 * 60 * 1000, 0];
  } else {
    edades = [7 * dia, 5 * dia, 3 * dia, dia, 12 * 3600 * 1000];
  }
  const ventana = edades[0];
  const ahora = Date.now();
  const inicio = ahora - ventana;
  const puntos = edades.map(function (edad) {
    return ahora - edad;
  });
  const tramos = puntos.map(function (punto, i) {
    let inicioTramo = inicio;
    if (i > 0) {
      inicioTramo = (puntos[i - 1] + punto) / 2;
    }

    let finTramo = ahora + 1;
    if (i < puntos.length - 1) {
      finTramo = (punto + puntos[i + 1]) / 2;
    }

    return { inicio: inicioTramo, fin: finTramo };
  });

  console.log('Tramos calculados:', tramos);

  const sumas = Array(5).fill(0);
  const cuentas = Array(5).fill(0);
  datos.forEach(d => {
    let t;
    if (typeof d.dia_hora === 'number') {
      t = d.dia_hora;
    } else {
      t = new Date(d.dia_hora).getTime();
    }
    const original = d.medidas_tierras && d.medidas_tierras[clave];
    const v = Number(original);
    if (original === null || original === undefined || original === '' ||
        !Number.isFinite(t) || !Number.isFinite(v) || t < inicio || t > ahora + 5 * 60 * 1000) return;
    const tiempo = Math.min(t, ahora);
    const i = tramos.findIndex((tramo, indice) => {
      if (tiempo < tramo.inicio) {
        return false;
      }
      if (indice === tramos.length - 1) {
        return tiempo <= tramo.fin;
      }
      return tiempo < tramo.fin;
    });
    if (i < 0) return;
    sumas[i] += v;
    cuentas[i]++;
  });
  return sumas.map(function (s, i) {
    if (cuentas[i] > 0) {
      return s / cuentas[i];
    }
    return null;
  });
}

console.log('Sumas:', s, 'Cuentas:', cuentas);

async function pedirNotificaciones() {
  const rutas = [
    'data/sensores.json',
    'data/campos.json',
    'data/valores-predeterminados.json',
    'data/notificaciones.json'
  ];
  const respuestas = await Promise.all(rutas.map(function (ruta) {
    return fetch(ruta, { cache: 'no-store' });
  }));

  for (let i = 0; i < respuestas.length; i++) {
    if (!respuestas[i].ok) {
      throw new Error('No se pudo leer ' + rutas[i] + ': HTTP ' + respuestas[i].status);
    }
  }

  const [datosSensores, datosCampos, datosRangos, datosGuardados] = await Promise.all(
    respuestas.map(function (respuesta) {
      return respuesta.json();
    })
  );
  const idUsuario = obtenerIdUsuario();
  const camposUsuario = datosCampos.filter(function (campo) {
    return String(campo.id_usuario) === String(idUsuario);
  });
  const notificaciones = [];
  const clavesExistentes = new Set();

  function buscarCampoDeNotificacion(notificacion) {
    if (notificacion.id_campo !== undefined) {
      return camposUsuario.find(function (campo) {
        return String(campo.id) === String(notificacion.id_campo);
      });
    }
    return camposUsuario.find(function (campo) {
      return campo.id_dispositivo === notificacion.id_dispositivo;
    });
  }

  datosGuardados.forEach(function (notificacion) {
    const campo = buscarCampoDeNotificacion(notificacion);
    if (!campo) return;

    const clave = JSON.stringify([
      campo.id,
      notificacion.dia_hora,
      notificacion.variable
    ]);
    clavesExistentes.add(clave);
    notificaciones.push(Object.assign({}, notificacion, {
      id_campo: campo.id,
      id_usuario: campo.id_usuario,
      nombre_campo: campo.nombre
    }));
  });

  const mensajes = {
    humedad: {
      bajo: 'La humedad se encuentra bajo los valores mínimos',
      alto: 'La humedad se encuentra por encima de los valores máximos'
    },
    temperatura: {
      bajo: 'La temperatura se encuentra bajo los valores mínimos',
      alto: 'La temperatura se encuentra por encima de los valores máximos'
    },
    conductividad: {
      bajo: 'La conductividad eléctrica se encuentra bajo los valores mínimos',
      alto: 'La conductividad se encuentra por encima de los valores máximos'
    }
  };

  camposUsuario.forEach(function (campo) {
    const rangos = datosRangos.find(function (rango) {
      return String(rango.id_campo) === String(campo.id);
    });
    if (!rangos) return;

    let ultimaMedicion = null;
    datosSensores.forEach(function (medicion) {
      if (medicion.id_dispositivo !== campo.id_dispositivo) return;
      if (!Number.isFinite(Date.parse(medicion.dia_hora))) return;
      if (!ultimaMedicion ||
          Date.parse(medicion.dia_hora) > Date.parse(ultimaMedicion.dia_hora)) {
        ultimaMedicion = medicion;
      }
    });
    if (!ultimaMedicion) return;

    ['humedad', 'temperatura', 'conductividad'].forEach(function (variable) {
      const rango = rangos[variable];
      const valor = ultimaMedicion.medidas_tierras[variable];
      const lado = valor < rango.valorminimo ? 'bajo' :
        valor > rango.valormaximo ? 'alto' : null;
      if (!lado) return;

      const clave = JSON.stringify([campo.id, ultimaMedicion.dia_hora, variable]);
      if (clavesExistentes.has(clave)) return;
      clavesExistentes.add(clave);

      notificaciones.push({
        id: clave,
        id_campo: campo.id,
        id_usuario: campo.id_usuario,
        nombre_campo: campo.nombre,
        id_dispositivo: campo.id_dispositivo,
        dia_hora: ultimaMedicion.dia_hora,
        variable: variable,
        valor: valor,
        mensaje: mensajes[variable][lado]
      });
    });
  });

  return notificaciones;
}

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