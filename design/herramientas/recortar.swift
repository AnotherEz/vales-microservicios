// Uso: swift recortar.swift entrada.png salida.png
// Recorta el sujeto principal con Vision (macOS 14+) y guarda un PNG con transparencia.
import Foundation
import Vision
import CoreImage
import AppKit

let a = CommandLine.arguments
guard a.count == 3 else { print("uso: recortar entrada salida"); exit(1) }
guard let img = NSImage(contentsOfFile: a[1]), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { print("no se pudo leer"); exit(1) }
let req = VNGenerateForegroundInstanceMaskRequest()
let h = VNImageRequestHandler(cgImage: cg, options: [:])
try h.perform([req])
guard let r = req.results?.first else { print("sin sujeto"); exit(2) }
let buf = try r.generateMaskedImage(ofInstances: r.allInstances, from: h, croppedToInstancesExtent: false)
let ci = CIImage(cvPixelBuffer: buf)
let ctx = CIContext()
guard let out = ctx.createCGImage(ci, from: ci.extent) else { print("fallo al crear imagen"); exit(3) }
let rep = NSBitmapImageRep(cgImage: out)
try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))
print("ok \(out.width)x\(out.height)")
