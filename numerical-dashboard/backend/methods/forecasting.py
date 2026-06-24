import pandas as pd
import numpy as np
from statsmodels.tsa.holtwinters import SimpleExpSmoothing
from sklearn.linear_model import LinearRegression
from data_loader import get_elegibles
def serie_temporal_precios(codigo_producto: str = None) -> list[dict]:
    """
    Precio promedio mensual agrupado por ANIO_MES.
    """
    df = get_elegibles()
    if codigo_producto:
        df = df[df["CODIGO_PRODUCTO"] == codigo_producto]
    if df.empty:
        return []
    serie = (
        df.groupby("ANIO_MES")["PRECIO_TOTAL_CRC"]
        .agg(precio_promedio="mean", total_ofertas="count")
        .reset_index()
        .sort_values("ANIO_MES")
        .round(2)
    )
    return serie.to_dict(orient="records")
def promedio_movil(codigo_producto: str = None, ventana: int = 3) -> dict:
    """
    Calcula promedio móvil sobre la serie mensual de precios.
    ventana: número de meses (3 o 6)
    """
    serie = serie_temporal_precios(codigo_producto)
    if len(serie) < ventana:
        return {"error": f"Se necesitan al menos {ventana} meses de datos"}
    df = pd.DataFrame(serie)
    df["promedio_movil"] = (
        df["precio_promedio"]
        .rolling(window=ventana)
        .mean()
        .round(2)
    )
    # Error MAE entre precio real y promedio móvil
    validos = df.dropna(subset=["promedio_movil"])
    mae = round(float(
        (validos["precio_promedio"] - validos["promedio_movil"]).abs().mean()
    ), 2)
    return {
        "ventana_meses": ventana,
        "mae":           mae,
        "serie":         df.replace({np.nan: None}).to_dict(orient="records")
    }
def regresion_lineal(codigo_producto: str = None) -> dict:
    """
    Regresión lineal precio ~ tiempo (índice numérico por mes).
    Proyecta 3 meses hacia adelante.
    """
    serie = serie_temporal_precios(codigo_producto)
    if len(serie) < 4:
        return {"error": "Se necesitan al menos 4 meses de datos"}
    df = pd.DataFrame(serie)
    df["t"] = range(len(df))
    X = df[["t"]].values
    y = df["precio_promedio"].values
    modelo = LinearRegression()
    modelo.fit(X, y)
    df["prediccion"] = modelo.predict(X).round(2)
    # Métricas
    residuos = y - modelo.predict(X)
    mae  = round(float(np.abs(residuos).mean()), 2)
    rmse = round(float(np.sqrt((residuos ** 2).mean())), 2)
    # Proyección 3 meses hacia adelante
    ultimo_t     = df["t"].max()
    ultimo_period = pd.Period(df["ANIO_MES"].iloc[-1], freq="M")
    proyecciones = []
    for i in range(1, 4):
        t_futuro    = ultimo_t + i
        precio_est  = round(float(modelo.predict([[t_futuro]])[0]), 2)
        mes_futuro  = str(ultimo_period + i)
        proyecciones.append({
            "ANIO_MES":   mes_futuro,
            "precio_estimado": precio_est
        })
    return {
        "coeficiente":  round(float(modelo.coef_[0]), 4),
        "intercepto":   round(float(modelo.intercept_), 2),
        "tendencia":    "alcista" if modelo.coef_[0] > 0 else "bajista",
        "mae":          mae,
        "rmse":         rmse,
        "r2":           round(float(modelo.score(X, y)), 4),
        "serie":        df[["ANIO_MES", "precio_promedio", "prediccion"]].to_dict(orient="records"),
        "proyeccion":   proyecciones,
    }
def suavizacion_exponencial(codigo_producto: str = None) -> dict:
    """
    Suavización exponencial simple sobre la serie mensual.
    Proyecta 3 meses hacia adelante.
    """
    serie = serie_temporal_precios(codigo_producto)
    if len(serie) < 4:
        return {"error": "Se necesitan al menos 4 meses de datos"}
    df      = pd.DataFrame(serie)
    precios = df["precio_promedio"].values
    modelo  = SimpleExpSmoothing(precios).fit(optimized=True)
    ajuste  = modelo.fittedvalues
    mae  = round(float(np.abs(precios - ajuste).mean()), 2)
    rmse = round(float(np.sqrt(((precios - ajuste) ** 2).mean())), 2)
    proyeccion_vals = modelo.forecast(3)
    ultimo_period   = pd.Period(df["ANIO_MES"].iloc[-1], freq="M")
    proyecciones = [
        {
            "ANIO_MES":        str(ultimo_period + i),
            "precio_estimado": round(float(proyeccion_vals[i - 1]), 2)
        }
        for i in range(1, 4)
    ]
    df["suavizado"] = ajuste.round(2)
    return {
        "alpha":      round(float(modelo.params["smoothing_level"]), 4),
        "mae":        mae,
        "rmse":       rmse,
        "serie":      df[["ANIO_MES", "precio_promedio", "suavizado"]].to_dict(orient="records"),
        "proyeccion": proyecciones,
    }