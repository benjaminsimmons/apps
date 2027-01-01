// Makes an MP4 from the pictures and the narration scripts/training_video.ts filmed. Uses only what comes with the Mac.
// swift training_video.swift <folder with frames.txt and narration.wav> <video.mp4>
import AVFoundation
import AppKit

func stop(_ why: String) -> Never { FileHandle.standardError.write((why + "\n").data(using: .utf8)!); exit(1) }

let folder = URL(fileURLWithPath: CommandLine.arguments[1]), out = URL(fileURLWithPath: CommandLine.arguments[2])
let silent = folder.appendingPathComponent("silent.mov")
for old in [silent, out] { try? FileManager.default.removeItem(at: old) }

// Each line: when the picture starts, in milliseconds, and its file. The last line is when the video ends, and the last picture again.
let frames = try String(contentsOf: folder.appendingPathComponent("frames.txt"), encoding: .utf8).split(separator: "\n").map { line -> (Int64, String) in
    let parts = line.split(separator: " "); return (Int64(parts[0])!, String(parts[1]))
}
func picture(_ name: String) -> CGImage {
    guard let source = CGImageSourceCreateWithURL(folder.appendingPathComponent(name) as CFURL, nil), let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { stop("cannot read \(name)") }
    return image
}
let first = picture(frames[0].1), width = first.width, height = first.height
let writer = try AVAssetWriter(outputURL: silent, fileType: .mov)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 8_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel]])   // secret-check: allow
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: width, kCVPixelBufferHeightKey as String: height])
writer.add(input)
guard writer.startWriting() else { stop("\(String(describing: writer.error))") }
writer.startSession(atSourceTime: .zero)
for (at, name) in frames {
    autoreleasepool {
        while !input.isReadyForMoreMediaData { usleep(2000) }
        var buffer: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
        CVPixelBufferLockBaseAddress(buffer!, [])
        let context = CGContext(data: CVPixelBufferGetBaseAddress(buffer!), width: width, height: height, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer!),
                                space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
        context.draw(picture(name), in: CGRect(x: 0, y: 0, width: width, height: height))
        CVPixelBufferUnlockBaseAddress(buffer!, [])
        if !adaptor.append(buffer!, withPresentationTime: CMTime(value: at, timescale: 1000)) { stop("\(String(describing: writer.error))") }
    }
}
input.markAsFinished()
await writer.finishWriting()
if writer.status != .completed { stop("\(String(describing: writer.error))") }

// The narration is turned into AAC, then both go into one file without the pictures being squeezed a second time.
let mix = AVMutableComposition()
for (name, kind) in [("silent.mov", AVMediaType.video), ("narration.m4a", .audio)] {
    let asset = AVURLAsset(url: folder.appendingPathComponent(name))
    guard let track = try await asset.loadTracks(withMediaType: kind).first else { stop("no \(kind.rawValue) in \(name)") }
    let length = try await asset.load(.duration)
    try mix.addMutableTrack(withMediaType: kind, preferredTrackID: kCMPersistentTrackID_Invalid)!.insertTimeRange(CMTimeRange(start: .zero, duration: length), of: track, at: .zero)
}
let export = AVAssetExportSession(asset: mix, presetName: AVAssetExportPresetPassthrough)!
export.shouldOptimizeForNetworkUse = true
try await export.export(to: out, as: .mp4)
