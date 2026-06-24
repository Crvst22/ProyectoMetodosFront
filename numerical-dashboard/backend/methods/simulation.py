import pandas as pd
import numpy as np
from data_loader import get_elegibles
def simulacion_variacion_tipo_cambio(
    variaciones_pct: list[float] = [-20, -10, 0, 10, 20],
    codigo_producto: str = None
) -> dict:
    """
    Simula el impacto en el PRECIO_TOTAL_CRC al variar el tipo de cambio.
    Solo afecta ofertas en USD y EUR.
    """
    df = get_elegibles()
    df = df[df["PRECIO_TOTAL_CRC"] > 1]
    if codigo_producto:
        df = df[df["CODIGO_PRODUCTO"] == codigo_producto]
    df_usd = df[df["TIPO_MONEDA"].isin(["USD", "EUR"])].copy()
    df_crc = df[df["TIPO_MONEDA"] == "CRC"].copy()
    if df_usd.empty:
        return {"error": "No hay ofertas en USD/EUR para simular"}
    precio_base_usd = float(df_usd["PRECIO_TOTAL_CRC"].median())
    precio_base_crc = float(df_crc["PRECIO_TOTAL_CRC"].median()) if not df_crc.empty else 0
    escenarios = []
    for var_pct in variaciones_pct:
        factor          = 1 + var_pct / 100
        precio_ajustado = precio_base_usd * factor
        impacto_abs     = precio_ajustado - precio_base_usd
        escenarios.append({
            "variacion_pct":          var_pct,
            "tipo_cambio_simulado":   round(float(df_usd["TIPO_CAMBIO_CRC"].median()) * factor, 2),
            "precio_mediano_usd_crc": round(precio_ajustado, 2),
            "precio_mediano_crc_crc": round(precio_base_crc, 2),
            "impacto_absoluto_crc":   round(impacto_abs, 2),
            "impacto_pct_total":      round(impacto_abs / (precio_base_usd + precio_base_crc) * 100, 2)
                                      if (precio_base_usd + precio_base_crc) > 0 else 0,
        })
    return {
        "descripcion":         "Impacto del tipo de cambio en precios ofertados en USD/EUR",
        "ofertas_usd_eur":     len(df_usd),
        "ofertas_crc":         len(df_crc),
        "precio_base_usd_crc": round(precio_base_usd, 2),
        "precio_base_crc_crc": round(precio_base_crc, 2),
        "escenarios":          escenarios,
    }
def simulacion_variacion_descuento(
    descuentos_pct: list[float] = [0, 5, 10, 15, 20],
    codigo_producto: str = None
) -> dict:
    """
    Simula el efecto de aplicar distintos niveles de descuento
    sobre el precio total.
    """
    df = get_elegibles()
    df = df[df["PRECIO_TOTAL_CRC"] > 1]
    if codigo_producto:
        df = df[df["CODIGO_PRODUCTO"] == codigo_producto]
    precio_base = float(df["PRECIO_TOTAL_CRC"].median())
    monto_total_base = float(df["MONTO_LINEA_CRC"].sum())
    escenarios = []
    for desc_pct in descuentos_pct:
        factor           = 1 - desc_pct / 100
        precio_ajustado  = precio_base * factor
        monto_ajustado   = monto_total_base * factor
        ahorro           = monto_total_base - monto_ajustado
        escenarios.append({
            "descuento_pct":        desc_pct,
            "precio_mediano_nuevo": round(precio_ajustado, 2),
            "monto_total_nuevo":    round(monto_ajustado, 2),
            "ahorro_total_crc":     round(ahorro, 2),
        })
    return {
        "descripcion":         "Impacto de distintos niveles de descuento",
        "precio_base_mediano": round(precio_base, 2),
        "monto_total_base":    round(monto_total_base, 2),
        "total_ofertas":       len(df),
        "escenarios":          escenarios,
    }
def simulacion_montecarlo(
    n_simulaciones: int = 10000,
    codigo_producto: str = None
) -> dict:
    """
    Simulación Monte Carlo del precio esperado.
    Asume distribución log-normal calibrada con los datos reales.
    """
    df = get_elegibles()
    df = df[df["PRECIO_TOTAL_CRC"] > 1]
    if codigo_producto:
        df = df[df["CODIGO_PRODUCTO"] == codigo_producto]
    precios = df["PRECIO_TOTAL_CRC"].values
    if len(precios) < 10:
        return {"error": "Datos insuficientes para Monte Carlo"}
    # Calibrar log-normal
    log_precios = np.log(precios)
    mu          = float(np.mean(log_precios))
    sigma       = float(np.std(log_precios))
    # Simular
    np.random.seed(42)
    simulados = np.random.lognormal(mu, sigma, n_simulaciones)
    # Estadísticas de la simulación
    percentiles = [5, 25, 50, 75, 95]
    perc_vals   = np.percentile(simulados, percentiles)
    # Histograma de resultados simulados
    counts, edges = np.histogram(simulados, bins=20)
    histograma = [
        {
            "rango_inicio": round(float(edges[i]), 2),
            "rango_fin":    round(float(edges[i + 1]), 2),
            "frecuencia":   int(counts[i]),
            "frecuencia_pct": round(float(counts[i]) / n_simulaciones * 100, 2)
        }
        for i in range(len(counts))
    ]
    # Probabilidades clave
    precio_real_mediano = float(np.median(precios))
    return {
        "descripcion":       "Simulación Monte Carlo — Distribución log-normal calibrada",
        "n_simulaciones":    n_simulaciones,
        "parametros": {
            "mu_log":    round(mu, 4),
            "sigma_log": round(sigma, 4),
        },
        "estadisticas_simuladas": {
            "media":          round(float(np.mean(simulados)), 2),
            "mediana":        round(float(np.median(simulados)), 2),
            "desviacion_std": round(float(np.std(simulados)), 2),
            "minimo":         round(float(np.min(simulados)), 2),
            "maximo":         round(float(np.max(simulados)), 2),
        },
        "percentiles": {
            f"p{p}": round(float(v), 2)
            for p, v in zip(percentiles, perc_vals)
        },
        "precio_real_mediano": round(precio_real_mediano, 2),
        "prob_menor_mediano":  round(float((simulados < precio_real_mediano).mean()) * 100, 2),
        "histograma":          histograma,
    }
def comparacion_escenarios(
    codigo_producto: str = None
) -> dict:
    """
    Resumen comparativo de todos los escenarios en un solo endpoint.
    """
    return {
        "tipo_cambio": simulacion_variacion_tipo_cambio(
            codigo_producto=codigo_producto
        ),
        "descuento":   simulacion_variacion_descuento(
            codigo_producto=codigo_producto
        ),
        "montecarlo":  simulacion_montecarlo(
            n_simulaciones=5000,
            codigo_producto=codigo_producto
        ),
    }