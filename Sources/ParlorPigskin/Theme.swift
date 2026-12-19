import SwiftUI

enum Layout {
    static let w: CGFloat = 1280
    static let h: CGFloat = 840
}

/// Spot inks on cream card stock.
enum Ink {
    static let paper = Color(red: 0.945, green: 0.922, blue: 0.867)
    static let paperShade = Color(red: 0.89, green: 0.86, blue: 0.79)
    static let forest = Color(red: 0.07, green: 0.31, blue: 0.19)
    static let field = Color(red: 0.14, green: 0.58, blue: 0.31)
    static let red = Color(red: 0.86, green: 0.25, blue: 0.16)
    static let blue = Color(red: 0.11, green: 0.42, blue: 0.76)
    static let black = Color(red: 0.10, green: 0.09, blue: 0.08)
    static let leather = Color(red: 0.47, green: 0.23, blue: 0.15)
}

extension Font {
    static func poster(_ s: CGFloat) -> Font { .custom("Futura-CondensedExtraBold", size: s) }
    static func block(_ s: CGFloat) -> Font { .custom("Futura-Bold", size: s) }
    static func sign(_ s: CGFloat) -> Font { .custom("Futura-Medium", size: s) }
    static func chart(_ s: CGFloat) -> Font { .custom("HelveticaNeue-CondensedBold", size: s) }
    static func wire(_ s: CGFloat) -> Font { .custom("Courier-Bold", size: s) }
}

struct SeededRNG: RandomNumberGenerator {
    var state: UInt64
    init(seed: UInt64) { state = seed }
    mutating func next() -> UInt64 {
        state &+= 0x9E3779B97F4A7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}

/// Speckle and foxing so flat colour reads as old printed card.
struct PaperGrain: View {
    var dots = 2600
    var body: some View {
        Canvas { ctx, size in
            var rng = SeededRNG(seed: 1963)
            for _ in 0..<dots {
                let x = CGFloat.random(in: 0..<size.width, using: &rng)
                let y = CGFloat.random(in: 0..<size.height, using: &rng)
                let r = CGFloat.random(in: 0.4...1.3, using: &rng)
                let a = Double.random(in: 0.03...0.10, using: &rng)
                ctx.fill(Path(ellipseIn: CGRect(x: x, y: y, width: r, height: r)),
                         with: .color(Color(red: 0.35, green: 0.25, blue: 0.12).opacity(a)))
            }
            for _ in 0..<14 {
                let x = CGFloat.random(in: 0..<size.width, using: &rng)
                let y = CGFloat.random(in: 0..<size.height, using: &rng)
                let r = CGFloat.random(in: 30...110, using: &rng)
                ctx.fill(Path(ellipseIn: CGRect(x: x, y: y, width: r, height: r * 0.7)),
                         with: .color(Color(red: 0.6, green: 0.45, blue: 0.2).opacity(0.025)))
            }
        }
        .allowsHitTesting(false)
    }
}

/// Flat colour block with a hard offset shadow, like a two-pass print.
struct PrintButton: ButtonStyle {
    var color: Color = Ink.red
    var size: CGFloat = 22

    func makeBody(configuration: Configuration) -> some View {
        Face(configuration: configuration, color: color, size: size)
    }

    private struct Face: View {
        let configuration: Configuration
        let color: Color
        let size: CGFloat
        @Environment(\.isEnabled) private var enabled

        var body: some View {
            let down = configuration.isPressed
            configuration.label
                .font(.poster(size))
                .foregroundStyle(Ink.paper)
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .padding(.horizontal, 12)
                .padding(.vertical, 7)
                .frame(maxWidth: .infinity)
                .background(enabled ? color : Ink.paperShade)
                .overlay(Rectangle().stroke(Ink.black, lineWidth: 2))
                .background(Ink.black.offset(x: down ? 0 : 4, y: down ? 0 : 4))
                .offset(x: down ? 3 : 0, y: down ? 3 : 0)
                .opacity(enabled ? 1 : 0.55)
                .contentShape(Rectangle())
        }
    }
}

struct FootballShape: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: r.minX, y: r.midY))
        p.addQuadCurve(to: CGPoint(x: r.maxX, y: r.midY), control: CGPoint(x: r.midX, y: r.minY - r.height * 0.42))
        p.addQuadCurve(to: CGPoint(x: r.minX, y: r.midY), control: CGPoint(x: r.midX, y: r.maxY + r.height * 0.42))
        p.closeSubpath()
        return p
    }
}

/// A leather ball with the colour plate printed slightly off-register.
struct Football: View {
    var width: CGFloat
    var body: some View {
        let h = width * 0.56
        let line = max(1.5, width * 0.018)
        ZStack {
            FootballShape().fill(Ink.leather).offset(x: width * 0.02, y: width * 0.02)
            FootballShape().stroke(Ink.black, lineWidth: line)
            HStack(spacing: width * 0.50) {
                Capsule().fill(Ink.paper).frame(width: width * 0.045, height: h * 0.62)
                Capsule().fill(Ink.paper).frame(width: width * 0.045, height: h * 0.62)
            }
            Rectangle().fill(Ink.paper).frame(width: width * 0.26, height: line * 1.4).offset(y: -h * 0.16)
            HStack(spacing: width * 0.045) {
                ForEach(0..<5, id: \.self) { _ in
                    Rectangle().fill(Ink.paper).frame(width: line * 1.4, height: h * 0.16)
                }
            }
            .offset(y: -h * 0.16)
        }
        .frame(width: width, height: h)
    }
}

struct Die: View {
    var face: Int
    var color: Color
    var size: CGFloat = 62

    private static let pips: [Int: [Int]] = [
        1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
    ]

    var body: some View {
        let on = Die.pips[face] ?? []
        ZStack {
            RoundedRectangle(cornerRadius: size * 0.16).fill(Ink.black).offset(x: 3, y: 3)
            RoundedRectangle(cornerRadius: size * 0.16).fill(color)
            RoundedRectangle(cornerRadius: size * 0.16).stroke(Ink.black, lineWidth: 2)
            VStack(spacing: size * 0.1) {
                ForEach(0..<3, id: \.self) { row in
                    HStack(spacing: size * 0.1) {
                        ForEach(0..<3, id: \.self) { col in
                            Circle()
                                .fill(Ink.paper)
                                .frame(width: size * 0.17, height: size * 0.17)
                                .opacity(on.contains(row * 3 + col) ? 1 : 0)
                        }
                    }
                }
            }
        }
        .frame(width: size, height: size)
    }
}

struct Star: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        let c = CGPoint(x: r.midX, y: r.midY)
        let outer = min(r.width, r.height) / 2
        for i in 0..<10 {
            let a = Double(i) * .pi / 5 - .pi / 2
            let rad = i % 2 == 0 ? outer : outer * 0.4
            let pt = CGPoint(x: c.x + CGFloat(cos(a)) * rad, y: c.y + CGFloat(sin(a)) * rad)
            if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
        }
        p.closeSubpath()
        return p
    }
}
