export const catalogos = {};

export function cargarCatalogos(vales) {
  const proveedores = new Map(vales.map(v => [v.provider, { id: v.provider, name: v.providerName, ruc: v.provider }]));
  const suministros = new Map(vales.map(v => [v.supply, { name: v.supplyName }]));
  const trabajadores = new Map(vales.map(v => [v.worker, { name: v.workerName }]));
  const unidades = new Map(vales.filter(v => v.unit).map(v => [v.unit, { plate: v.plate }]));

  Object.assign(catalogos, {
    providers: [...proveedores.values()].sort((a, b) => a.name.localeCompare(b.name, "es")),
    provider: clave => proveedores.get(clave),
    supply: clave => suministros.get(clave),
    worker: clave => trabajadores.get(clave),
    unit: clave => unidades.get(clave),
  });
}
