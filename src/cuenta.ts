// Las cuentas de publicador entran con su teléfono. Por dentro, Supabase necesita un correo:
// se arma uno interno con el teléfono, que no existe ni recibe nada.
const DOMINIO = "@telefono.congregacion.invalid";

export const soloDigitos = (t: string) => t.replace(/\D/g, "");
export const correoDeTelefono = (telefono: string) => soloDigitos(telefono) + DOMINIO;
// Lo que se escribe en "Correo o teléfono": con @ es un correo; si no, un teléfono
export const correoParaEntrar = (usuario: string) => {
  const u = usuario.trim();
  return u.includes("@") ? u : correoDeTelefono(u);
};
// Para mostrar una cuenta: el teléfono si es de las registradas con teléfono, o su correo
export const usuarioVisible = (correo: string) => (correo.endsWith(DOMINIO) ? correo.slice(0, -DOMINIO.length) : correo);
export const esCuentaDeTelefono = (correo: string) => correo.endsWith(DOMINIO);
