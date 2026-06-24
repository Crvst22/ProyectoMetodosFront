import pandas as pd
import numpy as np
import os
# ── Ruta del archivo ──────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
EXCEL_PATH = os.path.join(BASE_DIR, "data", "DBOfertas.xlsx")
# ── Caché en memoria ──────────────────────────────────────────────────────────
_df: pd.DataFrame | None = None
# ── Carga principal ───────────────────────────────────────────────────────────
def load_data() -> pd.DataFrame:
    """
    Lee el Excel, limpia los datos y calcula columnas derivadas.
    El resultado queda en caché para no releer en cada solicitud.
    """
    global _df
    if _df is not None:
        return _df
    print("📂 Leyendo archivo Excel, espere...")
    df = pd.read_csv(
        os.path.join(BASE_DIR, "data", "DBOfertas.csv"),
        dtype={
            "CEDULA_INSTITUCION":   str,
            "CEDULA_PROVEEDOR":     str,
            "NUMERO_PROCEDIMIENTO": str,
            "CODIGO_PRODUCTO":      str,
            "ID_CONSORCIO":         str,
        },
        low_memory=False
    )
    print(f"✅ Archivo cargado: {len(df):,} registros")
    df = _clean(df)
    df = _calculate_columns(df)
    _df = df
    print(f"✅ Datos listos para uso")
    return _df
# ── Limpieza ──────────────────────────────────────────────────────────────────
def _clean(df: pd.DataFrame) -> pd.DataFrame:
    # Limpiar nombres de columnas (espacios, mayúsculas)
    df.columns = df.columns.str.strip().str.upper()
    # Convertir fecha
    df["FECHA_PRESENTA_OFERTA"] = pd.to_datetime(
        df["FECHA_PRESENTA_OFERTA"], dayfirst=True, errors="coerce"
    )
    # Extraer año y mes para pronósticos
    df["ANIO"]  = df["FECHA_PRESENTA_OFERTA"].dt.year
    df["MES"]   = df["FECHA_PRESENTA_OFERTA"].dt.month
    df["ANIO_MES"] = df["FECHA_PRESENTA_OFERTA"].dt.to_period("M").astype(str)
    # Normalizar ELEGIBLE
    df["ELEGIBLE"] = df["ELEGIBLE"].str.strip().str.upper().map({
        "SÍ": "SI",
        "SI": "SI",
        "SÚ": "SI",   # typos posibles
        "NO": "NO",
        "NO EVALUADO": "NO_EVALUADO"
    }).fillna("NO_EVALUADO")
    # Normalizar TIPO_MONEDA
    df["TIPO_MONEDA"] = df["TIPO_MONEDA"].str.strip().str.upper()
    # Rellenar numéricos vacíos con 0
    numeric_cols = [
        "PRECIO_UNITARIO_OFERTADO", "CANTIDAD_OFERTADA",
        "DESCUENTO", "IVA", "OTROS_IMPUESTOS",
        "ACARREOS", "TIPO_CAMBIO_CRC"
    ]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0)
    return df
# ── Columnas calculadas ───────────────────────────────────────────────────────
def _calculate_columns(df: pd.DataFrame) -> pd.DataFrame:
    """
    PRECIO_TOTAL_CRC:
      (Precio + Acarreos - Descuento) * (1 + IVA/100 + OtrosImp/100)
      Si moneda es USD → multiplicar por tipo de cambio
    """
    precio_base = (
        df["PRECIO_UNITARIO_OFERTADO"]
        + df["ACARREOS"]
        - df["DESCUENTO"]
    )
    impuestos = 1 + (df["IVA"] / 100) + (df["OTROS_IMPUESTOS"] / 100)
    precio_con_imp = precio_base * impuestos
    # Convertir USD EUR → CRC
    es_usd = df["TIPO_MONEDA"] == "USD"
    es_eur = df["TIPO_MONEDA"] == "EUR"
    df["PRECIO_TOTAL_CRC"] = np.select(
        [es_usd, es_eur],
        [precio_con_imp * df["TIPO_CAMBIO_CRC"],
        precio_con_imp * df["TIPO_CAMBIO_CRC"]],  # usa el tipo de cambio de la fila
        default=precio_con_imp  # CRC y XXX quedan igual
    )
    # Precio total por línea (unitario × cantidad)
    df["MONTO_LINEA_CRC"] = df["PRECIO_TOTAL_CRC"] * df["CANTIDAD_OFERTADA"]
    df = _remove_outliers(df)
    return df
# ── Funciones de acceso para los módulos ─────────────────────────────────────
def get_all() -> pd.DataFrame:
    return load_data()
def get_elegibles() -> pd.DataFrame:
    return load_data().query("ELEGIBLE == 'SI'")
def get_summary() -> dict:
    df = load_data()
    return {
        "total_registros":     len(df),
        "total_instituciones": df["CEDULA_INSTITUCION"].nunique(),
        "total_proveedores":   df["CEDULA_PROVEEDOR"].nunique(),
        "total_productos":     df["CODIGO_PRODUCTO"].nunique(),
        "total_procedimientos":df["NUMERO_PROCEDIMIENTO"].nunique(),
        "fecha_minima":        str(df["FECHA_PRESENTA_OFERTA"].min()),
        "fecha_maxima":        str(df["FECHA_PRESENTA_OFERTA"].max()),
        "pct_elegibles":       round(
            (df["ELEGIBLE"] == "SI").sum() / len(df) * 100, 2
        ),
        "monedas":             df["TIPO_MONEDA"].value_counts().to_dict(),
    }
def _remove_outliers(df: pd.DataFrame) -> pd.DataFrame:
    """
    Elimina outliers de PRECIO_TOTAL_CRC usando IQR por grupo de producto.
    Se aplica una sola vez al cargar los datos.
    """
    print("🔧 Eliminando outliers...")
    q1  = df["PRECIO_TOTAL_CRC"].quantile(0.25)
    q3  = df["PRECIO_TOTAL_CRC"].quantile(0.75)
    iqr = q3 - q1
    limite_inferior = max(1, q1 - 3 * iqr)
    limite_superior = q3 + 3 * iqr
    antes  = len(df)
    df     = df[
        (df["PRECIO_TOTAL_CRC"] >= limite_inferior) &
        (df["PRECIO_TOTAL_CRC"] <= limite_superior)
    ]
    despues = len(df)
    print(f"✅ Outliers removidos: {antes - despues:,} registros ({round((antes - despues) / antes * 100, 2)}%)")
    print(f"✅ Rango válido: ₡{limite_inferior:,.2f} → ₡{limite_superior:,.2f}")
    return df