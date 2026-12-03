document.addEventListener('DOMContentLoaded', async () => {
  const idUsuario = requerirSesion();
  if (!idUsuario) return;

  const inputNombre = document.getElementById('nombre-usuario');
  const inputMail = document.getElementById('mail-usuario');
  const inputContra = document.getElementById('contra-usuario');

  inputNombre.readOnly = true;
  inputMail.readOnly = true;
  inputContra.readOnly = true;
  inputContra.value = '';
  inputContra.placeholder = '••••••••';

  document.getElementById('boton-circulo').addEventListener('click', () => {
    window.location.href = PAGINAS.home;
  });
  document.getElementById('cerrar-sesion').addEventListener('click', cerrarSesion);

  try {
    const parametros = new URLSearchParams();
    parametros.set('id_usuario', idUsuario);

    const respuesta = await fetch(API_URL + '/api/auth/perfil?' + parametros.toString());
    if (!respuesta.ok) {
      const datosError = await respuesta.json();
      const error = new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
      error.status = respuesta.status;
      throw error;
    }

    const datos = await respuesta.json();
    inputNombre.value = datos.usuario.nombredeusuario || '';
    inputMail.value = datos.usuario.email || '';
  } catch (err) {
    alert(err.message);
    if (err.status === 404) cerrarSesion();
  }

  const botonEliminar = document.getElementById('eliminar-cuenta');
  const modal = document.getElementById('modal-eliminar');
  const inputConfirmar = document.getElementById('contra-confirmar');
  const restablecerVisibilidad = configurarVisibilidadContrasena(
    'contra-confirmar',
    'alternar-contra-confirmar'
  );
  const mensaje = document.getElementById('mensaje-eliminar');
  const botonCancelar = document.getElementById('cancelar-eliminar');
  const botonConfirmar = document.getElementById('confirmar-eliminar');

  function abrirModal() {
    restablecerVisibilidad();
    inputConfirmar.value = '';
    mensaje.textContent = '';
    modal.hidden = false;
    inputConfirmar.focus();
  }
  function cerrarModal() {
    restablecerVisibilidad();
    modal.hidden = true;
    inputConfirmar.value = '';
  }

  botonEliminar.addEventListener('click', abrirModal);
  botonCancelar.addEventListener('click', cerrarModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) cerrarModal();
  });

  botonConfirmar.addEventListener('click', async () => {
    const ingresada = inputConfirmar.value;
    if (!ingresada) {
      mensaje.textContent = 'Ingresá tu contraseña';
      return;
    }
    try {
      const respuesta = await fetch(API_URL + '/api/auth/usuario', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id_usuario: idUsuario,
          contraseña: ingresada
        })
      });

      if (!respuesta.ok) {
        const datosError = await respuesta.json();
        const error = new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
        error.status = respuesta.status;
        throw error;
      }

      localStorage.removeItem(CLAVE_SESION);
      window.location.href = PAGINAS.bienvenida;
    } catch (err) {
      if (err.status === 401) {
        mensaje.textContent = 'La contraseña no coincide';
      } else {
        mensaje.textContent = err.message;
      }
    }
  });
});