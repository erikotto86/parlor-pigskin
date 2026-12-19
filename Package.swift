// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "ParlorPigskin",
    platforms: [.macOS(.v14)],
    targets: [
        .executableTarget(name: "ParlorPigskin", path: "Sources/ParlorPigskin")
    ]
)
