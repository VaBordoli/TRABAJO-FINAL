document.addEventListener('DOMContentLoaded', async () => {
  const idUsuario = requerirSesion();
  if (!idUsuario) return;

  const inputNombre = document.getElementById('nombre-usuario');
  const inputMail = document.getElementById('mail-usuario');
  const inputContra = document.getElementById('contra-usuario');

  // Los datos se muestran solo para lectura; se editan en otras paginas.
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
    const datos = await pedir(API_URL + '/api/auth/perfil?id_usuario=' + idUsuario);
    inputNombre.value = datos.usuario.nombredeusuario || '';
    inputMail.value = datos.usuario.email || '';
  } catch (err) {
    alert(err.message);
  }

  // Modal para eliminar la cuenta.
  const modal = document.getElementById('modal-eliminar');
  const inputConfirmar = document.getElementById('contra-confirmar');
  const restablecerVisibilidad = configurarVisibilidadContrasena(
    'contra-confirmar',
    'alternar-contra-confirmar'
  );
  const mensaje = document.getElementById('mensaje-eliminar');

  function abrirModal() {
    restablecerVisibilidad();
    inputConfirmar.value = '';
    mensaje.textContent = '';
    modal.hidden = false;
  }
  function cerrarModal() {
    modal.hidden = true;
    inputConfirmar.value = '';
  }

  document.getElementById('eliminar-cuenta').addEventListener('click', abrirModal);
  document.getElementById('cancelar-eliminar').addEventListener('click', cerrarModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) cerrarModal();
  });

  document.getElementById('confirmar-eliminar').addEventListener('click', async () => {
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
        throw new Error(datosError.message || 'Error HTTP: ' + respuesta.status);
      }

      localStorage.removeItem(CLAVE_SESION);
      window.location.href = PAGINAS.bienvenida;
    } catch (err) {
      if (err.message.toLowerCase().includes('contraseña')) {
        mensaje.textContent = 'La contraseña no coincide';
      } else {
        mensaje.textContent = err.message;
      }
    }
  });
});
