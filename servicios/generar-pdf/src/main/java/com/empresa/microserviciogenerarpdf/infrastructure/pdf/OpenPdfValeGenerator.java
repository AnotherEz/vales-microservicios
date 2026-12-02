package com.empresa.microserviciogenerarpdf.infrastructure.pdf;

import com.empresa.microserviciogenerarpdf.domain.exception.PdfGenerationException;
import com.empresa.microserviciogenerarpdf.domain.model.EstadoVale;
import com.empresa.microserviciogenerarpdf.domain.model.ValeDetalle;
import com.empresa.microserviciogenerarpdf.domain.port.ValePdfGenerator;
import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPCellEvent;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfShading;
import com.lowagie.text.pdf.PdfWriter;
import com.google.zxing.common.BitMatrix;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.awt.geom.AffineTransform;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/**
 * PDF del vale con la identidad de CombustiControl: cabecera guinda con el logo y el estado, tarjetas con las
 * cantidades, línea de avance (emisión → autorización → consumo), secciones de datos y espacio para firmas.
 */
@Component
public class OpenPdfValeGenerator implements ValePdfGenerator {

    // ---------- Paleta (la misma del sistema) ----------
    private static final Color GUINDA = new Color(0x7A, 0x14, 0x30);
    private static final Color GUINDA_OSCURO = new Color(0x4A, 0x0B, 0x1E);
    private static final Color ACENTO = new Color(0xC8, 0x28, 0x3F);
    private static final Color AMBAR = new Color(0xF5, 0xA5, 0x24);
    private static final Color TEXTO = new Color(0x2A, 0x1A, 0x1F);
    private static final Color GRIS = new Color(0x7A, 0x69, 0x6F);
    private static final Color LINEA = new Color(0xE9, 0xDE, 0xE1);
    private static final Color FONDO = new Color(0xFB, 0xF6, 0xF7);
    private static final Color PENDIENTE = new Color(0xDD, 0xD0, 0xD4);
    private static final Color ROJO = new Color(0xB4, 0x23, 0x18);
    private static final Color ROJO_SUAVE = new Color(0xFD, 0xEC, 0xEA);

    private static final float ANCHO = PageSize.A4.getWidth();
    private static final float ALTO = PageSize.A4.getHeight();
    private static final float MARGEN = 36;
    private static final float BANDA = 104;
    private static final float QR_TARJETA_ANCHO = 84;
    private static final float QR_LADO = 66;

