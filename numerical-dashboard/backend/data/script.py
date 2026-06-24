import pandas as pd
df = pd.read_excel("DBOfertas.xlsx")
df.to_csv("DBOfertas.csv", index=False, encoding="utf-8")
print("Listo")