import pandas as pd
import numpy as np
from pulp import (
    LpProblem, LpMinimize, LpVariable,
    lpSum, value, LpStatus, PULP_CBC_CMD
)
from data_loader import get_elegibles
def seleccion_optima_proveedores(
    codigo_producto: str,
    cantidad_requerida: float = None
) -> dict:
    df = get_elegibles()
    df = df[df["CODIGO_PRODUCTO"] == codigo_producto]
    df = df[df["PRECIO_TOTAL_CRC"] > 1]
    if df.empty:
        return {"error": "Producto no encontrado o sin ofertas elegibles"}
    # Agrupar por proveedor
    mejores = (
        df.groupby("CEDULA_PROVEEDOR")["PRECIO_TOTAL_CRC"]
        .agg(
            precio_mediano="median",
            precio_minimo="min",
            precio_promedio="mean",
            cantidad_ofertas="count"
        )
        .reset_index()
    )
    # Solo proveedores con al menos 2 ofertas (más confiables)
    # Si no hay suficientes, usar todos
    mejores_filtrado = mejores[mejores["cantidad_ofertas"] >= 2]
    if len(mejores_filtrado) >= 3:
        mejores = mejores_filtrado
    # Cantidad máxima por proveedor
    cantidades = (
        df.groupby("CEDULA_PROVEEDOR")["CANTIDAD_OFERTADA"]
        .max()
        .reset_index()
        .rename(columns={"CANTIDAD_OFERTADA": "cantidad_maxima"})
    )
    mejores = mejores.merge(cantidades, on="CEDULA_PROVEEDOR")
    if cantidad_requerida:
        mejores = mejores[mejores["cantidad_maxima"] >= cantidad_requerida]
        if mejores.empty:
            return {"error": "Ningún proveedor puede cubrir la cantidad requerida"}
    mejores = mejores.sort_values("precio_mediano").round(2)
    proveedores = mejores["CEDULA_PROVEEDOR"].tolist()
    precios     = mejores["precio_mediano"].tolist()
    cantidades  = mejores["cantidad_maxima"].tolist()
    # ── Modelo PL ─────────────────────────────────────────────────────────────
    modelo = LpProblem("seleccion_proveedor", LpMinimize)
    x = [LpVariable(f"x_{i}", cat="Binary") for i in range(len(proveedores))]
    modelo += lpSum(precios[i] * x[i] for i in range(len(x)))
    modelo += lpSum(x) == 1
    if cantidad_requerida:
        modelo += lpSum(cantidades[i] * x[i] for i in range(len(x))) >= cantidad_requerida
    modelo.solve(PULP_CBC_CMD(msg=0))
    proveedor_optimo = None
    precio_optimo    = None
    for i, var in enumerate(x):
        if value(var) == 1:
            proveedor_optimo = proveedores[i]
            precio_optimo    = precios[i]
    precio_mercado = float(mejores["precio_mediano"].mean())
    ahorro_pct     = round((1 - precio_optimo / precio_mercado) * 100, 2) if precio_mercado > 0 else 0
    return {
        "status":                    LpStatus[modelo.status],
        "codigo_producto":           codigo_producto,
        "variable_optimizada":       "precio_mediano",
        "proveedor_optimo":          proveedor_optimo,
        "precio_mediano_optimo_crc": precio_optimo,
        "precio_mediano_mercado":    round(precio_mercado, 2),
        "ahorro_vs_mercado_pct":     ahorro_pct,
        "cantidad_requerida":        cantidad_requerida,
        "tabla_comparativa":         mejores.to_dict(orient="records"),
    }
def minimizar_costo_multiproducto(productos: list[str]) -> dict:
    """
    Dado un listado de productos, selecciona el proveedor
    de menor precio para cada uno.
    Resultado: plan de compra óptimo con costo total.
    """
    df = get_elegibles()
    df = df[df["CODIGO_PRODUCTO"].isin(productos)]
    if df.empty:
        return {"error": "Ningún producto encontrado"}
    # Mejor precio por producto-proveedor
    mejores = (
        df.groupby(["CODIGO_PRODUCTO", "CEDULA_PROVEEDOR"])["PRECIO_TOTAL_CRC"]
        .min()
        .reset_index()
        .rename(columns={"PRECIO_TOTAL_CRC": "precio_minimo"})
    )
    # ── Modelo PL ─────────────────────────────────────────────────────────────
    modelo = LpProblem("compra_multiproducto", LpMinimize)
    vars_decision = {}
    for _, row in mejores.iterrows():
        key = (row["CODIGO_PRODUCTO"], row["CEDULA_PROVEEDOR"])
        vars_decision[key] = LpVariable(
            f"x_{row['CODIGO_PRODUCTO'][-6:]}_{row['CEDULA_PROVEEDOR']}",
            cat="Binary"
        )
    # Función objetivo
    modelo += lpSum(
        mejores.loc[i, "precio_minimo"] * vars_decision[(mejores.loc[i, "CODIGO_PRODUCTO"], mejores.loc[i, "CEDULA_PROVEEDOR"])]
        for i in mejores.index
    )
    # Restricción: exactamente 1 proveedor por producto
    for producto in productos:
        provs = mejores[mejores["CODIGO_PRODUCTO"] == producto]
        modelo += lpSum(
            vars_decision[(producto, row["CEDULA_PROVEEDOR"])]
            for _, row in provs.iterrows()
        ) == 1
    modelo.solve(PULP_CBC_CMD(msg=0))
    # ── Resultado ─────────────────────────────────────────────────────────────
    plan = []
    costo_total    = 0
    costo_sin_opt  = 0
    for producto in productos:
        provs = mejores[mejores["CODIGO_PRODUCTO"] == producto]
        costo_sin_opt += float(provs["precio_minimo"].mean())
        for _, row in provs.iterrows():
            key = (producto, row["CEDULA_PROVEEDOR"])
            if value(vars_decision[key]) == 1:
                plan.append({
                    "codigo_producto": producto,
                    "proveedor":       row["CEDULA_PROVEEDOR"],
                    "precio_optimo":   round(float(row["precio_minimo"]), 2),
                })
                costo_total += float(row["precio_minimo"])
    return {
        "status":            LpStatus[modelo.status],
        "costo_total_optimo": round(costo_total, 2),
        "costo_sin_optimizar": round(costo_sin_opt, 2),
        "ahorro_total":        round(costo_sin_opt - costo_total, 2),
        "ahorro_pct":          round((1 - costo_total / costo_sin_opt) * 100, 2) if costo_sin_opt > 0 else 0,
        "plan_de_compra":      plan,
    }