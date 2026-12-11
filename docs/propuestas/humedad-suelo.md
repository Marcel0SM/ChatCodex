# Propuesta de mejora · Variable «Humedad del suelo»

Estado: **pendiente de implementar** (registrada el 2026-12-11 para continuar después).
Referencia de diseño: flujo de protocolo de campaña de «Agua: biota» (tarjeta «¿Sigues con el de …?» + «Usar el mismo / Revisar»).

## 1. Problemas detectados en la pantalla actual

| # | Problema | Efecto |
|---|----------|--------|
| P1 | Cambiar de perforación (1 · 2 · 3) no cambia los datos mostrados. | Todas las perforaciones comparten los mismos campos: se sobrescriben o se pierden datos. |
| P2 | Las perforaciones son un selector fijo de 3. | No se puede registrar 1, 2 o más de 3; no se sabe cuáles están completas. |
| P3 | «Sensor» y «Última lluvia o riego» aparecen **después** de las perforaciones. | El orden no sigue la lógica del método (primero el cómo, luego el qué). |
| P4 | «Sensor» y «Última lluvia o riego» se preguntan en cada registro. | Son condiciones de la campaña; repetirlas genera inconsistencias en un mismo día. |
| P5 | El sensor es un control segmentado sin detalle (modelo, calibración, unidad). | El dato de humedad no es trazable ni comparable entre campañas. |

## 2. Estructura propuesta (orden de la pantalla)

1. **Encabezado**: punto (A1), variable, GPS, fecha/hora de la medición.
2. **Fotografías del sitio** (generales del registro).
3. **Protocolo · campaña** (tarjeta igual a biota):
   - Si ya existe un protocolo de humedad **en la misma campaña/día**: «¿Sigues con el de hoy?» con resumen
     (ej.: `Capacitivo · TEROS 12 · calib. fábrica · % vol. · última lluvia 1–3 días`) → **Usar el mismo** / **Revisar**.
   - Si es el primer registro del día: formulario completo del protocolo.
   - Campaña nueva (otro día): ofrecer el último protocolo usado como base («¿Sigues con el de [campaña anterior]?»),
     pero **obligar a confirmar la última lluvia/riego**, porque esa respuesta cambia de un día a otro.
4. **Perforaciones** (cada una con sus propios datos; todas pertenecen a un único registro).
5. **Resumen del registro** (estadística entre perforaciones).
6. Botón **Guardar registro (n perforaciones)**.

## 3. Protocolo de campaña (método + antecedente hídrico)

### 3.1 Método de medición
- **Método**: TDR · Capacitivo (FDR) · Gravimétrico · Otro (texto).
- **Equipo / modelo** (texto libre con autocompletado de los ya usados) y n.º de serie opcional.
- **Calibración**: de fábrica · específica de suelo (adjuntar ecuación/archivo) · no aplica (gravimétrico).
- **Unidad reportada**: % volumétrico (θv, m³/m³) · % gravimétrico (θg, g/g).
  - Si es gravimétrico: pedir peso húmedo, peso seco (105 °C) y tara; la app calcula θg.
    Opcional: densidad aparente (ρb) para convertir θv = θg · ρb / ρw.
- **Lecturas por punto**: n.º de lecturas repetidas por profundidad (ej. 3) → la app promedia.

### 3.2 Antecedente hídrico (última lluvia o riego)
- Rediseño como dos preguntas cortas en vez de una mezcla:
  - **Tipo**: Lluvia · Riego · Ambos · Ninguno conocido.
  - **Hace cuánto**: Hoy · 1–3 días · 4–7 días · > 7 días · No se sabe.
- Opcional: precipitación aproximada (mm) o fuente (estación más cercana).
- Vive en el protocolo del día, pero con **excepción por registro** («Este punto es distinto», p. ej. una parcela regada),
  ya que el riego puede variar entre puntos de una misma campaña.

### 3.3 Reglas del protocolo
- Clave del protocolo: `proyecto + variable + fecha de campaña`.
- Todos los registros de humedad de ese día heredan el protocolo; si se edita, preguntar
  «¿Aplicar a los X registros de hoy?» o «Solo a este registro».
- Mostrar el protocolo como chip compacto en cada registro (editable con «Revisar»).

