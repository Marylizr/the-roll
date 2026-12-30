import Foundation
import Security
import AppKit
import CoreImage

let command = CommandLine.arguments.dropFirst().first
let stripeHelper = URL(fileURLWithPath: CommandLine.arguments[0]).lastPathComponent == "stripe-training-key"
let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                            kSecAttrService as String: stripeHelper ? "The Roll · Stripe Test" : "The Roll · Vendus Formación",
                            kSecAttrAccount as String: "pixelTrend-training"]
if command == "save" {
    let value = FileHandle.standardInput.readDataToEndOfFile()
    guard !value.isEmpty else { exit(2) }
    var item = query
    item[kSecValueData as String] = value
    let result = SecItemAdd(item as CFDictionary, nil)
    if result == errSecDuplicateItem {
        exit(SecItemUpdate(query as CFDictionary, [kSecValueData as String: value] as CFDictionary) == errSecSuccess ? 0 : 1)
    }
    exit(result == errSecSuccess ? 0 : 1)
} else if command == "read" {
    var item = query
    item[kSecReturnData as String] = true
    var value: CFTypeRef?
    guard SecItemCopyMatching(item as CFDictionary, &value) == errSecSuccess, let data = value as? Data else { exit(1) }
    FileHandle.standardOutput.write(data)
} else if command == "qr" {
    let filter = CIFilter(name: "CIQRCodeGenerator")!
    filter.setValue(FileHandle.standardInput.readDataToEndOfFile(), forKey: "inputMessage")
    filter.setValue("M", forKey: "inputCorrectionLevel")
    let qr = filter.outputImage!
    let bounds = qr.extent.insetBy(dx: -4, dy: -4)
    let canvas = qr.composited(over: CIImage(color: CIColor.white).cropped(to: bounds))
    let image = canvas.transformed(by: CGAffineTransform(scaleX: 10, y: 10))
    let cg = CIContext().createCGImage(image, from: image.extent)!
    FileHandle.standardOutput.write(NSBitmapImageRep(cgImage: cg).representation(using: .png, properties: [:])!)
} else { exit(2) }
