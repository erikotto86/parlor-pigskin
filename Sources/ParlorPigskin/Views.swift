import SwiftUI

// MARK: - Root

struct RootView: View {
    var body: some View {
        GeometryReader { geo in
            let s = min(geo.size.width / Layout.w, geo.size.height / Layout.h)
            Board()
                .frame(width: Layout.w, height: Layout.h)
                .scaleEffect(s)
                .frame(width: geo.size.width, height: geo.size.height)
        }
        .background(Ink.black)
        .frame(minWidth: 960, minHeight: 630)
    }
}

struct Board: View {
    @EnvironmentObject var game: Game
    @State private var showRules = false

    var body: some View {
        ZStack {
            Ink.paper
            if game.phase == .title {
                TitleView(showRules: $showRules)
            } else {
                GameView(showRules: $showRules)
            }
            PaperGrain().blendMode(.multiply)
            if showRules { RulesCard(show: $showRules) }
        }
        .frame(width: Layout.w, height: Layout.h)
        .clipped()
    }
}

// MARK: - Title

struct TitleView: View {
    @EnvironmentObject var game: Game
    @Binding var showRules: Bool

    var body: some View {
        HStack(spacing: 56) {
            CoverCard()
                .frame(width: 450, height: 772)
            VStack(alignment: .leading, spacing: 20) {
                Text("THE DICE FOOTBALL GAME")
                    .font(.poster(50)).foregroundStyle(Ink.forest)
                Text("Sixteen plays, two formations and a pair of dice. Call the signals, shake the cup and read your fate off the chart.")
                    .font(.sign(17)).foregroundStyle(Ink.black).lineSpacing(3)
                    .frame(maxWidth: 560, alignment: .leading)

                setting("YOUR OPPONENT") {
                    Chip("THE COACH (COMPUTER)", on: game.vsComputer) { game.vsComputer = true }
                    Chip("A FRIEND AT THIS MAC", on: !game.vsComputer) { game.vsComputer = false }
                }
                setting("LENGTH OF EACH HALF") {
                    ForEach([10, 15, 30], id: \.self) { m in
                        Chip("\(m) MINUTES", on: game.halfMinutes == m) { game.halfMinutes = m }
                    }
                }
                setting("THE TEAMS") {
                    nameField(0, Ink.blue)
                    Text("VS.").font(.poster(22)).foregroundStyle(Ink.forest)
                    nameField(1, Ink.red)
                }

                HStack(spacing: 18) {
                    Button("KICK OFF!") { game.startGame() }
                        .buttonStyle(PrintButton(color: Ink.red, size: 40))
                        .frame(width: 300)
                        .keyboardShortcut(.defaultAction)
                    Button("HOW TO PLAY") { showRules = true }
                        .buttonStyle(PrintButton(color: Ink.forest, size: 24))
                        .frame(width: 190)
                }
                .padding(.top, 14)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.horizontal, 44)
    }

    private func setting<C: View>(_ title: String, @ViewBuilder _ content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.block(14)).kerning(2).foregroundStyle(Ink.forest)
            HStack(spacing: 12) { content() }
        }
    }

    private func nameField(_ i: Int, _ color: Color) -> some View {
        TextField("", text: Binding(
            get: { game.names[i] },
            set: { game.names[i] = String($0.uppercased().prefix(10)) }))
            .textFieldStyle(.plain)
            .font(.poster(26))
            .foregroundStyle(color)
            .multilineTextAlignment(.center)
            .frame(width: 170)
            .padding(.vertical, 5)
            .overlay(Rectangle().stroke(color, lineWidth: 2))
    }
}

struct Chip: View {
    let title: String
    let on: Bool
    let action: () -> Void
    init(_ title: String, on: Bool, action: @escaping () -> Void) {
        self.title = title; self.on = on; self.action = action
    }
    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.block(13)).kerning(1)
                .foregroundStyle(on ? Ink.paper : Ink.forest)
                .padding(.horizontal, 14).padding(.vertical, 9)
                .background(on ? Ink.forest : Ink.paper)
                .overlay(Rectangle().stroke(Ink.forest, lineWidth: 2))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

