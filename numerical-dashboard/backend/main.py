from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from data_loader import get_summary
from methods.descriptive import (
    resumen_por_producto,
    resumen_por_proveedor,
    resumen_por_institucion,
    comparativa_precios_por_producto,
    top_productos_mas_ofertados,
    top_proveedores_mas_activos,
)
from methods.probability import distribucion_precios, probabilidad_menor_a
from methods.forecasting import (
    serie_temporal_precios,
    promedio_movil,
    regresion_lineal,
    suavizacion_exponencial,
)
from methods.linear_programming import (
    seleccion_optima_proveedores,
    minimizar_costo_multiproducto,
)
from methods.assignment import modelo_asignacion, comparativa_proveedor_producto
from methods.simulation import (
    simulacion_variacion_tipo_cambio,
    simulacion_variacion_descuento,
    simulacion_montecarlo,
    comparacion_escenarios,
)



app = FastAPI(title="Numerical Dashboard API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.get("/")
def root():
    return {"status": "ok", "message": "API funcionando"}
@app.get("/summary")
def summary():
    return get_summary()
@app.get("/descriptive/productos")
def desc_productos():
    return resumen_por_producto()
@app.get("/descriptive/proveedores")
def desc_proveedores():
    return resumen_por_proveedor()
@app.get("/descriptive/instituciones")
def desc_instituciones():
    return resumen_por_institucion()
@app.get("/descriptive/comparativa/{codigo_producto}")
def desc_comparativa(codigo_producto: str):
    return comparativa_precios_por_producto(codigo_producto)
@app.get("/descriptive/top-productos")
def desc_top_productos(top: int = 10):
    return top_productos_mas_ofertados(top)
@app.get("/descriptive/top-proveedores")
def desc_top_proveedores(top: int = 10):
    return top_proveedores_mas_activos(top)
@app.get("/probability/distribucion")
def prob_distribucion(codigo_producto: str = None, bins: int = 30):
    return distribucion_precios(codigo_producto, bins)
@app.get("/probability/probabilidad")
def prob_menor_a(precio: float, codigo_producto: str = None):
    return probabilidad_menor_a(precio, codigo_producto)
@app.get("/forecast/serie")
def forecast_serie(codigo_producto: str = None):
    return serie_temporal_precios(codigo_producto)
@app.get("/forecast/promedio-movil")
def forecast_promedio_movil(codigo_producto: str = None, ventana: int = 3):
    return promedio_movil(codigo_producto, ventana)
@app.get("/forecast/regresion")
def forecast_regresion(codigo_producto: str = None):
    return regresion_lineal(codigo_producto)
@app.get("/forecast/suavizacion")
def forecast_suavizacion(codigo_producto: str = None):
    return suavizacion_exponencial(codigo_producto)
@app.get("/lp/seleccion-proveedor")
def lp_seleccion(codigo_producto: str, cantidad_requerida: float = None):
    return seleccion_optima_proveedores(codigo_producto, cantidad_requerida)
@app.post("/lp/multiproducto")
def lp_multiproducto(productos: list[str]):
    return minimizar_costo_multiproducto(productos)
@app.get("/assignment/modelo")
def assignment_modelo(top_productos: int = 8, top_proveedores: int = 8):
    return modelo_asignacion(top_productos, top_proveedores)
@app.post("/assignment/modelo-custom")
def assignment_custom(productos: list[str], top_proveedores: int = 8):
    return modelo_asignacion(codigo_productos=productos, top_proveedores=top_proveedores)
@app.get("/assignment/proveedor/{cedula}")
def assignment_proveedor(cedula: str, top_n: int = 10):
    return comparativa_proveedor_producto(cedula, top_n)
@app.get("/simulation/tipo-cambio")
def sim_tipo_cambio(
    codigo_producto: str = None,
    variaciones: str = "-20,-10,0,10,20"
):
    vars_list = [float(v) for v in variaciones.split(",")]
    return simulacion_variacion_tipo_cambio(vars_list, codigo_producto)
@app.get("/simulation/descuento")
def sim_descuento(
    codigo_producto: str = None,
    descuentos: str = "0,5,10,15,20"
):
    desc_list = [float(d) for d in descuentos.split(",")]
    return simulacion_variacion_descuento(desc_list, codigo_producto)
@app.get("/simulation/montecarlo")
def sim_montecarlo(codigo_producto: str = None, n: int = 10000):
    return simulacion_montecarlo(n, codigo_producto)
@app.get("/simulation/escenarios")
def sim_escenarios(codigo_producto: str = None):
    return comparacion_escenarios(codigo_producto)