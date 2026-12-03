document.addEventListener("DOMContentLoaded", function () {
  configurarVisibilidadContrasena("contra", "alternar-contra");
  const botonContinuar = document.querySelector(".enlace-boton-chico");

  botonContinuar.addEventListener("click", async function (e) {
    e.preventDefault();
    const email = document.getElementById("mail").value.trim();
    const nombredeusuario = document.getElementById("nUsuario").value.trim();
    const contraseña = document.getElementById("contra").value;
    if (!email || !nombredeusuario || !contraseña) {
      alert("Completá mail, usuario y contraseña");
      return;
    }
    try {
      const respuesta = await fetch(API_URL + "/api/auth/registro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, nombredeusuario, contraseña })
      });

      if (!respuesta.ok) {
        const datosError = await respuesta.json();
        throw new Error(datosError.message || "Error HTTP: " + respuesta.status);
      }

      const datos = await respuesta.json();
      guardarSesion(datos.id_usuario);
      window.location.href = PAGINAS.home;
    } catch (err) {
      alert(err.message);
    }
  });
});