/// The pamphlet cover: tall card, spot colours, heavy block type.
struct CoverCard: View {
    var body: some View {
        ZStack {
            Rectangle().fill(Ink.black.opacity(0.25)).offset(x: 7, y: 8)
            Rectangle().fill(Color(red: 0.965, green: 0.95, blue: 0.91))
            VStack(spacing: 0) {
                ZStack {
                    VStack(spacing: 0) {
                        Ink.blue.frame(height: 30)
                        Ink.paper.frame(height: 12)
                        Ink.red.frame(height: 30)
                        Ink.paper.frame(height: 12)
                        Ink.blue.frame(height: 30)
                    }
                    .frame(width: 760)
                    .rotationEffect(.degrees(-28))
                    .offset(y: 40)
                    Football(width: 300)
                        .rotationEffect(.degrees(-28))
                        .offset(x: 14, y: 26)
                    HStack {
                        ZStack {
                            Circle().fill(Ink.red)
                            Circle().stroke(Ink.paper, lineWidth: 3).padding(6)
                            VStack(spacing: -4) {
                                Text("TWO").font(.block(15))
                                Text("DICE").font(.poster(26))
                            }
                            .foregroundStyle(Ink.paper)
                        }
                        .frame(width: 92, height: 92)
                        Spacer()
                        HStack(spacing: 6) {
                            ForEach(0..<3, id: \.self) { i in
                                Star().fill(i == 1 ? Ink.red : Ink.blue).frame(width: 26, height: 26)
                            }
                        }
                    }
                    .padding(20)
                    .frame(width: 450)
                    .frame(maxHeight: .infinity, alignment: .top)
                }
                .frame(width: 450, height: 350)
                .clipped()

                VStack(alignment: .trailing, spacing: -14) {
                    Text("Parlor").font(.poster(84)).foregroundStyle(Ink.red)
                    Text("PIGSKIN").font(.poster(104)).foregroundStyle(Ink.forest)
                }
                .frame(maxWidth: .infinity, alignment: .trailing)
                .padding(.trailing, 24)
                .padding(.top, 4)

                Text("A POULIOTTO Football Game")
                    .font(.block(21)).kerning(0.5)
                    .foregroundStyle(Ink.red)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    .padding(.trailing, 24)
                    .padding(.top, 2)

                Spacer(minLength: 0)

                VStack(alignment: .leading, spacing: 9) {
                    Text("YOU CALL THE SIGNALS!")
                    Text("SIXTEEN PLAYS · TWO DICE")
                    Text("FOR ONE OR TWO ARMCHAIR QUARTERBACKS")
                }
                .font(.custom("Futura-MediumItalic", size: 20).weight(.bold))
                .foregroundStyle(Ink.paper)
                .lineLimit(1).minimumScaleFactor(0.6)
                .padding(.horizontal, 22)
                .frame(maxWidth: .infinity, alignment: .leading)
                .frame(height: 150)
                .background(Ink.field)
            }
            Rectangle().stroke(Ink.black.opacity(0.35), lineWidth: 1)
        }
    }
}

// MARK: - Game board

struct GameView: View {
    @EnvironmentObject var game: Game
    @Binding var showRules: Bool

