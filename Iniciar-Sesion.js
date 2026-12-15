document.addEventListener("DOMContentLoaded", function () {
  configurarVisibilidadContrasena("contra", "alternar-contra");
  const inputUsuario = document.getElementById("usuario");
  const inputContra = document.getElementById("contra");
  const botonContinuar = document.getElementById("boton-continuar");

  botonContinuar.addEventListener("click", async function (e) {
    e.preventDefault();
    const usuario = inputUsuario.value.trim();
    const contra = inputContra.value;
    if (!usuario || !contra) {
      alert("Completá usuario y contraseña");
      return;
    }
    try {
      const respuesta = await fetch(API_URL + "/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email_o_usuario: usuario,
          contraseña: contra
        })
      });

      if (!respuesta.ok) {
        const datosError = await respuesta.json();
        let mensajeError = "Error HTTP: " + respuesta.status;
        if (datosError.message) {
          mensajeError = datosError.message;
        }
        throw new Error(mensajeError);
      }

      const datos = await respuesta.json();
      guardarSesion(datos.id_usuario);
      window.location.href = PAGINAS.home;
    } catch (err) {
      alert(err.message);
    }
  });
});
