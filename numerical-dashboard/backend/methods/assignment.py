import pandas as pd
import numpy as np
from scipy.optimize import linear_sum_assignment
from data_loader import get_elegibles
def modelo_asignacion(
    top_productos: int = 8,
    top_proveedores: int = 8,
    codigo_productos: list[str] = None
) -> dict:
    """
    Asignación óptima proveedor → producto.
    Solo considera pares que realmente existen en los datos.
    Usa algoritmo húngaro sobre la submatriz densa resultante.
    """
    df = get_elegibles()
    df = df[df["PRECIO_TOTAL_CRC"] > 1]
    # ── Selección de productos ────────────────────────────────────────────────
    if not codigo_productos:
        top = (
            df.groupby("CODIGO_PRODUCTO")["CEDULA_PROVEEDOR"]
            .nunique()                          # productos con MÁS proveedores distintos
            .sort_values(ascending=False)
            .head(top_productos)
            .index.tolist()
        )
        df = df[df["CODIGO_PRODUCTO"].isin(top)]
    else:
        df = df[df["CODIGO_PRODUCTO"].isin(codigo_productos)]
    # ── Precio mediano por par proveedor-producto ────────────────────────────
    medianas = (
        df.groupby(["CEDULA_PROVEEDOR", "CODIGO_PRODUCTO"])["PRECIO_TOTAL_CRC"]
        .median()
        .reset_index()
        .rename(columns={"PRECIO_TOTAL_CRC": "precio_mediano"})
    )
    # ── Selección de proveedores con mayor cobertura de productos ─────────────
    cobertura = (
        medianas.groupby("CEDULA_PROVEEDOR")["CODIGO_PRODUCTO"]
        .nunique()
        .sort_values(ascending=False)
        .head(top_proveedores)
    )
    top_prov = cobertura.index.tolist()
    medianas = medianas[medianas["CEDULA_PROVEEDOR"].isin(top_prov)]
    productos = medianas["CODIGO_PRODUCTO"].unique().tolist()
    # ── Pivot: filas=proveedores, cols=productos ─────────────────────────────
    pivot = (
        medianas
        .pivot(index="CEDULA_PROVEEDOR", columns="CODIGO_PRODUCTO", values="precio_mediano")
    )
    # ── Densidad de la matriz ────────────────────────────────────────────────
    total_celdas   = pivot.shape[0] * pivot.shape[1]
    celdas_validas = pivot.notna().sum().sum()
    densidad_pct   = round(celdas_validas / total_celdas * 100, 2)
    # ── Asignación greedy: mejor proveedor disponible por producto ────────────
    # (más adecuado que húngaro cuando la matriz es dispersa)
    asignaciones    = []
    costo_total     = 0
    costo_sin_opt   = 0
    proveedores_usados = set()
    for producto in productos:
        col = pivot[producto].dropna().sort_values()
        if col.empty:
            continue
        # Costo de mercado = mediana mínima disponible para ese producto
        precio_min_mercado = float(col.iloc[0])
        costo_sin_opt += precio_min_mercado
        # Mejor proveedor disponible
        precio_optimo   = float(col.iloc[0])
        prov_optimo     = col.index[0]
        asignaciones.append({
            "proveedor":            prov_optimo,
            "codigo_producto":      producto,
            "descripcion_corta":    producto[-12:],
            "precio_mediano_crc":   round(precio_optimo, 2),
            "precio_minimo_mercado": round(precio_min_mercado, 2),
            "competidores":         len(col),
            "es_unico_proveedor":   bool(len(col) == 1),
        })
        costo_total += precio_optimo
        proveedores_usados.add(prov_optimo)
    ahorro = costo_sin_opt - costo_total
    # ── Intentar húngaro solo si la matriz es suficientemente densa (>50%) ───
    resultado_hungaro = None
    if densidad_pct >= 50 and pivot.shape[0] >= pivot.shape[1]:
        max_val = float(pivot.max().max()) * 10
        matriz  = pivot.fillna(max_val).values
        filas_opt, cols_opt = linear_sum_assignment(matriz)
        costo_hungaro = sum(
            float(pivot.iloc[f, c])
            if not pd.isna(pivot.iloc[f, c]) else max_val
            for f, c in zip(filas_opt, cols_opt)
        )
        resultado_hungaro = {
            "aplicable":     True,
            "costo_optimo":  round(costo_hungaro, 2),
            "asignaciones": [
                {
                    "proveedor":       pivot.index[f],
                    "producto":        pivot.columns[c][-12:],
                    "precio_mediano":  round(float(pivot.iloc[f, c]), 2)
                                       if not pd.isna(pivot.iloc[f, c]) else None,
                }
                for f, c in zip(filas_opt, cols_opt)
            ]
        }
    else:
        resultado_hungaro = {
            "aplicable": False,
            "razon":     f"Matriz muy dispersa ({densidad_pct}% de celdas con datos). Se usó asignación greedy.",
        }
    # ── Matriz para heatmap ──────────────────────────────────────────────────
    matriz_json = []
    for prov in pivot.index:
        fila = {"proveedor": prov}
        for prod in pivot.columns:
            val = pivot.loc[prov, prod]
            fila[prod[-12:]] = round(float(val), 2) if not pd.isna(val) else None
        matriz_json.append(fila)
    return {
        "metodo_principal":    "Asignación greedy (mejor proveedor por producto)",
        "algoritmo_hungaro":   resultado_hungaro,
        "densidad_matriz_pct": densidad_pct,
        "total_productos":     len(productos),
        "total_proveedores":   len(top_prov),
        "costo_total_optimo":  round(costo_total, 2),
        "costo_referencia":    round(costo_sin_opt, 2),
        "ahorro_total":        round(ahorro, 2),
        "ahorro_pct":          round(ahorro / costo_sin_opt * 100, 2) if costo_sin_opt > 0 else 0,
        "asignaciones":        asignaciones,
        "matriz_costos":       matriz_json,
        "productos":           [p[-12:] for p in productos],
        "proveedores":         top_prov,
    }
