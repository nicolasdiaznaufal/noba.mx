/* ===== SUPUESTOS: TODOS SON PLACEHOLDERS, REEMPLAZAR CON DATOS REALES DE NOBA ===== */
window.NOBA_CONFIG = {
  isPlaceholder: true,                          // el gate de lanzamiento falla mientras sea true
  turnstileSiteKey: "[[PLACEHOLDER: Turnstile site key]]",
  avisoVersion: "2026-12-12",
  whatsappNumber: "525611112738",
  tarifaMXNporKWh: { casa: 3.2, empresa: 3.0 }, // costo promedio por kWh (supuesto)
  panelWatts: 550,                              // potencia por panel (supuesto)
  horasSolPico: 5,                              // horas sol pico/día (supuesto)
  eficiencia: 0.8,                              // pérdidas del sistema (supuesto)
  coberturaConsumo: 0.9,                        // % del consumo que cubre el sistema
  precioPorKWp: { min: 17000, max: 24000 },     // MXN por kWp instalado (supuesto)
  financiamiento: { meses: 48, tasaAnual: 0.18 } // (supuesto)
};
