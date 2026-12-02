let perfil;
let zonalesDeJefatura = [];

export function cargarPerfil(cuenta) {
  const nombreZonal = codigo => cuenta.zonales.find(zona => zona.id_zona === codigo)?.nom_zona;
  zonalesDeJefatura = cuenta.roles
    .filter(rol => rol.codigo_rol === "JEFE")
    .map(rol => rol.cod_zonal);

  perfil = {
    name: cuenta.nombre,
    initials: cuenta.nombre.split(" ").slice(0, 2).map(nombre => nombre[0]).join(""),
    roles: cuenta.roles.map(rol => ({
      label: rol.codigo_rol === "JEFE" ? "Jefatura" : "Operativo",
      zone: nombreZonal(rol.cod_zonal),
    })),
    allow: zonalesDeJefatura.length ? ["autorizacion"] : [],
    actor: cuenta.actor,
  };
}

const can = accion => perfil?.allow.includes(accion) ?? false;

export const permisos = {
  get current() { return perfil; },
  can,
  eligible: (accion, vale) => !!vale && can(accion) && vale.state === 0 &&
    zonalesDeJefatura.includes(vale.zoneCode) && vale.registeredActor !== perfil.actor,
};