def comparativa_proveedor_producto(
    cedula_proveedor: str,
    top_n: int = 10
) -> dict:
    """
    Para un proveedor específico, muestra en qué productos
    es el más competitivo del mercado.
    """
    df = get_elegibles()
    df = df[df["PRECIO_TOTAL_CRC"] > 1]
    medianas = (
        df.groupby(["CODIGO_PRODUCTO", "CEDULA_PROVEEDOR"])["PRECIO_TOTAL_CRC"]
        .median()
        .reset_index()
        .rename(columns={"PRECIO_TOTAL_CRC": "precio_mediano"})
    )
    minimos = (
        medianas.groupby("CODIGO_PRODUCTO")["precio_mediano"]
        .min()
        .reset_index()
        .rename(columns={"precio_mediano": "precio_minimo_mercado"})
    )
    prov_df = medianas[medianas["CEDULA_PROVEEDOR"] == cedula_proveedor]
    if prov_df.empty:
        return {"error": f"Proveedor {cedula_proveedor} no encontrado"}
    resultado = prov_df.merge(minimos, on="CODIGO_PRODUCTO")
    resultado["es_mejor_precio"] = (
        resultado["precio_mediano"] == resultado["precio_minimo_mercado"]
    )
    resultado["diferencia_pct"] = round(
        (resultado["precio_mediano"] - resultado["precio_minimo_mercado"])
        / resultado["precio_minimo_mercado"] * 100, 2
    )
    mejores = (
        resultado[resultado["es_mejor_precio"]]
        .sort_values("precio_mediano")
        .head(top_n)
        .round(2)
    )
    return {
        "proveedor":              cedula_proveedor,
        "total_productos_oferta": len(resultado),
        "productos_mejor_precio": len(resultado[resultado["es_mejor_precio"]]),
        "pct_mejor_precio":       round(
            len(resultado[resultado["es_mejor_precio"]]) / len(resultado) * 100, 2
        ),
        "detalle": mejores.to_dict(orient="records"),
    }