## 4. Perforaciones (rediseño)

### 4.1 Navegación
- Lista/pestañas dinámicas: `P1 ✓ · P2 ✓ · P3 ● · [+ Agregar]` (✓ completa, ● en edición, vacía sin datos).
- Eliminar/duplicar perforación (con confirmación).
- «Copiar profundidades de P1» para no reescribir el diseño de muestreo.

### 4.2 Datos propios de cada perforación
| Campo | Tipo | Obligatorio |
|-------|------|-------------|
| Identificador | auto (P1, P2…) | sí |
| Profundidad(es) | cm; permitir varias (perfil: 10, 30, 60) | sí |
| Humedad por profundidad | número (% vol. o % grav. según protocolo); hasta n lecturas | sí |
| Distancia al cauce | m (por perforación, permite transectos ribereños) | opcional |
| GPS / desplazamiento | automático o «igual al punto» | opcional |
| Textura al tacto / pedregosidad / cobertura | selector rápido | opcional |
| Foto de la perforación | cámara | opcional |
| Observaciones | texto | opcional |

### 4.3 Validaciones
- Rango físico: 0–60 % vol. (alertar, no bloquear, si > 50 %: posible saturación/suelo orgánico).
- CV entre lecturas repetidas > 15 % → aviso «lecturas dispersas, ¿repetir?».
- Profundidad requerida por perforación (no global).

## 5. Resumen del registro
- Tabla por profundidad: n perforaciones, media, desviación estándar, CV, mín./máx.
- Indicador de completitud (ej. «3 de 3 perforaciones completas»).
- Los datos exportados guardan **cada perforación y cada lectura** (dato crudo) además del resumen.

## 6. Modelo de datos sugerido

```json
{
  "registro_id": "A1-2026-12-11-1709",
  "punto": "A1",
  "variable": "humedad_suelo",
  "fecha_hora": "2026-12-11T17:09:00-03:00",
  "protocolo_id": "PROY-humedad-2026-12-11",
  "antecedente_override": null,
  "fotos": [],
  "perforaciones": [
    {
      "id": "P1",
      "distancia_cauce_m": 5,
      "gps": null,
      "textura": "franco",
      "mediciones": [
        { "profundidad_cm": 10, "lecturas": [18.2, 18.6, 18.1], "media": 18.3 },
        { "profundidad_cm": 30, "lecturas": [22.4, 22.0, 22.7], "media": 22.4 }
      ],
      "fotos": [],
      "obs": ""
    }
  ],
  "resumen": [
    { "profundidad_cm": 10, "n": 3, "media": 18.9, "de": 0.8, "cv_pct": 4.2 }
  ]
}
```

```json
{
  "protocolo_id": "PROY-humedad-2026-12-11",
  "metodo": "capacitivo",
  "equipo": "modelo / n.º serie",
  "calibracion": "fabrica",
  "unidad": "pct_vol",
  "lecturas_por_profundidad": 3,
  "antecedente": { "tipo": "lluvia", "hace": "1-3_dias", "mm": null }
}
```

## 7. Prioridad sugerida
1. **Corregir P1** (datos independientes por perforación) — es pérdida de datos.
2. Protocolo de campaña (método + antecedente) arriba, con «Usar el mismo / Revisar».
3. Perforaciones dinámicas con estado y múltiples profundidades.
4. Resumen estadístico y validaciones.

## Referencias
- Allen, R. G., Pereira, L. S., Raes, D., & Smith, M. (1998). *Crop evapotranspiration: Guidelines for computing crop water requirements* (FAO Irrigation and Drainage Paper 56). FAO. https://www.fao.org/3/x0490e/x0490e00.htm
- International Atomic Energy Agency. (2008). *Field estimation of soil water content: A practical guide to methods, instrumentation and sensor technology* (IAEA-TCS-30). IAEA. https://www-pub.iaea.org/MTCD/publications/PDF/TCS-30_web.pdf
- Topp, G. C., Davis, J. L., & Annan, A. P. (1980). Electromagnetic determination of soil water content: Measurements in coaxial transmission lines. *Water Resources Research, 16*(3), 574–582. https://doi.org/10.1029/WR016i003p00574
