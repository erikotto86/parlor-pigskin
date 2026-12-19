import SwiftUI
import AppKit

@main
struct ParlorPigskinApp: App {
    @StateObject private var game = Game()

    init() {
        let args = CommandLine.arguments
        if let i = args.firstIndex(of: "--snapshot"), i + 1 < args.count {
            MainActor.assumeIsolated { Tools.snapshots(to: args[i + 1]) }
            exit(0)
        }
        if let i = args.firstIndex(of: "--simulate") {
            let n = i + 1 < args.count ? Int(args[i + 1]) ?? 200 : 200
            MainActor.assumeIsolated { Tools.simulate(games: n) }
            exit(0)
        }
    }

    var body: some Scene {
        WindowGroup("Parlor Pigskin") {
            RootView().environmentObject(game)
        }
        .defaultSize(width: 1280, height: 840)
        .commands { CommandGroup(replacing: .newItem) {} }
    }
}

@MainActor
enum Tools {
    static func png<V: View>(_ view: V, _ w: CGFloat, _ h: CGFloat, _ path: String) {
        let r = ImageRenderer(content: view.frame(width: w, height: h))
        r.scale = 1
        guard let img = r.nsImage, let tiff = img.tiffRepresentation,
              let rep = NSBitmapImageRep(data: tiff),
              let data = rep.representation(using: .png, properties: [:]) else {
            print("render failed: \(path)"); return
        }
        try? data.write(to: URL(fileURLWithPath: path))
        print("wrote \(path)")
    }

    static func snapshots(to dir: String) {
        let g = Game()
        g.headless = true
        func shot(_ name: String) { png(Board().environmentObject(g), Layout.w, Layout.h, "\(dir)/\(name).png") }
        shot("title")
        g.vsComputer = false
        g.startGame()
        shot("formation")
        g.choose(.t); g.choose(.wing)
        var seenT = false, seenWing = false, seenMini = false
        for _ in 0..<400 {
            g.act(instant: true)
            guard g.phase == .call, g.hitKey != nil else {
                if case .roll(.fumble) = g.phase, !seenMini { seenMini = true; shot("fumble") }
                continue
            }
            let f = g.formations[g.offense]
            if f == .t && !seenT { seenT = true; shot("board-t") }
            if f == .wing && !seenWing { seenWing = true; shot("board-wing") }
            if seenT && seenWing && seenMini { break }
        }
        png(IconView(), 1024, 1024, "\(dir)/icon.png")
    }

    static func simulate(games: Int) {
        var points = 0, plays = 0, ties = 0, maxScore = 0
        var byFormation: [Formation: (pts: Int, n: Int)] = [.t: (0, 0), .wing: (0, 0)]
        for _ in 0..<games {
            let g = Game()
            g.headless = true
            g.vsComputer = false
            g.startGame()
            var steps = 0
            var f1: [Formation?] = [nil, nil]
            var half1 = [0, 0]
            while g.phase != .final && steps < 5000 {
                if g.phase == .halftime { half1 = g.score; for t in 0..<2 { if let f = f1[t] { byFormation[f]!.pts += g.score[t]; byFormation[f]!.n += 1 } } }
                if g.half == 1, g.phase == .call { f1 = g.formations }
                if g.phase == .call { plays += 1 }
                g.act(instant: true)
                steps += 1
                precondition(g.spot >= 0 && g.spot <= 100, "spot out of range")
                precondition(g.down >= 1 && g.down <= 4, "down out of range")
            }
            precondition(g.phase == .final, "game did not finish")
            _ = half1
            points += g.score[0] + g.score[1]
            maxScore = max(maxScore, g.score[0], g.score[1])
            if g.score[0] == g.score[1] { ties += 1 }
        }
        print("games \(games)  avg points/team \(Double(points) / Double(games * 2))  avg plays/game \(plays / games)  ties \(ties)  max \(maxScore)")
        for (f, v) in byFormation { print("  first-half points with \(f.title): \(Double(v.pts) / Double(max(v.n, 1)))") }
    }
}
