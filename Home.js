document.addEventListener('DOMContentLoaded', function () {
  const idUsuario = requerirSesion();
  if (!idUsuario) return;

  const listaGrande = document.querySelector('.lista-grande');
  const listaChica = document.querySelector('.lista-chica');
  const botonAgregar = document.getElementById('boton-agregar');
  const botonEliminar = document.getElementById('boton-eliminar');
  const botonInformacion = document.getElementById('boton-informacion');
  const botonEditar = document.getElementById('boton-editar');
  const botonCirculo = document.getElementById('boton-circulo');
  const modal = document.getElementById('modal-notificacion');
  const datosModal = document.getElementById('datos-notificacion');

  let campos = [];
  let notificaciones = [];
  let visibles = [];

  function deseleccionar() {
    document.querySelectorAll('.lista-grande .item-lista').forEach(function (item) {
      item.classList.remove('seleccionado');
    });
    [botonEliminar, botonInformacion, botonEditar].forEach(function (boton) {
      boton.classList.add('deshabilitado');
    });
  }

  function campoSeleccionado() {
    const item = document.querySelector('.lista-grande .item-lista.seleccionado');
    if (!item) {
      return null;
    }
    const idSeleccionado = item.dataset.id;
    let campo = null;
    campos.forEach(function (c) {
      if (String(c.id) === idSeleccionado) {
        campo = c;
      }
    });
    return campo;
  }

  function crearListaGrande() {
    listaGrande.innerHTML = '';
    campos.forEach(function (campo) {
      const item = document.createElement('li');
      item.className = 'item-lista';
      item.dataset.id = campo.id;

      const marca = document.createElement('button');
      marca.type = 'button';
      marca.className = 'marca';

      const linea = document.createElement('input');
      linea.className = 'linea';
      linea.readOnly = true;
      linea.value = campo.nombre;

      const seleccion = document.createElement('div');
      seleccion.className = 'pildora-seleccion';

      item.append(marca, linea, seleccion);
      listaGrande.appendChild(item);
    });
    deseleccionar();
  }

  listaGrande.addEventListener('click', function (e) {
    const item = e.target.closest('.item-lista');
    if (!item) return;
    document.querySelectorAll('.lista-grande .item-lista').forEach(function (i) {
      i.classList.remove('seleccionado');
    });
    item.classList.add('seleccionado');
    [botonEliminar, botonInformacion, botonEditar].forEach(function (boton) {
      boton.classList.remove('deshabilitado');
    });
  });

  document.addEventListener('click', function (e) {
    if (!listaGrande.contains(e.target)) deseleccionar();
  });

  function claveDescarte(n) {
    return 'oculta:' + idUsuario + '|' + n.id_dispositivo + '|' + n.dia_hora + '|' + n.variable;
  }

  function nombreDelCampo(idDispositivo) {
    let nombre = idDispositivo;
    campos.forEach(function (campo) {
      if (campo.id_dispositivo === idDispositivo) {
        nombre = campo.nombre;
      }
    });
    return nombre;
  }

  function crearListaNotificaciones() {
    visibles = notificaciones.filter(function (n) { return !localStorage.getItem(claveDescarte(n)); });
    visibles.reverse();

    listaChica.innerHTML = '';

    const encabezado = document.createElement('li');
    encabezado.className = 'item-lista item-encabezado';
    const titulo = document.createElement('div');
    titulo.className = 'linea';
    titulo.textContent = 'Panel de Notificaciones';
    encabezado.appendChild(titulo);
    listaChica.appendChild(encabezado);

    visibles.forEach(function (n, i) {
      const item = document.createElement('li');
      item.className = 'item-lista';

      const marca = document.createElement('div');
      marca.className = 'marca';

      const texto = document.createElement('button');
      texto.type = 'button';
      texto.className = 'linea notificacion';
      texto.textContent = 'Parcela "' + nombreDelCampo(n.id_dispositivo) + '": ' + n.mensaje;

      const botonBorrar = document.createElement('button');
      botonBorrar.type = 'button';
      botonBorrar.className = 'borrar-notificacion';
      botonBorrar.textContent = '✕';

      texto.dataset.i = i;
      botonBorrar.dataset.i = i;

      item.append(marca, texto, botonBorrar);
      listaChica.appendChild(item);
    });
  }

  function cerrarModal() {
    modal.hidden = true;
    datosModal.replaceChildren();
  }

  function abrirModal(notificacion) {
    const detalles = [
      ['Parcela', nombreDelCampo(notificacion.id_dispositivo)],
      ['Fecha y hora', notificacion.dia_hora],
      ['Variable', notificacion.variable],
      ['Valor', notificacion.valor],
      ['Mensaje', notificacion.mensaje]
    ];

    datosModal.replaceChildren();
    detalles.forEach(function (par) {
      const dt = document.createElement('dt');
      dt.textContent = par[0];
      const dd = document.createElement('dd');
      if (par[1] === null || par[1] === undefined || par[1] === '') {
        dd.textContent = '—';
      } else {
        dd.textContent = par[1];
      }
      datosModal.append(dt, dd);
    });
    modal.hidden = false;
  }

  listaChica.addEventListener('click', function (e) {
    const botonBorrar = e.target.closest('.borrar-notificacion');
    if (botonBorrar) {
      if (!confirm('¿Ocultar esta notificación?')) return;
      const n = visibles[Number(botonBorrar.dataset.i)];
      if (n) localStorage.setItem(claveDescarte(n), 'si');
      crearListaNotificaciones();
      return;
    }

    const boton = e.target.closest('.notificacion');
    if (!boton) return;
    const n = visibles[Number(boton.dataset.i)];
    if (n) abrirModal(n);
  });

  document.getElementById('cerrar-modal-notificacion').addEventListener('click', cerrarModal);
  modal.addEventListener('click', function (e) {
    if (e.target === modal) cerrarModal();
  });

  async function actualizarNotificaciones() {
    try {
      notificaciones = await pedirNotificaciones();
    } catch (error) {
      console.error('No se pudieron leer las notificaciones', error);
    }
    crearListaNotificaciones();
  }

  botonAgregar.addEventListener('click', function () {
    window.location.href = PAGINAS.agregar;
  });

  botonEliminar.addEventListener('click', async function () {
    const campo = campoSeleccionado();
    if (!campo) return;
    if (!confirm('¿Estás seguro de eliminar esta parcela?')) return;
    try {
      const respuesta = await fetch(API_URL + '/api/campos/' + campo.id + '?id_usuario=' + idUsuario, {
        method: 'DELETE'
      });
      if (!respuesta.ok) {
        const datosError = await respuesta.json();
        let mensajeError = 'Error HTTP: ' + respuesta.status;
        if (datosError.message) {
          mensajeError = datosError.message;
        }
        throw new Error(mensajeError);
      }
      campos = await listarCampos();
      crearListaGrande();
      actualizarNotificaciones();
    } catch (err) {
      alert(err.message);
    }
  });

  botonInformacion.addEventListener('click', function () {
    const campo = campoSeleccionado();
    if (!campo) return;
    window.location.href = PAGINAS.campo + '?id=' + campo.id +
      '&parcela=' + encodeURIComponent(campo.nombre) +
      '&dispositivo=' + encodeURIComponent(campo.id_dispositivo);
  });

  botonEditar.addEventListener('click', function () {
    const campo = campoSeleccionado();
    if (!campo) return;
    window.location.href = PAGINAS.editar + '?id=' + campo.id;
  });

  botonCirculo.addEventListener('click', function () {
    window.location.href = PAGINAS.perfil;
  });

  (async function () {
    try {
      campos = await listarCampos();
    } catch (err) {
      alert(err.message);
    }
    crearListaGrande();
    actualizarNotificaciones();
  })();

  setInterval(actualizarNotificaciones, 5000);
});
