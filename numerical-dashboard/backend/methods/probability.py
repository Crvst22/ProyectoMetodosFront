import pandas as pd
import numpy as np
from scipy import stats
from data_loader import get_elegibles
def distribucion_precios(codigo_producto: str = None, bins: int = 30) -> dict:
    df = get_elegibles()
    if codigo_producto:
        df = df[df["CODIGO_PRODUCTO"] == codigo_producto]
    df = df[df["PRECIO_TOTAL_CRC"] > 0].dropna(subset=["PRECIO_TOTAL_CRC"])
    if df.empty or len(df) < 5:
        return {"error": "Datos insuficientes para analizar distribución"}
    precios = df["PRECIO_TOTAL_CRC"].values
    # ── Eliminar outliers con método IQR ──────────────────────────────────────
    q1  = np.percentile(precios, 25)
    q3  = np.percentile(precios, 75)
    iqr = q3 - q1
    limite_inferior = q1 - 3 * iqr
    limite_superior = q3 + 3 * iqr
    precios_filtrados = precios[
        (precios >= limite_inferior) & (precios <= limite_superior)
    ]
    pct_removidos = round((1 - len(precios_filtrados) / len(precios)) * 100, 2)
    # ── Histograma sobre precios filtrados ────────────────────────────────────
    counts, bin_edges = np.histogram(precios_filtrados, bins=bins)
    histograma = [
        {
            "rango_inicio": round(float(bin_edges[i]), 2),
            "rango_fin":    round(float(bin_edges[i + 1]), 2),
            "frecuencia":   int(counts[i])
        }
        for i in range(len(counts))
    ]
    # ── Ajuste normal ─────────────────────────────────────────────────────────
    mu, sigma = stats.norm.fit(precios_filtrados)
    # ── Ajuste log-normal ─────────────────────────────────────────────────────
    log_precios = np.log(precios_filtrados[precios_filtrados > 0])
    mu_log, sigma_log = stats.norm.fit(log_precios)
    # ── Test de normalidad ────────────────────────────────────────────────────
    muestra = precios_filtrados[:5000] if len(precios_filtrados) > 5000 else precios_filtrados
    if len(muestra) <= 5000:
        stat, p_value = stats.shapiro(muestra)
        test_usado = "Shapiro-Wilk"
    else:
        stat, p_value = stats.kstest(precios_filtrados, "norm", args=(mu, sigma))
        test_usado = "Kolmogorov-Smirnov"
    # ── Percentiles sobre datos originales (sin filtrar) ─────────────────────
    percentiles = {
        "p25": round(float(np.percentile(precios, 25)), 2),
        "p50": round(float(np.percentile(precios, 50)), 2),
        "p75": round(float(np.percentile(precios, 75)), 2),
        "p95": round(float(np.percentile(precios, 95)), 2),
    }
    return _to_python({
        "total_observaciones":      len(precios),
        "observaciones_analizadas": len(precios_filtrados),
        "pct_outliers_removidos":   pct_removidos,
        "rango_analizado": {
            "minimo": round(float(limite_inferior), 2),
            "maximo": round(float(limite_superior), 2),
        },
        "histograma": histograma,
        "distribucion_normal": {
            "media":          round(float(mu), 2),
            "desviacion_std": round(float(sigma), 2),
        },
        "distribucion_lognormal": {
            "mu_log":    round(float(mu_log), 4),
            "sigma_log": round(float(sigma_log), 4),
        },
        "test_normalidad": {
            "test":       test_usado,
            "estadistico": round(float(stat), 6),
            "p_value":    round(float(p_value), 6),
            "es_normal":  bool(p_value > 0.05),
        },
        "percentiles": percentiles,
    })
def probabilidad_menor_a(precio: float, codigo_producto: str = None) -> dict:
    """
    P(X < precio) usando distribución empírica y ajuste log-normal.
    """
    df = get_elegibles()
    if codigo_producto:
        df = df[df["CODIGO_PRODUCTO"] == codigo_producto]
    df = df[df["PRECIO_TOTAL_CRC"] > 0].dropna(subset=["PRECIO_TOTAL_CRC"])
    if df.empty:
        return {"error": "Datos insuficientes"}
    precios = df["PRECIO_TOTAL_CRC"].values
    # Probabilidad empírica
    prob_empirica = round(float((precios < precio).mean()), 4)
    # Probabilidad con log-normal
    log_precios = np.log(precios)
    mu_log, sigma_log = stats.norm.fit(log_precios)
    prob_lognormal = round(float(stats.norm.cdf(np.log(precio), mu_log, sigma_log)), 4)
    return {
        "precio_consulta":   precio,
        "prob_empirica":     prob_empirica,
        "prob_lognormal":    prob_lognormal,
        "interpretacion":    f"El {prob_empirica * 100:.1f}% de las ofertas tienen un precio menor a {precio:,.2f} CRC"
    }

def _to_python(obj):
    """Convierte tipos numpy a tipos nativos de Python."""
    if isinstance(obj, dict):
        return {k: _to_python(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_to_python(i) for i in obj]
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating,)):
        return float(obj)
    if isinstance(obj, (np.bool_,)):
        return bool(obj)
    return obj