    var body: some View {
        VStack(spacing: 0) {
            Scoreboard(showRules: $showRules).frame(height: 78)
            FieldView().frame(height: 190).padding(.horizontal, 12).padding(.top, 10)
            HStack(alignment: .top, spacing: 12) {
                Group {
                    switch game.phase {
                    case .formation(let t): FormationPicker(team: t)
                    case .halftime, .final: IntermissionCard()
                    default: PlayChart()
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                SidePanel().frame(width: 270)
            }
            .padding(12)
        }
    }
}

struct Scoreboard: View {
    @EnvironmentObject var game: Game
    @Binding var showRules: Bool

    var body: some View {
        HStack(spacing: 0) {
            Button("◀ TITLE") { game.quitToTitle() }
                .buttonStyle(.plain).font(.block(11)).foregroundStyle(Ink.paper.opacity(0.8))
                .frame(width: 80)
            team(0, Ink.blue)
            VStack(spacing: 2) {
                HStack(spacing: 10) {
                    Text(game.half == 1 ? "1ST HALF" : "2ND HALF").font(.block(13)).kerning(1)
                    Text(game.clockText).font(.poster(30))
                        .foregroundStyle(Ink.black)
                        .padding(.horizontal, 10)
                        .background(Ink.paper)
                }
                Text(game.showChains ? "\(game.downText)  ·  BALL ON \(game.spotText)" : " ")
                    .font(.block(14)).kerning(1)
            }
            .foregroundStyle(Ink.paper)
            .frame(width: 380)
            team(1, Ink.red)
            Button("RULES") { showRules = true }
                .buttonStyle(.plain).font(.block(11)).foregroundStyle(Ink.paper.opacity(0.8))
                .frame(width: 80)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Ink.forest)
    }

    private func team(_ t: Int, _ color: Color) -> some View {
        let name = Text(game.names[t]).font(.poster(34)).foregroundStyle(Ink.paper)
        let box = Text("\(game.score[t])").font(.poster(44)).foregroundStyle(Ink.black)
            .frame(width: 84, height: 56)
            .background(Ink.paper)
            .overlay(Rectangle().stroke(color, lineWidth: 4).padding(3))
        let ball = Football(width: 30).opacity(game.offense == t && game.phase != .final ? 1 : 0)
        return HStack(spacing: 14) {
            if t == 0 { ball; name; box } else { box; name; ball }
        }
        .frame(maxWidth: .infinity)
    }
}

struct FieldView: View {
    @EnvironmentObject var game: Game

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width, h = geo.size.height
            let yd = w / 120
            ZStack {
                Canvas { ctx, size in
                    ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(Ink.field))
                    for side in 0..<2 {
                        let x0 = side == 0 ? 0 : 110 * yd
                        var zone = ctx
                        zone.clip(to: Path(CGRect(x: x0, y: 0, width: 10 * yd, height: size.height)))
                        var hatch = Path()
                        var x = x0 - size.height
                        while x < x0 + 10 * yd + size.height {
                            hatch.move(to: CGPoint(x: x, y: size.height))
                            hatch.addLine(to: CGPoint(x: x + size.height * 0.6, y: 0))
                            x += 14
                        }
                        zone.stroke(hatch, with: .color(.white.opacity(0.85)), lineWidth: 2)
                    }
                    for y in stride(from: 0, through: 100, by: 5) {
                        let x = CGFloat(10 + y) * yd
                        var p = Path()
                        p.move(to: CGPoint(x: x, y: 0))
                        p.addLine(to: CGPoint(x: x, y: size.height))
                        ctx.stroke(p, with: .color(.white.opacity(0.92)), lineWidth: y % 10 == 0 ? 2.2 : 1.1)
                    }
                    var ticks = Path()
                    for y in 1..<100 where y % 5 != 0 {
                        let x = CGFloat(10 + y) * yd
                        for fy in [0.0, 0.36, 0.64, 1.0] {
                            let cy = size.height * fy
                            ticks.move(to: CGPoint(x: x, y: max(cy - 5, 0)))
                            ticks.addLine(to: CGPoint(x: x, y: min(cy + 5, size.height)))
                        }
                    }
                    ctx.stroke(ticks, with: .color(.white.opacity(0.8)), lineWidth: 1)
                    for y in stride(from: 10, through: 90, by: 10) {
                        let n = y <= 50 ? y : 100 - y
                        let t = Text("\(n)").font(.poster(24)).foregroundColor(.white)
                        let x = CGFloat(10 + y) * yd
                        ctx.draw(t, at: CGPoint(x: x, y: 24))
                        ctx.draw(t, at: CGPoint(x: x, y: size.height - 24))
                    }
                }
                endZone(0, Ink.blue).position(x: 5 * yd, y: h / 2)
                endZone(1, Ink.red).position(x: 115 * yd, y: h / 2)

                if game.showChains {
                    Rectangle().fill(Ink.black.opacity(0.75)).frame(width: 2.5, height: h)
                        .position(x: (10 + game.ballAbs) * yd, y: h / 2)
                    ZStack(alignment: .top) {
                        Rectangle().fill(Ink.red).frame(width: 4, height: h)
                        Text("1ST").font(.block(9)).foregroundStyle(Ink.paper)
                            .padding(.horizontal, 4).padding(.vertical, 2)
                            .background(Ink.red)
                            .offset(y: h / 2 - 9)
                    }
                    .position(x: (10 + game.lineToGainAbs) * yd, y: h / 2)
                }
                Football(width: 36)
                    .position(x: (10 + game.ballAbs) * yd, y: h / 2)
                    .animation(.easeInOut(duration: 0.55), value: game.ballAbs)
            }
            .clipped()
            .overlay(Rectangle().stroke(Ink.black, lineWidth: 2))
        }
    }

    private func endZone(_ t: Int, _ color: Color) -> some View {
        Text(game.names[t])
            .font(.poster(26)).kerning(3)
            .foregroundStyle(Ink.paper)
            .padding(.horizontal, 10).padding(.vertical, 1)
            .background(color)
            .fixedSize()
            .rotationEffect(.degrees(t == 0 ? -90 : 90))
    }
}

