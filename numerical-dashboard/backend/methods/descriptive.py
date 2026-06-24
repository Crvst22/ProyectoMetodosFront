import pandas as pd
from data_loader import get_all, get_elegibles
def resumen_por_producto(filtro: dict = None) -> list[dict]:
    """
    Estadística descriptiva agrupada por producto.
    """
    df = _aplicar_filtro(get_elegibles(), filtro)
    resumen = (
        df.groupby(["CODIGO_PRODUCTO", "DESCRIPCION_PRODUCTO"])["PRECIO_TOTAL_CRC"]
        .agg(
            media="mean",
            mediana="median",
            desviacion_std="std",
            precio_minimo="min",
            precio_maximo="max",
            cantidad_ofertas="count"
        )
        .reset_index()
        .round(2)
    )
    return resumen.to_dict(orient="records")
def resumen_por_proveedor(filtro: dict = None) -> list[dict]:
    """
    Estadística descriptiva agrupada por proveedor.
    """
    df = _aplicar_filtro(get_elegibles(), filtro)
    resumen = (
        df.groupby("CEDULA_PROVEEDOR")
        .agg(
            total_ofertas=("PRECIO_TOTAL_CRC", "count"),
            precio_promedio=("PRECIO_TOTAL_CRC", "mean"),
            precio_minimo=("PRECIO_TOTAL_CRC", "min"),
            precio_maximo=("PRECIO_TOTAL_CRC", "max"),
            monto_total=("MONTO_LINEA_CRC", "sum"),
            total_productos=("CODIGO_PRODUCTO", "nunique"),
        )
        .reset_index()
        .round(2)
    )
    return resumen.to_dict(orient="records")
def resumen_por_institucion(filtro: dict = None) -> list[dict]:
    """
    Estadística descriptiva agrupada por institución.
    """
    df = _aplicar_filtro(get_all(), filtro)
    resumen = (
        df.groupby(["CEDULA_INSTITUCION", "INSTITUCION"])
        .agg(
            total_ofertas=("PRECIO_TOTAL_CRC", "count"),
            pct_elegibles=("ELEGIBLE", lambda x: round((x == "SI").sum() / len(x) * 100, 2)),
            monto_total=("MONTO_LINEA_CRC", "sum"),
            total_proveedores=("CEDULA_PROVEEDOR", "nunique"),
            total_productos=("CODIGO_PRODUCTO", "nunique"),
        )
        .reset_index()
        .round(2)
    )
    return resumen.to_dict(orient="records")
def comparativa_precios_por_producto(codigo_producto: str) -> list[dict]:
    """
    Para un producto específico, compara precios entre todos los proveedores.
    """
    df = get_elegibles()
    df = df[df["CODIGO_PRODUCTO"] == codigo_producto]
    if df.empty:
        return []
    resultado = (
        df.groupby("CEDULA_PROVEEDOR")["PRECIO_TOTAL_CRC"]
        .agg(
            precio_promedio="mean",
            precio_minimo="min",
            precio_maximo="max",
            cantidad_ofertas="count"
        )
        .reset_index()
        .sort_values("precio_promedio")
        .round(2)
    )
    return resultado.to_dict(orient="records")
def top_productos_mas_ofertados(top_n: int = 10) -> list[dict]:
    df = get_elegibles()
    resultado = (
        df.groupby(["CODIGO_PRODUCTO", "DESCRIPCION_PRODUCTO"])
        .size()
        .reset_index(name="total_ofertas")
        .sort_values("total_ofertas", ascending=False)
        .head(top_n)
    )
    return resultado.to_dict(orient="records")
def top_proveedores_mas_activos(top_n: int = 10) -> list[dict]:
    df = get_elegibles()
    resultado = (
        df.groupby("CEDULA_PROVEEDOR")
        .agg(
            total_ofertas=("CODIGO_PRODUCTO", "count"),
            total_productos=("CODIGO_PRODUCTO", "nunique"),
            monto_total=("MONTO_LINEA_CRC", "sum"),
        )
        .reset_index()
        .sort_values("total_ofertas", ascending=False)
        .head(top_n)
        .round(2)
    )
    return resultado.to_dict(orient="records")
# ── Filtro dinámico ───────────────────────────────────────────────────────────
def _aplicar_filtro(df: pd.DataFrame, filtro: dict) -> pd.DataFrame:
    if not filtro:
        return df
    if filtro.get("institucion"):
        df = df[df["CEDULA_INSTITUCION"] == filtro["institucion"]]
    if filtro.get("proveedor"):
        df = df[df["CEDULA_PROVEEDOR"] == filtro["proveedor"]]
    if filtro.get("codigo_producto"):
        df = df[df["CODIGO_PRODUCTO"] == filtro["codigo_producto"]]
    if filtro.get("fecha_inicio"):
        df = df[df["FECHA_PRESENTA_OFERTA"] >= filtro["fecha_inicio"]]
    if filtro.get("fecha_fin"):
        df = df[df["FECHA_PRESENTA_OFERTA"] <= filtro["fecha_fin"]]
    if filtro.get("moneda"):
        df = df[df["TIPO_MONEDA"] == filtro["moneda"]]
    return df