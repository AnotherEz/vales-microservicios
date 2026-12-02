package com.empresa.microserviciogenerarpdf.infrastructure.pdf;

import com.empresa.microserviciogenerarpdf.domain.exception.PdfGenerationException;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.HexFormat;
import java.util.Map;

/**
 * QR del vale: «CCVALE:&lt;código&gt;:&lt;ticket&gt;:&lt;firma&gt;». El ticket es «T001-» y los últimos 8 caracteres del
 * código (el grifo está simulado). La firma es un HMAC-SHA256 de «código:ticket» con el secreto compartido
 * QR_SECRETO, recortado a 10 caracteres hexadecimales. Es la misma fórmula que usa el frontend para verificar lo
 * que se escanea en Atender; si el secreto no coincide en ambos lados, el QR del PDF se rechaza.
 */
final class QrVale {

    private static final String SECRETO_DESARROLLO = "combusticontrol-qr-desarrollo";

    private QrVale() { }

    static String contenido(String codigoVale) {
        String limpio = codigoVale.replaceAll("[^A-Za-z0-9]", "");
        String ticket = "T001-" + limpio.substring(Math.max(0, limpio.length() - 8));
        return "CCVALE:" + codigoVale + ":" + ticket + ":" + firma(codigoVale + ":" + ticket);
    }

    /** Matriz de módulos (sin margen: el margen lo pone quien lo dibuja). */
    static BitMatrix matriz(String contenido) {
        try {
            return new QRCodeWriter().encode(contenido, BarcodeFormat.QR_CODE, 0, 0,
                    Map.of(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M, EncodeHintType.MARGIN, 0));
        } catch (WriterException e) {
            throw new PdfGenerationException("No se pudo generar el QR del vale", e);
        }
    }

    private static String firma(String datos) {
        String secreto = System.getenv("QR_SECRETO");
        if (secreto == null || secreto.isBlank()) {
            secreto = SECRETO_DESARROLLO;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secreto.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(datos.getBytes(StandardCharsets.UTF_8))).substring(0, 10);
        } catch (GeneralSecurityException e) {
            throw new PdfGenerationException("No se pudo firmar el QR del vale", e);
        }
    }
}