    private static final Font F_ETIQUETA = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 7, Font.NORMAL, GRIS);
    private static final Font F_VALOR = FontFactory.getFont(FontFactory.HELVETICA, 10, Font.NORMAL, TEXTO);
    private static final Font F_SECCION = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, Font.NORMAL, GUINDA);
    private static final Font F_CIFRA = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 15, Font.NORMAL, GUINDA);
    private static final Font F_CIFRA_CLARA = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 15, Font.NORMAL, Color.WHITE);
    private static final Font F_UNIDAD = FontFactory.getFont(FontFactory.HELVETICA, 8, Font.NORMAL, GRIS);
    private static final Font F_PASO = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, Font.NORMAL, TEXTO);
    private static final Font F_FECHA = FontFactory.getFont(FontFactory.HELVETICA, 8, Font.NORMAL, GRIS);
    private static final Font F_FIRMA = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, Font.NORMAL, TEXTO);
    private static final Font F_FIRMA_SUB = FontFactory.getFont(FontFactory.HELVETICA, 7.5f, Font.NORMAL, GRIS);

    private static final DateTimeFormatter FORMATO_FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final String SIN_DATO = "-";
    private static final String MONEDA = "S/";

    private record Campo(String etiqueta, String valor) { }

    @Override
    public byte[] generar(ValeDetalle vale) {
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        Document documento = new Document(PageSize.A4, MARGEN, MARGEN, BANDA + 22, 54);
        try {
            PdfWriter escritor = PdfWriter.getInstance(documento, salida);
            escritor.setPageEvent(new MarcoPagina(vale));
            documento.open();
            documento.addTitle("Vale N° " + vale.codigoVale());
            documento.addAuthor("CombustiControl");
            documento.add(tarjetas(vale));
            documento.add(avance(vale));
            documento.add(seccion("Datos del vale", datosDelVale(vale)));
            documento.add(seccion("Trabajador y asignación", datosTrabajador(vale)));
            documento.add(seccion("Consumo", datosConsumo(vale)));
            if (vale.estado() == EstadoVale.ANULADO) {
                documento.add(anulacion(vale));
            }
            documento.add(observaciones(vale.observacion()));
            documento.add(firmas());
            documento.close();
        } catch (DocumentException e) {
            throw new PdfGenerationException("No se pudo generar el PDF del vale " + vale.codigoVale(), e);
        }
        return salida.toByteArray();
    }

    // ---------- Contenido por sección ----------

    private List<Campo> datosDelVale(ValeDetalle v) {
        return List.of(
                campo("Zonal", v.zonal()),
                campo("Localidad", v.localidad()),
                campo("Proveedor", v.proveedorRazonSocial()),
                campo("RUC", v.proveedorRuc()),
                campo("N° de contrato", v.nroContrato()),
                campo("N° de suministro", v.idSuministro()));
    }

    private List<Campo> datosTrabajador(ValeDetalle v) {
        return List.of(
                campo("Trabajador", v.trabajadorNombre()),
                campo("DNI", v.trabajadorDni()),
                campo("Centro de costo", v.centroCosto()),
                campo("Unidad / maquinaria", v.unidad()),
                campo("Placa", v.placa()));
    }

    private List<Campo> datosConsumo(ValeDetalle v) {
        return List.of(
                campo("Ticket", v.ticket()),
                campo("Precio contrato", moneda(v.precioContrato())),
                campo("Precio real", moneda(v.precioReal())));
    }

    // ---------- Piezas del cuerpo ----------

    /** Cuatro cifras grandes: lo primero que se busca en un vale. */
    private PdfPTable tarjetas(ValeDetalle v) {
        PdfPTable tabla = new PdfPTable(new float[] {1f, 1f, 1f, 1.15f});
        tabla.setWidthPercentage(100);
        tabla.setSpacingBefore(0);
        BigDecimal precio = v.precioReal() != null ? v.precioReal() : v.precioContrato();
        tabla.addCell(tarjeta("CANTIDAD EMITIDA", numero(v.cantidadEmitida()), "galones", false));
        tabla.addCell(tarjeta("CANTIDAD CONSUMIDA", numero(v.cantidadConsumida()), "galones", false));
        tabla.addCell(tarjeta("PRECIO POR GALÓN", moneda(precio), v.precioReal() != null ? "precio real" : "precio de contrato", false));
        tabla.addCell(tarjeta("IMPORTE", moneda(v.importe()), "total del consumo", true));
        return tabla;
    }

    private PdfPCell tarjeta(String etiqueta, String cifra, String unidad, boolean destacada) {
        Font fe = destacada ? FontFactory.getFont(FontFactory.HELVETICA_BOLD, 7, Font.NORMAL, new Color(0xF6, 0xC9, 0xD2)) : F_ETIQUETA;
        Font fu = destacada ? FontFactory.getFont(FontFactory.HELVETICA, 8, Font.NORMAL, new Color(0xF6, 0xC9, 0xD2)) : F_UNIDAD;
        Phrase p = new Phrase();
        p.setLeading(15);
        p.add(new Chunk(etiqueta, fe));
        p.add(Chunk.NEWLINE);
        p.add(new Chunk(cifra, destacada ? F_CIFRA_CLARA : F_CIFRA));
        p.add(Chunk.NEWLINE);
        p.add(new Chunk(unidad, fu));
        PdfPCell celda = new PdfPCell(p);
        celda.setBorder(Rectangle.NO_BORDER);
        celda.setPadding(10);
        celda.setPaddingBottom(9);
        celda.setCellEvent(new Redondeada(destacada ? GUINDA : FONDO, destacada ? GUINDA : LINEA, 7));
        // separación entre tarjetas sin romper el fondo redondeado
        PdfPCell envoltura = new PdfPCell(new Phrase(""));
        envoltura.setBorder(Rectangle.NO_BORDER);
        envoltura.setPadding(0);
        envoltura.setPaddingRight(destacada ? 0 : 6);
        PdfPTable interior = new PdfPTable(1);
        interior.setWidthPercentage(100);
        interior.addCell(celda);
        envoltura.addElement(interior);
        return envoltura;
    }

    /** Línea de avance: emisión → autorización → consumo (y anulación, si la hubo). */
    private PdfPTable avance(ValeDetalle v) {
        boolean anulado = v.estado() == EstadoVale.ANULADO;
        int pasos = anulado ? 4 : 3;
        PdfPTable tabla = new PdfPTable(pasos);
        tabla.setWidthPercentage(100);
        tabla.setSpacingBefore(12);
        tabla.addCell(paso("Emisión", v.fechaEmision(), ACENTO));
        tabla.addCell(paso("Autorización", v.fechaAutorizacion(), ACENTO));
        tabla.addCell(paso("Consumo", v.fechaConsumo(), ACENTO));
        if (anulado) {
            tabla.addCell(paso("Anulación", v.fechaAnulacion(), ROJO));
        }
        return tabla;
    }

    private PdfPCell paso(String nombre, LocalDateTime fecha, Color color) {
        boolean hecho = fecha != null;
        Phrase p = new Phrase();
        p.setLeading(11.5f);
        p.add(new Chunk(nombre, hecho ? F_PASO : FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, Font.NORMAL, GRIS)));
        p.add(Chunk.NEWLINE);
        p.add(new Chunk(hecho ? fecha.format(FORMATO_FECHA) : "Pendiente", F_FECHA));
        PdfPCell celda = new PdfPCell(p);
        celda.setBorder(Rectangle.TOP);
        celda.setBorderWidthTop(3);
        celda.setBorderColorTop(hecho ? color : PENDIENTE);
        celda.setPaddingTop(6);
        celda.setPaddingLeft(0);
        celda.setPaddingRight(8);
        celda.setPaddingBottom(2);
        return celda;
    }

    private PdfPTable seccion(String titulo, List<Campo> campos) {
        PdfPTable tabla = new PdfPTable(2);
        tabla.setWidthPercentage(100);
        tabla.setSpacingBefore(14);
        tabla.addCell(celdaSeccion(titulo, 2, GUINDA, F_SECCION));
        campos.forEach(c -> tabla.addCell(celdaCampo(c)));
        if (campos.size() % 2 != 0) {
            tabla.addCell(celdaCampoVacia());
        }
        return tabla;
    }

    private PdfPTable anulacion(ValeDetalle v) {
        PdfPTable tabla = new PdfPTable(1);
        tabla.setWidthPercentage(100);
        tabla.setSpacingBefore(14);
        Phrase p = new Phrase();
        p.setLeading(13);
        p.add(new Chunk("VALE ANULADO", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, Font.NORMAL, ROJO)));
        p.add(new Chunk("   " + (v.fechaAnulacion() == null ? "" : v.fechaAnulacion().format(FORMATO_FECHA)), FontFactory.getFont(FontFactory.HELVETICA, 8, Font.NORMAL, ROJO)));
        p.add(Chunk.NEWLINE);
        p.add(new Chunk("Motivo: " + valorOSinDato(v.observacionAnulacion()), FontFactory.getFont(FontFactory.HELVETICA, 10, Font.NORMAL, TEXTO)));
        PdfPCell celda = new PdfPCell(p);
        celda.setBorder(Rectangle.NO_BORDER);
        celda.setPadding(10);
        celda.setCellEvent(new Redondeada(ROJO_SUAVE, new Color(0xF4, 0xB9, 0xB2), 7));
        tabla.addCell(celda);
        return tabla;
    }

    private PdfPTable observaciones(String texto) {
        PdfPTable tabla = new PdfPTable(1);
        tabla.setWidthPercentage(100);
        tabla.setSpacingBefore(14);
        tabla.addCell(celdaSeccion("Observaciones", 1, GUINDA, F_SECCION));
        PdfPCell celda = new PdfPCell(new Phrase(valorOSinDato(texto), F_VALOR));
        celda.setBorder(Rectangle.NO_BORDER);
        celda.setPaddingTop(7);
        celda.setPaddingLeft(0);
        celda.setMinimumHeight(40);
        tabla.addCell(celda);
        return tabla;
    }

    private PdfPTable firmas() {
        PdfPTable tabla = new PdfPTable(new float[] {1f, 0.18f, 1f});
        tabla.setWidthPercentage(100);
        tabla.setSpacingBefore(56);
        tabla.setKeepTogether(true);
        tabla.addCell(celdaFirma("Firma del trabajador", "Nombre y DNI"));
        PdfPCell hueco = new PdfPCell();
        hueco.setBorder(Rectangle.NO_BORDER);
        tabla.addCell(hueco);
        tabla.addCell(celdaFirma("V°B° Jefatura", "Sello y firma"));
        return tabla;
    }

    // ---------- Celdas ----------

    private PdfPCell celdaSeccion(String texto, int columnas, Color linea, Font fuente) {
        PdfPCell celda = new PdfPCell(new Phrase(texto.toUpperCase(Locale.ROOT), fuente));
        celda.setColspan(columnas);
        celda.setBorder(Rectangle.BOTTOM);
        celda.setBorderWidthBottom(1.2f);
        celda.setBorderColorBottom(linea);
        celda.setPaddingLeft(0);
        celda.setPaddingBottom(5);
        return celda;
    }

    private PdfPCell celdaCampo(Campo c) {
        Phrase p = new Phrase();
        p.setLeading(12.5f);
        p.add(new Chunk(c.etiqueta().toUpperCase(Locale.ROOT), F_ETIQUETA));
        p.add(Chunk.NEWLINE);
        p.add(new Chunk(c.valor(), F_VALOR));
        PdfPCell celda = new PdfPCell(p);
        celda.setBorder(Rectangle.BOTTOM);
        celda.setBorderWidthBottom(0.6f);
        celda.setBorderColorBottom(LINEA);
        celda.setPaddingLeft(0);
        celda.setPaddingRight(10);
        celda.setPaddingTop(7);
        celda.setPaddingBottom(6);
        return celda;
    }

    private PdfPCell celdaCampoVacia() {
        PdfPCell celda = new PdfPCell(new Phrase(""));
        celda.setBorder(Rectangle.BOTTOM);
        celda.setBorderWidthBottom(0.6f);
        celda.setBorderColorBottom(LINEA);
        return celda;
    }

    private PdfPCell celdaFirma(String texto, String sub) {
        Phrase p = new Phrase();
        p.setLeading(11);
        p.add(new Chunk(texto, F_FIRMA));
        p.add(Chunk.NEWLINE);
        p.add(new Chunk(sub, F_FIRMA_SUB));
        PdfPCell celda = new PdfPCell(p);
        celda.setBorder(Rectangle.TOP);
        celda.setBorderWidthTop(0.8f);
        celda.setBorderColorTop(GRIS);
        celda.setHorizontalAlignment(Element.ALIGN_CENTER);
        celda.setPaddingTop(5);
        return celda;
    }

    /** Fondo con esquinas redondeadas detrás de una celda. */
    private static final class Redondeada implements PdfPCellEvent {
        private final Color relleno;
        private final Color borde;
        private final float radio;

        Redondeada(Color relleno, Color borde, float radio) {
            this.relleno = relleno;
            this.borde = borde;
            this.radio = radio;
        }

        @Override
        public void cellLayout(PdfPCell celda, Rectangle r, PdfContentByte[] lienzos) {
            PdfContentByte cb = lienzos[PdfPTable.BACKGROUNDCANVAS];
            cb.saveState();
            cb.setColorFill(relleno);
            cb.setColorStroke(borde);
            cb.setLineWidth(0.7f);
            cb.roundRectangle(r.getLeft() + 0.4f, r.getBottom() + 0.4f, r.getWidth() - 0.8f, r.getHeight() - 0.8f, radio);
            cb.fillStroke();
            cb.restoreState();
        }
    }

    // ---------- Cabecera (banda con logo y estado) y pie de página ----------

    private static final class MarcoPagina extends PdfPageEventHelper {
        private final ValeDetalle vale;
        private final String generado = LocalDateTime.now().format(FORMATO_FECHA);
        private final BitMatrix qr;

        MarcoPagina(ValeDetalle vale) {
            this.vale = vale;
            this.qr = QrVale.matriz(QrVale.contenido(vale.codigoVale()));
        }

        @Override
        public void onEndPage(PdfWriter escritor, Document documento) {
            PdfContentByte cb = escritor.getDirectContent();
            banda(escritor, cb);
            logo(cb, MARGEN, ALTO - 66, 38);
            marca(cb);
            codigo(cb);
            codigoQr(cb);
            pie(cb, escritor.getPageNumber());
        }

        /**
         * QR del vale en una tarjeta blanca (zona de silencio incluida) al extremo derecho de la banda.
         * Se dibuja con vectores: queda nítido al imprimir y no pesa.
         */
        private void codigoQr(PdfContentByte cb) {
            float lado = QR_LADO;
            float x = ANCHO - MARGEN - QR_TARJETA_ANCHO;
            float y = ALTO - BANDA + 9;
            cb.saveState();
            cb.setColorFill(Color.WHITE);
            cb.roundRectangle(x, y, QR_TARJETA_ANCHO, BANDA - 18, 6);
            cb.fill();
            cb.restoreState();

            int n = qr.getWidth();
            float modulo = lado / n;
            float x0 = x + (QR_TARJETA_ANCHO - lado) / 2;
            float y0 = y + 15;
            cb.saveState();
            cb.setColorFill(TEXTO);
            for (int fila = 0; fila < n; fila++) {
                for (int col = 0; col < n; col++) {
                    if (qr.get(col, fila)) {
                        cb.rectangle(x0 + col * modulo, y0 + (n - 1 - fila) * modulo, modulo, modulo);
                    }
                }
            }
            cb.fill();
            cb.restoreState();

            try {
                BaseFont negrita = BaseFont.createFont(BaseFont.HELVETICA_BOLD, BaseFont.WINANSI, false);
                cb.beginText();
                cb.setFontAndSize(negrita, 5.4f);
                cb.setColorFill(GRIS);
                cb.showTextAligned(PdfContentByte.ALIGN_CENTER, "ESCANEAR EN EL GRIFO", x + QR_TARJETA_ANCHO / 2, y + 6, 0);
                cb.endText();
            } catch (Exception e) {
                throw new PdfGenerationException("No se pudo dibujar la leyenda del QR", e);
            }
        }

        private void banda(PdfWriter escritor, PdfContentByte cb) {
            cb.saveState();
            cb.rectangle(0, ALTO - BANDA, ANCHO, BANDA);
            cb.clip();
            cb.newPath();
            cb.paintShading(PdfShading.simpleAxial(escritor, 0, ALTO, ANCHO, ALTO - BANDA, GUINDA, GUINDA_OSCURO));
            cb.restoreState();
            // filo ámbar bajo la banda
            cb.saveState();
            cb.setColorFill(AMBAR);
            cb.rectangle(0, ALTO - BANDA - 2.5f, ANCHO, 2.5f);
            cb.fill();
            cb.restoreState();
        }

        /** Marca de CombustiControl: ficha coral, vale blanco con muescas y llama ámbar, sello de confirmación. */
        private void logo(PdfContentByte cb, float x, float y, float t) {
            cb.saveState();
            cb.setColorFill(new Color(0xE0, 0x3E, 0x58));
            cb.roundRectangle(x, y, t, t, t * 0.24f);
            cb.fill();
            cb.restoreState();

            float cx = x + t / 2, cy = y + t / 2;
            cb.saveState();
            cb.transform(AffineTransform.getRotateInstance(Math.toRadians(-8), cx, cy));
            cb.setColorFill(Color.WHITE);
            cb.roundRectangle(cx - 14, cy - 9.5f, 28, 19, 3.4f);
            cb.fill();
            cb.setColorFill(new Color(0xE0, 0x3E, 0x58));
            cb.circle(cx - 14, cy, 2.7f);
            cb.fill();
            cb.circle(cx + 14, cy, 2.7f);
            cb.fill();
            cb.setColorFill(new Color(0xF2, 0x8B, 0x1E));
            cb.moveTo(cx, cy + 7.5f);
            cb.curveTo(cx + 1.2f, cy + 3.5f, cx + 5.2f, cy + 1.5f, cx + 4.6f, cy - 2.8f);
            cb.curveTo(cx + 4.1f, cy - 6.4f, cx - 4.1f, cy - 6.4f, cx - 4.6f, cy - 2.8f);
            cb.curveTo(cx - 5.2f, cy + 0.5f, cx - 1.2f, cy + 2f, cx, cy + 7.5f);
            cb.fill();
            cb.setColorFill(AMBAR);
            cb.moveTo(cx, cy + 2.2f);
            cb.curveTo(cx + 0.6f, cy, cx + 2.4f, cy - 0.8f, cx + 2f, cy - 3f);
            cb.curveTo(cx + 1.6f, cy - 4.6f, cx - 1.6f, cy - 4.6f, cx - 2f, cy - 3f);
            cb.curveTo(cx - 2.4f, cy - 1.4f, cx - 0.6f, cy - 0.4f, cx, cy + 2.2f);
            cb.fill();
            cb.restoreState();

            // sello de confirmación
            cb.saveState();
            cb.setColorFill(new Color(0x14, 0xB8, 0xA6));
            cb.circle(x + t - 4f, y + 4f, 6.2f);
            cb.fill();
            cb.setColorStroke(Color.WHITE);
            cb.setLineWidth(1.5f);
            cb.setLineCap(PdfContentByte.LINE_CAP_ROUND);
            cb.setLineJoin(PdfContentByte.LINE_JOIN_ROUND);
            cb.moveTo(x + t - 6.8f, y + 4.2f);
            cb.lineTo(x + t - 4.6f, y + 2.2f);
            cb.lineTo(x + t - 1.4f, y + 6f);
            cb.stroke();
            cb.restoreState();
        }

        private void marca(PdfContentByte cb) {
            float x = MARGEN + 38 + 12;
            float base = ALTO - 50;
            try {
                BaseFont negrita = BaseFont.createFont(BaseFont.HELVETICA_BOLD, BaseFont.WINANSI, false);
                BaseFont normal = BaseFont.createFont(BaseFont.HELVETICA, BaseFont.WINANSI, false);
                cb.beginText();
                cb.setFontAndSize(negrita, 16);
                cb.setColorFill(Color.WHITE);
                cb.setTextMatrix(x, base);
                cb.showText("Combusti");
                float ancho = negrita.getWidthPoint("Combusti", 16);
                cb.setColorFill(AMBAR);
                cb.setTextMatrix(x + ancho, base);
                cb.showText("Control");
                cb.setFontAndSize(normal, 8.5f);
                cb.setColorFill(new Color(0xF2, 0xC9, 0xD2));
                cb.setTextMatrix(x, base - 14);
                cb.showText("Vale de combustible");
                cb.endText();
            } catch (Exception e) {
                throw new PdfGenerationException("No se pudo dibujar la cabecera del vale", e);
            }
        }

        private void codigo(PdfContentByte cb) {
            try {
                BaseFont negrita = BaseFont.createFont(BaseFont.HELVETICA_BOLD, BaseFont.WINANSI, false);
                float derecha = ANCHO - MARGEN - QR_TARJETA_ANCHO - 14; // el QR ocupa el extremo derecho de la banda
                cb.beginText();
                cb.setFontAndSize(negrita, 7.5f);
                cb.setColorFill(new Color(0xF2, 0xC9, 0xD2));
                cb.showTextAligned(PdfContentByte.ALIGN_RIGHT, "VALE N°", derecha, ALTO - 34, 0);
                cb.setFontAndSize(negrita, 24);
                cb.setColorFill(Color.WHITE);
                cb.showTextAligned(PdfContentByte.ALIGN_RIGHT, vale.codigoVale(), derecha, ALTO - 58, 0);
                cb.endText();

                // etiqueta de estado
                String texto = vale.estado().name();
                float ancho = negrita.getWidthPoint(texto, 8) + 18;
                float x = derecha - ancho, y = ALTO - 88;
                cb.saveState();
                cb.setColorFill(colorEstado(vale.estado()));
                cb.roundRectangle(x, y, ancho, 15, 7.5f);
                cb.fill();
                cb.restoreState();
                cb.beginText();
                cb.setFontAndSize(negrita, 8);
                cb.setColorFill(Color.WHITE);
                cb.showTextAligned(PdfContentByte.ALIGN_CENTER, texto, x + ancho / 2, y + 4.6f, 0);
                cb.endText();
            } catch (Exception e) {
                throw new PdfGenerationException("No se pudo dibujar el código del vale", e);
            }
        }

        private void pie(PdfContentByte cb, int pagina) {
            try {
                BaseFont normal = BaseFont.createFont(BaseFont.HELVETICA, BaseFont.WINANSI, false);
                cb.saveState();
                cb.setColorStroke(LINEA);
                cb.setLineWidth(0.7f);
                cb.moveTo(MARGEN, 42);
                cb.lineTo(ANCHO - MARGEN, 42);
                cb.stroke();
                cb.beginText();
                cb.setFontAndSize(normal, 7.5f);
                cb.setColorFill(GRIS);
                cb.showTextAligned(PdfContentByte.ALIGN_LEFT, "CombustiControl · Control de vales de combustible", MARGEN, 29, 0);
                cb.showTextAligned(PdfContentByte.ALIGN_RIGHT, "Generado el " + generado + " · Página " + pagina, ANCHO - MARGEN, 29, 0);
                cb.endText();
                cb.restoreState();
            } catch (Exception e) {
                throw new PdfGenerationException("No se pudo dibujar el pie del vale", e);
            }
        }

        private static Color colorEstado(EstadoVale estado) {
            return switch (estado) {
                case EMITIDO -> new Color(0x3B, 0x82, 0xF6);
                case AUTORIZADO -> new Color(0x8B, 0x5C, 0xF6);
                case CONSUMIDO -> new Color(0xF2, 0x8B, 0x1E);
                case USADO -> new Color(0x16, 0xA3, 0x4A);
                case ANULADO -> ROJO;
            };
        }
    }

    // ---------- Formato de valores ----------

    private static Campo campo(String etiqueta, String valor) {
        return new Campo(etiqueta, valorOSinDato(valor));
    }

    private static String numero(BigDecimal valor) {
        return valor == null ? SIN_DATO : String.format(Locale.US, "%,.2f", valor);
    }

    private static String moneda(BigDecimal valor) {
        return valor == null ? SIN_DATO : MONEDA + " " + String.format(Locale.US, "%,.2f", valor);
    }

    private static String valorOSinDato(String valor) {
        return valor == null || valor.isBlank() ? SIN_DATO : valor;
    }
}
