import axios from "axios";
const api = axios.create({
  baseURL: "http://localhost:8000",
});
// ── Summary ───────────────────────────────────────────────────────────────────
export const getSummary = () => api.get("/summary").then(r => r.data);
// ── Descriptive ───────────────────────────────────────────────────────────────
export const getTopProductos    = (top = 10) => api.get(`/descriptive/top-productos?top=${top}`).then(r => r.data);
export const getTopProveedores  = (top = 10) => api.get(`/descriptive/top-proveedores?top=${top}`).then(r => r.data);
export const getInstituciones   = ()         => api.get("/descriptive/instituciones").then(r => r.data);
export const getComparativa     = (codigo)   => api.get(`/descriptive/comparativa/${codigo}`).then(r => r.data);
// ── Probability ───────────────────────────────────────────────────────────────
export const getDistribucion    = (codigo = null) =>
  api.get("/probability/distribucion", { params: codigo ? { codigo_producto: codigo } : {} }).then(r => r.data);
export const getProbabilidad    = (precio, codigo = null) =>
  api.get("/probability/probabilidad", {
    params: { precio, ...(codigo ? { codigo_producto: codigo } : {}) }
  }).then(r => r.data);
// ── Forecasting ───────────────────────────────────────────────────────────────
export const getSerie           = (codigo = null) =>
  api.get("/forecast/serie", { params: codigo ? { codigo_producto: codigo } : {} }).then(r => r.data);
export const getPromedioMovil   = (ventana = 3, codigo = null) =>
  api.get("/forecast/promedio-movil", {
    params: { ventana, ...(codigo ? { codigo_producto: codigo } : {}) }
  }).then(r => r.data);
export const getRegresion       = (codigo = null) =>
  api.get("/forecast/regresion", { params: codigo ? { codigo_producto: codigo } : {} }).then(r => r.data);
export const getSuavizacion     = (codigo = null) =>
  api.get("/forecast/suavizacion", { params: codigo ? { codigo_producto: codigo } : {} }).then(r => r.data);
// ── Linear Programming ────────────────────────────────────────────────────────
export const getSeleccionProveedor = (codigo, cantidad = null) =>
  api.get("/lp/seleccion-proveedor", {
    params: { codigo_producto: codigo, ...(cantidad ? { cantidad_requerida: cantidad } : {}) }
  }).then(r => r.data);
// ── Assignment ────────────────────────────────────────────────────────────────
export const getAsignacion      = (top_productos = 8, top_proveedores = 8) =>
  api.get("/assignment/modelo", { params: { top_productos, top_proveedores } }).then(r => r.data);
export const getComparativaProveedor = (cedula, top_n = 10) =>
  api.get(`/assignment/proveedor/${cedula}`, { params: { top_n } }).then(r => r.data);
// ── Simulation ────────────────────────────────────────────────────────────────
export const getSimTipoCambio   = (variaciones = "-20,-10,0,10,20", codigo = null) =>
  api.get("/simulation/tipo-cambio", {
    params: { variaciones, ...(codigo ? { codigo_producto: codigo } : {}) }
  }).then(r => r.data);
export const getSimDescuento    = (descuentos = "0,5,10,15,20", codigo = null) =>
  api.get("/simulation/descuento", {
    params: { descuentos, ...(codigo ? { codigo_producto: codigo } : {}) }
  }).then(r => r.data);
export const getSimMontecarlo   = (n = 5000, codigo = null) =>
  api.get("/simulation/montecarlo", {
    params: { n, ...(codigo ? { codigo_producto: codigo } : {}) }
  }).then(r => r.data);