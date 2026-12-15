document.addEventListener('DOMContentLoaded', async function () {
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

  document.getElementById('boton-circulo').addEventListener('click', function () {
    window.location.href = PAGINAS.home;
  });
  document.getElementById('cerrar-sesion').addEventListener('click', cerrarSesion);

  try {
    const respuesta = await fetch(API_URL + '/api/auth/perfil?id_usuario=' + idUsuario);
    if (!respuesta.ok) {
      const datosError = await respuesta.json();
      throw new Error(datosError.message);
    }
    const datos = await respuesta.json();
    if (datos.usuario.nombredeusuario) {
      inputNombre.value = datos.usuario.nombredeusuario;
    }
    if (datos.usuario.email) {
      inputMail.value = datos.usuario.email;
    }
  } catch (err) {
    alert(err.message);
  }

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
  modal.addEventListener('click', function (e) {
    if (e.target === modal) cerrarModal();
  });

  document.getElementById('confirmar-eliminar').addEventListener('click', async function () {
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
        throw new Error(datosError.message);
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