// MARK: - Play charts

struct PlayChart: View {
    @EnvironmentObject var game: Game

    var body: some View {
        let f = game.formations[game.offense] ?? .t
        let plays = Playbook.plays(f)
        VStack(spacing: 0) {
            Text("\(f.title) PLAYS")
                .font(.poster(26)).kerning(3)
                .foregroundStyle(Ink.paper)
                .frame(maxWidth: .infinity).frame(height: 36)
                .background(Ink.forest)
            HStack(alignment: .top, spacing: 0) {
                ForEach(plays) { p in
                    PlayColumn(play: p, big: f == .t)
                    if p != plays.last { Rectangle().fill(Ink.forest).frame(width: 2) }
                }
            }
            .frame(maxHeight: .infinity)
        }
        .overlay(Rectangle().stroke(Ink.forest, lineWidth: 3))
    }
}

struct PlayColumn: View {
    @EnvironmentObject var game: Game
    let play: Play
    let big: Bool

    var body: some View {
        let chosen = game.selected == play
        Button { game.call(play) } label: {
            VStack(spacing: 0) {
                VStack(spacing: -3) {
                    ForEach(play.lines, id: \.self) { Text($0).font(.block(big ? 18 : 14)) }
                }
                .foregroundStyle(chosen ? Ink.red : Ink.forest)
                .frame(height: big ? 62 : 44)
                ForEach(play.keys, id: \.self) { k in
                    let hit = game.lastPlayID == play.id && game.hitKey == k
                    let o = play.outcomes[k] ?? .gain(0)
                    HStack(spacing: 4) {
                        Text("\(k)").frame(width: big ? 19 : 17, alignment: .trailing)
                        Text("—").fixedSize()
                        Text(o.label).lineLimit(1).minimumScaleFactor(0.6).layoutPriority(1)
                        Spacer(minLength: 0)
                    }
                    .font(.chart(big ? 14 : 10.5))
                    .foregroundStyle(hit ? Ink.red : Ink.black)
                    .padding(.horizontal, 8)
                    .frame(height: big ? 30 : 12.3)
                    .overlay(
                        RoundedRectangle(cornerRadius: 7)
                            .stroke(Ink.red, lineWidth: 2)
                            .padding(.horizontal, 3)
                            .opacity(hit ? 1 : 0))
                }
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(chosen ? Ink.red.opacity(0.09) : Color.clear)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(!(game.canCall && game.humanTurn))
    }
}

struct FormationPicker: View {
    @EnvironmentObject var game: Game
    let team: Int

    var body: some View {
        let ai = game.isAI(team)
        VStack(spacing: 18) {
            Text(ai ? "THE COACH IS CHOOSING…" : "\(game.names[team]): CHOOSE YOUR FORMATION")
                .font(.poster(34)).foregroundStyle(Ink.forest)
            Text("You keep it for the whole half.")
                .font(.sign(15)).foregroundStyle(Ink.black)
            HStack(spacing: 24) {
                card(.t, "Read the dice as a TOTAL, 2 to 12.",
                     "Steady and dependable. Sevens come up most, so you know what to expect.")
                card(.wing, "Read RED then BLUE, 11 to 66.",
                     "Thirty-six different results on every play. Wide open and unpredictable.")
            }
            .disabled(ai)
            .opacity(ai ? 0.6 : 1)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(Rectangle().stroke(Ink.forest, lineWidth: 3))
    }

    private func card(_ f: Formation, _ how: String, _ blurb: String) -> some View {
        Button { game.choose(f) } label: {
            VStack(spacing: 12) {
                Text(f.title).font(.poster(32)).foregroundStyle(Ink.paper)
                    .frame(maxWidth: .infinity).padding(.vertical, 8).background(Ink.forest)
                HStack(spacing: 10) {
                    Die(face: f == .t ? 3 : 4, color: Ink.red, size: 44)
                    Die(face: f == .t ? 4 : 3, color: Ink.blue, size: 44)
                    Text(f == .t ? "= 7" : "= 43").font(.poster(34)).foregroundStyle(Ink.black)
                }
                Text(how).font(.block(14)).foregroundStyle(Ink.forest)
                Text(blurb).font(.sign(14)).foregroundStyle(Ink.black)
                    .multilineTextAlignment(.center).padding(.horizontal, 16)
                Text(Playbook.plays(f).map(\.name).joined(separator: " · "))
                    .font(.chart(12)).foregroundStyle(Ink.black.opacity(0.75))
                    .multilineTextAlignment(.center).padding(.horizontal, 16)
                Spacer(minLength: 0)
            }
            .frame(width: 360, height: 290)
            .background(Ink.paper)
            .overlay(Rectangle().stroke(Ink.forest, lineWidth: 2))
            .background(Ink.black.offset(x: 5, y: 5))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

struct IntermissionCard: View {
    @EnvironmentObject var game: Game

    var body: some View {
        let final = game.phase == .final
        let a = game.score[0], b = game.score[1]
        VStack(spacing: 16) {
            Text(final ? "FINAL SCORE" : "HALF TIME")
                .font(.poster(54)).foregroundStyle(Ink.forest)
            HStack(spacing: 30) {
                Text("\(game.names[0])  \(a)").foregroundStyle(Ink.blue)
                Text("\(game.names[1])  \(b)").foregroundStyle(Ink.red)
            }
            .font(.poster(46))
            if final {
                Text(a == b ? "ALL SQUARE. A TIE!" : "\(game.names[a > b ? 0 : 1]) WIN THE DAY!")
                    .font(.block(20)).foregroundStyle(Ink.black)
                HStack(spacing: 18) {
                    Button("PLAY AGAIN") { game.startGame() }
                        .buttonStyle(PrintButton(color: Ink.red, size: 28)).frame(width: 220)
                    Button("TITLE PAGE") { game.quitToTitle() }
                        .buttonStyle(PrintButton(color: Ink.forest, size: 28)).frame(width: 220)
                }
            } else {
                Text("Teams may switch formations for the second half.")
                    .font(.sign(15)).foregroundStyle(Ink.black)
                Button("START THE SECOND HALF") { game.startSecondHalf() }
                    .buttonStyle(PrintButton(color: Ink.red, size: 28)).frame(width: 340)
                    .keyboardShortcut(.space, modifiers: [])
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(Rectangle().stroke(Ink.forest, lineWidth: 3))
    }
}

// MARK: - Dice and side panel

struct SidePanel: View {
    @EnvironmentObject var game: Game

    private var rollLabel: String {
        guard case .roll(let k) = game.phase else { return "ROLL THE DICE" }
        switch k {
        case .play: return "ROLL THE DICE"
        case .kickoff: return "ROLL: KICK OFF"
        case .kickReturn, .puntReturn, .runback: return "ROLL: RUN IT BACK"
        case .punt: return "ROLL: PUNT"
        case .fumble: return "ROLL: WHO'S GOT IT?"
        case .penalty: return "ROLL: THE FLAG"
        case .fieldGoal, .pat1, .pat2: return "ROLL: THE KICK"
        }
    }
    private var canRoll: Bool {
        if case .roll = game.phase { return !game.rolling && game.humanTurn }
        return false
    }

    var body: some View {
        VStack(spacing: 10) {
            Text(game.prompt)
                .font(.block(13)).foregroundStyle(Ink.forest)
                .multilineTextAlignment(.center)
                .lineLimit(2).minimumScaleFactor(0.8)
                .frame(maxWidth: .infinity).frame(height: 34)

            HStack(spacing: 16) {
                Die(face: game.red, color: Ink.red)
                    .rotationEffect(.degrees(game.rolling ? Double(game.red * 9 - 30) : -4))
                Die(face: game.blue, color: Ink.blue)
                    .rotationEffect(.degrees(game.rolling ? Double(30 - game.blue * 9) : 5))
                Text(game.rolling ? "…" : game.reading)
                    .font(.poster(20)).foregroundStyle(Ink.black)
                    .frame(width: 80)
            }
            .frame(height: 72)

            Button(rollLabel) { game.roll() }
                .buttonStyle(PrintButton(color: Ink.red, size: 26))
                .disabled(!canRoll)
                .keyboardShortcut(.space, modifiers: [])
                .padding(.trailing, 4)

            if game.phase == .patChoice {
                HStack(spacing: 10) {
                    Button("KICK FOR 1") { game.choosePAT(two: false) }
                        .buttonStyle(PrintButton(color: Ink.forest, size: 18))
                    Button("GO FOR 2") { game.choosePAT(two: true) }
                        .buttonStyle(PrintButton(color: Ink.blue, size: 18))
                }
                .disabled(!game.humanTurn)
                .padding(.trailing, 4)
            } else {
                HStack(spacing: 10) {
                    Button("PUNT") { game.callPunt() }
                        .buttonStyle(PrintButton(color: Ink.forest, size: 18))
                    Button("FIELD GOAL") { game.callFieldGoal() }
                        .buttonStyle(PrintButton(color: Ink.forest, size: 18))
                        .disabled(!game.fieldGoalInRange)
                }
                .disabled(!(game.canCall && game.humanTurn))
                .padding(.trailing, 4)
            }

            Text(game.headline)
                .font(.poster(30)).foregroundStyle(Ink.red)
                .lineLimit(1).minimumScaleFactor(0.5)
                .frame(height: 34)

            if let m = game.mini { MiniChartCard(chart: m) }

            Color.clear.overlay(alignment: .topLeading) {
              VStack(alignment: .leading, spacing: 3) {
                Text("PRESS BOX WIRE").font(.block(10)).kerning(2).foregroundStyle(Ink.forest)
                ForEach(Array(game.wire.prefix(9).enumerated()), id: \.offset) { i, line in
                    Text(line)
                        .font(.wire(10.5))
                        .foregroundStyle(Ink.black.opacity(i == 0 ? 1 : 0.55))
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
              .frame(maxWidth: .infinity, alignment: .topLeading)
            }
            .clipped()
        }
    }
}

struct MiniChartCard: View {
    let chart: MiniChart

    var body: some View {
        VStack(spacing: 2) {
            Text(chart.title).font(.block(15)).foregroundStyle(Ink.forest)
            if !chart.note.isEmpty {
                Text(chart.note).font(.chart(10.5)).foregroundStyle(Ink.forest)
            }
            VStack(alignment: .leading, spacing: 0) {
                ForEach(chart.rows) { row in
                    let hit = chart.hit == row.key
                    HStack(spacing: 4) {
                        Text("\(row.key)").frame(width: 18, alignment: .trailing)
                        Text("—")
                        Text(row.text)
                    }
                    .font(.chart(11.5))
                    .foregroundStyle(hit ? Ink.red : Ink.black)
                    .frame(height: 13.5)
                    .padding(.horizontal, 6)
                    .overlay(RoundedRectangle(cornerRadius: 6).stroke(Ink.red, lineWidth: 1.5).opacity(hit ? 1 : 0))
                }
            }
            .padding(.top, 2)
        }
        .padding(.vertical, 6)
        .frame(maxWidth: .infinity)
        .overlay(Rectangle().stroke(Ink.forest, lineWidth: 2))
    }
}

// MARK: - Rules

struct RulesCard: View {
    @Binding var show: Bool

    private let rules: [(String, String)] = [
        ("THE IDEA", "Two quarterbacks, two dice. The offense calls a play, rolls, and reads the result off that play's column. Four downs to make ten yards."),
        ("FORMATIONS", "Each team picks a formation for the half. T-Formation plays read the dice as a total, 2 to 12. Single Wing plays read the red die first and the blue die second, 11 to 66."),
        ("KICK-OFFS", "Kick from your own 40. Roll for distance, then the receivers roll for the return. A kick into the end zone comes out to the 20."),
        ("FUMBLES", "Roll again. An odd total and the offense keeps the ball where it fell; an even total and the defense takes over."),
        ("FLAGS", "Roll on the flag chart. The down is replayed. A 15-yard flag on the defense is an automatic first down. Near the goal it is half the distance."),
        ("INTERCEPTIONS", "The ball is caught that many yards downfield, then the defense rolls for the runback."),
        ("PUNTS", "Punt on any down. Roll for distance, then for the return. A muffed punt goes back to the kicking team."),
        ("FIELD GOALS", "Only from inside the 35. The closer you are, the lower the roll you need. A miss gives the other side the ball, no closer than their 20."),
        ("AFTER A TOUCHDOWN", "Kick for one (5 or better) or go for two (8 or better)."),
        ("THE CLOCK", "Every play from scrimmage runs 30 seconds off the clock, every kick-off 15. The space bar rolls the dice."),
    ]

    var body: some View {
        ZStack {
            Ink.black.opacity(0.45).onTapGesture { show = false }
            VStack(alignment: .leading, spacing: 9) {
                HStack {
                    Text("HOW TO PLAY").font(.poster(40)).foregroundStyle(Ink.forest)
                    Spacer()
                    Button("CLOSE") { show = false }
                        .buttonStyle(PrintButton(color: Ink.red, size: 18)).frame(width: 110)
                        .keyboardShortcut(.cancelAction)
                }
                ForEach(rules, id: \.0) { r in
                    (Text(r.0 + ":  ").font(.block(13)).foregroundColor(Ink.forest)
                        + Text(r.1).font(.sign(14)).foregroundColor(Ink.black))
                        .lineSpacing(2)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .padding(30)
            .frame(width: 760)
            .background(Ink.paper)
            .overlay(Rectangle().stroke(Ink.forest, lineWidth: 3))
            .background(Ink.black.offset(x: 7, y: 7))
        }
    }
}

// MARK: - Icon

struct IconView: View {
    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 185).fill(Ink.field)
            HStack(spacing: 150) {
                ForEach(0..<4, id: \.self) { _ in Rectangle().fill(.white.opacity(0.9)).frame(width: 12) }
            }
            .frame(height: 824)
            Football(width: 560).rotationEffect(.degrees(-28)).offset(x: -40, y: -60)
            Die(face: 5, color: Ink.red, size: 250).rotationEffect(.degrees(12)).offset(x: 190, y: 190)
            PaperGrain(dots: 5000).blendMode(.multiply)
        }
        .frame(width: 824, height: 824)
        .clipShape(RoundedRectangle(cornerRadius: 185))
        .frame(width: 1024, height: 1024)
    }
}
