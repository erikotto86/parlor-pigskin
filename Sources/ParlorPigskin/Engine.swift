import SwiftUI

// MARK: - Playbook

enum Formation: String, CaseIterable {
    case t, wing
    var title: String { self == .t ? "T-FORMATION" : "SINGLE WING" }
}

enum Outcome: Equatable {
    case gain(Int), incomplete, fumble(Int), intercept(Int), touchdown, penaltyOff, penaltyDef

    init(_ s: String) {
        switch s {
        case "X": self = .incomplete
        case "TD": self = .touchdown
        case "PO": self = .penaltyOff
        case "PD": self = .penaltyDef
        default:
            if s.hasPrefix("F") { self = .fumble(Int(s.dropFirst()) ?? 0) }
            else if s.hasPrefix("I") { self = .intercept(Int(s.dropFirst()) ?? 0) }
            else { self = .gain(Int(s) ?? 0) }
        }
    }

    var label: String {
        switch self {
        case .gain(let n):
            if n == 0 { return "No gain" }
            if n < 0 { return "\(-n) yard loss" }
            return n == 1 ? "1 yard" : "\(n) yards"
        case .incomplete: return "Incomplete"
        case .fumble(let n): return "\(n) yds. FUMBLE"
        case .intercept(let n): return "Intercepted \(n)"
        case .touchdown: return "TOUCHDOWN!"
        case .penaltyOff: return "FLAG — Offense"
        case .penaltyDef: return "FLAG — Defense"
        }
    }
}

enum PlayKind { case power, run, shortPass, longPass }

struct Play: Identifiable, Equatable {
    let id: String
    let lines: [String]
    let formation: Formation
    let kind: PlayKind
    let keys: [Int]
    let outcomes: [Int: Outcome]

    var name: String { lines.joined(separator: " ") }
    static func == (a: Play, b: Play) -> Bool { a.id == b.id }
}

enum Playbook {
    static let sumKeys = Array(2...12)
    static let wingKeys: [Int] = (1...6).flatMap { r in (1...6).map { r * 10 + $0 } }

    private static func make(_ id: String, _ lines: [String], _ f: Formation, _ k: PlayKind, _ t: [String]) -> Play {
        let keys = f == .t ? sumKeys : wingKeys
        precondition(t.count == keys.count, "bad table for \(id)")
        var o: [Int: Outcome] = [:]
        for (i, key) in keys.enumerated() { o[key] = Outcome(t[i]) }
        return Play(id: id, lines: lines, formation: f, kind: k, keys: keys, outcomes: o)
    }

    static let t: [Play] = [
        make("t1", ["LINE", "BUCK"], .t, .power, ["4", "0", "1", "2", "1", "2", "3", "0", "2", "-1", "6"]),
        make("t2", ["DIVE", "RIGHT"], .t, .run, ["12", "F3", "5", "1", "4", "3", "0", "6", "PD", "-2", "TD"]),
        make("t3", ["COUNTER", "PLAY"], .t, .run, ["PO", "8", "-3", "4", "0", "5", "2", "F6", "9", "-2", "25"]),
        make("t4", ["PITCH", "SWEEP"], .t, .run, ["TD", "-4", "7", "PO", "3", "0", "6", "-2", "12", "F5", "30"]),
        make("t5", ["DRAW", "PLAY"], .t, .run, ["18", "0", "PD", "6", "2", "4", "-1", "8", "0", "14", "F2"]),
        make("t6", ["SCREEN", "PASS"], .t, .shortPass, ["22", "X", "-3", "7", "X", "5", "9", "X", "F8", "15", "PD"]),
        make("t7", ["SLANT", "PASS"], .t, .shortPass, ["I10", "12", "X", "8", "X", "6", "X", "11", "X", "PO", "20"]),
        make("t8", ["DEEP", "POST"], .t, .longPass, ["TD", "X", "I30", "X", "32", "X", "X", "38", "I25", "X", "-9"]),
    ]

    static let wing: [Play] = [
        make("w1", ["POWER", "BUCK"], .wing, .power, [
            "3", "0", "5", "F4", "2", "0", "4", "1", "0", "6", "PO", "2",
            "0", "3", "8", "1", "0", "4", "2", "-1", "5", "0", "F7", "3",
            "0", "12", "2", "PD", "1", "4", "6", "0", "-2", "3", "9", "1"]),
        make("w2", ["THE", "REVERSE"], .wing, .run, [
            "0", "-4", "9", "2", "TD", "0", "PO", "6", "-3", "14", "0", "F5",
            "3", "0", "22", "-2", "7", "0", "4", "PD", "0", "11", "-5", "2",
            "0", "8", "F9", "0", "17", "-3", "5", "0", "30", "1", "PO", "6"]),
        make("w3", ["SPINNER", "PLAY"], .wing, .run, [
            "2", "7", "0", "-1", "4", "F6", "0", "10", "3", "PO", "0", "5",
            "15", "0", "2", "-2", "6", "0", "1", "8", "PD", "0", "3", "20",
            "0", "4", "-3", "F3", "9", "0", "5", "TD", "0", "2", "13", "1"]),
        make("w4", ["END", "SWEEP"], .wing, .run, [
            "5", "-2", "0", "12", "3", "PO", "0", "8", "F10", "1", "-3", "6",
            "25", "0", "4", "2", "-4", "9", "TD", "3", "0", "7", "PD", "-1",
            "0", "16", "2", "5", "F4", "0", "11", "-2", "4", "0", "35", "3"]),
        make("w5", ["FLAT", "PASS"], .wing, .shortPass, [
            "X", "6", "X", "9", "I5", "4", "X", "12", "5", "X", "-4", "X",
            "8", "X", "PD", "7", "X", "15", "X", "5", "I3", "X", "10", "X",
            "TD", "X", "6", "X", "F7", "9", "X", "4", "X", "20", "X", "PO"]),
        make("w6", ["JUMP", "PASS"], .wing, .shortPass, [
            "X", "8", "X", "X", "11", "PO", "X", "5", "X", "I8", "X", "7",
            "14", "X", "X", "9", "X", "6", "X", "I12", "X", "18", "X", "X",
            "10", "X", "PD", "X", "8", "X", "X", "TD", "X", "13", "X", "-6"]),
        make("w7", ["CROSSING", "PASS"], .wing, .longPass, [
            "X", "X", "18", "X", "I20", "X", "22", "X", "X", "PO", "X", "15",
            "X", "I15", "X", "25", "X", "X", "X", "20", "X", "X", "TD", "X",
            "I25", "X", "28", "X", "X", "-8", "X", "16", "X", "PD", "X", "24"]),
        make("w8", ["LONG", "HEAVE"], .wing, .longPass, [
            "X", "X", "I35", "X", "40", "X", "X", "45", "X", "X", "I30", "X",
            "TD", "X", "X", "-12", "X", "35", "X", "I40", "X", "X", "50", "X",
            "X", "X", "PO", "X", "I30", "X", "38", "X", "X", "TD", "X", "X"]),
    ]

    static func plays(_ f: Formation) -> [Play] { f == .t ? t : wing }
    static func play(_ id: String) -> Play? { (t + wing).first { $0.id == id } }

    // Special-teams charts, all read as the total of both dice (2...12).
    static let kickoff = ["35", "40", "45", "50", "55", "50", "55", "60", "45", "60", "65"]
    static let kickReturn = ["40", "5", "10", "15", "20", "25", "20", "15", "30", "35", "TD"]
    static let punt = ["20", "30", "35", "40", "35", "40", "45", "40", "50", "45", "60"]
    static let puntReturn = ["M", "FC", "5", "2", "5", "FC", "10", "5", "15", "25", "TD"]
    static let runback = ["TD", "0", "5", "10", "0", "5", "10", "15", "20", "30", "0"]
    static let flagsOffense: [(String, Int)] = [
        ("Clipping", 15), ("Holding", 15), ("Offside", 5), ("Illegal motion", 5), ("Offside", 5),
        ("Illegal motion", 5), ("Illegal shift", 5), ("Offside", 5), ("Delay of game", 5),
        ("Holding", 15), ("Rough play", 15)]
    static let flagsDefense: [(String, Int)] = [
        ("Roughing passer", 15), ("Offside", 5), ("Offside", 5), ("Encroachment", 5), ("Offside", 5),
        ("Offside", 5), ("Encroachment", 5), ("Offside", 5), ("Piling on", 15),
        ("Offside", 5), ("Personal foul", 15)]

    static func kickLabel(_ s: String) -> String {
        switch s {
        case "TD": return "TOUCHDOWN!"
        case "FC": return "Fair catch"
        case "M": return "Muffed! Kickers recover"
        case "0": return "Downed on the spot"
        default: return "\(s) yards"
        }
    }

    static func fieldGoalNeed(yardsToGoal d: Int) -> Int {
        d <= 10 ? 5 : d <= 20 ? 6 : d <= 30 ? 7 : 8
    }
}

struct MiniChart: Equatable {
    struct Row: Equatable, Identifiable { let key: Int; let text: String; var id: Int { key } }
    var title: String
    var note: String
    var rows: [Row]
    var hit: Int? = nil

    init(_ title: String, _ note: String, _ texts: [String]) {
        self.title = title
        self.note = note
        self.rows = texts.enumerated().map { Row(key: $0.offset + 2, text: $0.element) }
    }
}

// MARK: - Game

@MainActor
final class Game: ObservableObject {
    enum RollKind: Equatable {
        case play(String), kickoff, kickReturn(Int), punt, puntReturn(Int)
        case fumble(Int), penalty(Bool), runback(Int), fieldGoal, pat1, pat2
    }
    enum Phase: Equatable { case title, formation(Int), call, roll(RollKind), patChoice, halftime, final }

    @Published var phase: Phase = .title { didSet { kickAI() } }
    @Published var names = ["BLUES", "REDS"]
    @Published var vsComputer = true
    @Published var halfMinutes = 15
    @Published var score = [0, 0]
    @Published var offense = 0
    @Published var spot = 40            // yards from the offense's own goal line
    @Published var down = 1
    @Published var toGo = 10
    @Published var half = 1
    @Published var secondsLeft = 900
    @Published var formations: [Formation?] = [nil, nil]
    @Published var red = 3
    @Published var blue = 4
    @Published var rolling = false
    @Published var reading = ""
    @Published var headline = ""
    @Published var wire: [String] = []
    @Published var selected: Play? = nil
    @Published var hitKey: Int? = nil
    @Published var lastPlayID: String? = nil
    @Published var mini: MiniChart? = nil
    @Published var ballAbs: Double = 40  // yards from team 0's goal line
    @Published var showChains = false

    var headless = false
    private var firstReceiver = 0
    private var kickFrom = 40
    private var gen = 0

    // MARK: Derived

    var defense: Int { 1 - offense }
    func isAI(_ team: Int) -> Bool { vsComputer && team == 1 }

    var owner: Int? {
        switch phase {
        case .title, .halftime, .final: return nil
        case .formation(let t): return t
        case .call, .patChoice: return offense
        case .roll(let k):
            switch k {
            case .kickReturn, .puntReturn, .runback: return defense
            default: return offense
            }
        }
    }
    var humanTurn: Bool { owner.map { !isAI($0) } ?? true }

    var canCall: Bool {
        guard !rolling else { return false }
        switch phase {
        case .call, .roll(.play), .roll(.punt), .roll(.fieldGoal): return true
        default: return false
        }
    }
    var fieldGoalInRange: Bool { 100 - spot <= 35 }
    var lineToGainAbs: Double { abs(offense, min(spot + toGo, 100)) }
    var clockText: String {
        let s = max(secondsLeft, 0)
        return String(format: "%d:%02d", s / 60, s % 60)
    }
    var downText: String {
        let d = ["1ST", "2ND", "3RD", "4TH"][min(max(down, 1), 4) - 1]
        let goal = spot + toGo >= 100
        return "\(d) & \(goal ? "GOAL" : "\(toGo)")"
    }
    var spotText: String { spotName(spot, team: offense) }

    var prompt: String {
        guard let o = owner else { return "" }
        let who = isAI(o) ? "THE COACH" : names[o]
        switch phase {
        case .formation: return "\(who): pick a formation for this half"
        case .call: return "\(who): call the play"
        case .patChoice: return "\(who): kick for 1 or go for 2?"
        case .roll(let k):
            switch k {
            case .play(let id): return "\(who) called \(Playbook.play(id)?.name ?? "")"
            case .kickoff: return "\(who) to kick off"
            case .kickReturn: return "\(who) to run it back"
            case .punt: return "\(who) to punt"
            case .puntReturn: return "\(who) to return the punt"
            case .fumble: return "Loose ball! Odd total, offense keeps it"
            case .penalty(let off): return "Flag on the \(off ? "offense" : "defense")"
            case .runback: return "\(who) picked it off"
            case .fieldGoal: return "\(who) lines up the kick"
            case .pat1: return "\(who) kicks for the extra point"
            case .pat2: return "\(who) goes for two"
            }
        default: return ""
        }
    }

    func abs(_ team: Int, _ s: Int) -> Double { Double(team == 0 ? s : 100 - s) }
    func spotName(_ s: Int, team: Int) -> String {
        if s == 50 { return "MIDFIELD" }
        return s < 50 ? "\(names[team]) \(s)" : "\(names[1 - team]) \(100 - s)"
    }

    private func say(_ s: String) {
        wire.insert(s, at: 0)
        if wire.count > 40 { wire.removeLast() }
    }

    // MARK: Set-up

    func startGame() {
        score = [0, 0]
        half = 1
        secondsLeft = halfMinutes * 60
        wire = []
        headline = "KICK-OFF TIME"
        reading = ""
        firstReceiver = Int.random(in: 0...1)
        say("Coin toss: \(names[firstReceiver]) will receive.")
        beginHalf()
    }

    private func beginHalf() {
        formations = [nil, nil]
        selected = nil
        hitKey = nil
        mini = nil
        showChains = false
        ballAbs = 50
        phase = .formation(0)
    }

    func choose(_ f: Formation) {
        guard case .formation(let t) = phase else { return }
        formations[t] = f
        say("\(names[t]) line up in the \(f.title).")
        if t == 0 { phase = .formation(1) } else {
            setupKickoff(kicker: half == 1 ? 1 - firstReceiver : firstReceiver, from: 40)
        }
    }

    func startSecondHalf() {
        guard phase == .halftime else { return }
        half = 2
        secondsLeft = halfMinutes * 60
        beginHalf()
    }

    func quitToTitle() { phase = .title }

    private func setupKickoff(kicker: Int, from: Int) {
        if secondsLeft <= 0 { endHalf(); return }
        offense = kicker
        kickFrom = from
        spot = from
        down = 1
        toGo = 10
        ballAbs = abs(kicker, from)
        showChains = false
        selected = nil
        hitKey = nil
        mini = MiniChart("KICK-OFF", "From the kicker's \(from)", Playbook.kickoff.map(Playbook.kickLabel))
        phase = .roll(.kickoff)
    }

    private func endHalf() {
        showChains = false
        mini = nil
        if half == 1 {
            headline = "HALF TIME"
            say("That's the half. \(names[0]) \(score[0]), \(names[1]) \(score[1]).")
            phase = .halftime
        } else {
            headline = "FINAL GUN"
            say("Final: \(names[0]) \(score[0]), \(names[1]) \(score[1]).")
            phase = .final
        }
    }

    // MARK: Calls

    func call(_ play: Play) {
        guard canCall else { return }
        selected = play
        hitKey = nil
        mini = nil
        phase = .roll(.play(play.id))
    }

    func callPunt() {
        guard canCall else { return }
        selected = nil
        hitKey = nil
        mini = MiniChart("PUNT", "Into the end zone comes out to the 20", Playbook.punt.map(Playbook.kickLabel))
        phase = .roll(.punt)
    }

    func callFieldGoal() {
        guard canCall, fieldGoalInRange else { return }
        selected = nil
        hitKey = nil
        let need = Playbook.fieldGoalNeed(yardsToGoal: 100 - spot)
        mini = MiniChart("FIELD GOAL", "From the \(100 - spot): needs \(need) or better",
                         (2...12).map { $0 >= need ? "Good!" : "No good" })
        phase = .roll(.fieldGoal)
    }

    func choosePAT(two: Bool) {
        guard phase == .patChoice else { return }
        let need = two ? 8 : 5
        mini = MiniChart(two ? "TRY FOR TWO" : "EXTRA POINT", "Needs \(need) or better",
                         (2...12).map { $0 >= need ? "Good!" : "No good" })
        phase = .roll(two ? .pat2 : .pat1)
    }

    // MARK: Dice

    func roll() {
        guard case .roll(let kind) = phase, !rolling else { return }
        rolling = true
        Task { @MainActor in
            for _ in 0..<10 {
                red = Int.random(in: 1...6)
                blue = Int.random(in: 1...6)
                try? await Task.sleep(nanoseconds: 55_000_000)
            }
            red = Int.random(in: 1...6)
            blue = Int.random(in: 1...6)
            rolling = false
            resolve(kind)
        }
    }

    func resolve(_ kind: RollKind) {
        let total = red + blue
        reading = "TOTAL \(total)"
        mini?.hit = total

        switch kind {
        case .play(let id):
            guard let play = Playbook.play(id) else { return }
            let key = play.formation == .t ? total : red * 10 + blue
            if play.formation == .wing { reading = "READS \(key)" }
            hitKey = key
            lastPlayID = id
            secondsLeft -= 30
            apply(play.outcomes[key] ?? .gain(0), play)

        case .kickoff:
            secondsLeft -= 15
            let d = Int(Playbook.kickoff[total - 2]) ?? 50
            let land = kickFrom + d
            if land >= 100 {
                headline = "TOUCHBACK"
                say("\(names[offense]) boot it \(d) yards, through the end zone.")
                changePossession(20)
            } else {
                headline = "\(d)-YARD KICK"
                say("\(names[offense]) kick \(d) yards to the \(spotName(100 - land, team: defense)).")
                ballAbs = abs(offense, land)
                mini = MiniChart("KICK-OFF RETURN", "", Playbook.kickReturn.map(Playbook.kickLabel))
                phase = .roll(.kickReturn(100 - land))
            }

        case .kickReturn(let at), .runback(let at):
            let table = kind == .kickReturn(at) ? Playbook.kickReturn : Playbook.runback
            returnBall(from: at, token: table[total - 2])

        case .punt:
            secondsLeft -= 30
            let d = Int(Playbook.punt[total - 2]) ?? 40
            let land = spot + d
            if land >= 100 {
                headline = "TOUCHBACK"
                say("\(names[offense]) punt into the end zone.")
                changePossession(20)
            } else {
                headline = "\(d)-YARD PUNT"
                say("\(names[offense]) punt \(d) yards.")
                ballAbs = abs(offense, land)
                mini = MiniChart("PUNT RETURN", "", Playbook.puntReturn.map(Playbook.kickLabel))
                phase = .roll(.puntReturn(100 - land))
            }

        case .puntReturn(let at):
            let token = Playbook.puntReturn[total - 2]
            if token == "M" {
                headline = "MUFFED!"
                say("The punt is muffed and \(names[offense]) fall on it!")
                spot = 100 - at
                firstDown()
            } else {
                returnBall(from: at, token: token == "FC" ? "0" : token, fairCatch: token == "FC")
            }

        case .fumble(let n):
            let at = min(spot + n, 99)
            if total % 2 == 1 {
                headline = "RECOVERED"
                say("\(names[offense]) fall on their own fumble.")
                let g = at - spot
                spot = at
                toGo -= g
                if toGo <= 0 { firstDown() } else { nextDown() }
            } else {
                headline = "TURNOVER!"
                say("\(names[defense]) recover the fumble!")
                changePossession(100 - at)
            }

        case .penalty(let onOffense):
            let (name, yards) = (onOffense ? Playbook.flagsOffense : Playbook.flagsDefense)[total - 2]
            var y = yards
            if onOffense {
                if y >= spot { y = spot / 2 }
                spot -= y
                toGo += y
                headline = "\(name.uppercased())"
                say("\(name) on \(names[offense]), \(y) yards. Replay the down.")
                nextSnap()
            } else {
                let d = 100 - spot
                if y >= d { y = d / 2 }
                spot += y
                toGo -= y
                headline = "\(name.uppercased())"
                say("\(name) on \(names[defense]), \(y) yards.")
                if toGo <= 0 || yards == 15 { firstDown() } else { nextSnap() }
            }

        case .fieldGoal:
            secondsLeft -= 30
            let need = Playbook.fieldGoalNeed(yardsToGoal: 100 - spot)
            if total >= need {
                score[offense] += 3
                headline = "IT'S GOOD!"
                say("Field goal, \(names[offense])! Three points.")
                setupKickoff(kicker: offense, from: 40)
            } else {
                headline = "NO GOOD"
                say("The kick sails wide. \(names[defense]) take over.")
                changePossession(max(20, 100 - spot))
            }

        case .pat1, .pat2:
            let two = kind == .pat2
            if total >= (two ? 8 : 5) {
                score[offense] += two ? 2 : 1
                headline = two ? "TWO POINTS!" : "POINT IS GOOD"
                say(two ? "\(names[offense]) punch in the two-pointer." : "The extra point is good.")
            } else {
                headline = "NO GOOD"
                say("The try fails.")
            }
            setupKickoff(kicker: offense, from: 40)
        }
    }

    private func apply(_ o: Outcome, _ play: Play) {
        let who = names[offense]
        switch o {
        case .gain(let n):
            headline = n > 0 ? "\(n)-YARD GAIN" : n == 0 ? "NO GAIN" : "LOSS OF \(-n)"
            say("\(who), \(play.name.capitalized): \(o.label.lowercased()).")
            advance(n)
        case .incomplete:
            headline = "INCOMPLETE"
            say("\(who), \(play.name.capitalized): pass falls incomplete.")
            nextDown()
        case .touchdown:
            say("\(who), \(play.name.capitalized): he goes all the way!")
            touchdown()
        case .fumble(let n):
            headline = "FUMBLE!"
            say("\(who) gain \(n) and cough it up!")
            ballAbs = abs(offense, min(spot + n, 99))
            mini = MiniChart("FUMBLE", "Who comes up with it?",
                             (2...12).map { $0 % 2 == 1 ? "Offense recovers" : "Defense recovers" })
            phase = .roll(.fumble(n))
        case .intercept(let n):
            let at = spot + n
            if at >= 100 {
                headline = "INTERCEPTED"
                say("\(who) are picked off in the end zone. Touchback.")
                changePossession(20)
            } else {
                headline = "INTERCEPTED!"
                say("\(who) are picked off \(n) yards downfield!")
                ballAbs = abs(offense, at)
                showChains = false
                mini = MiniChart("INTERCEPTION RUNBACK", "", Playbook.runback.map(Playbook.kickLabel))
                phase = .roll(.runback(100 - at))
            }
        case .penaltyOff, .penaltyDef:
            let off = o == .penaltyOff
            headline = "FLAG DOWN"
            mini = MiniChart(off ? "FLAG — OFFENSE" : "FLAG — DEFENSE", "Half the distance near the goal",
                             (off ? Playbook.flagsOffense : Playbook.flagsDefense).map { "\($0.0) \($0.1)" })
            phase = .roll(.penalty(off))
        }
    }

    // MARK: Ball movement

    private func returnBall(from at: Int, token: String, fairCatch: Bool = false) {
        let receivers = defense
        if token == "TD" || at + (Int(token) ?? 0) >= 100 {
            say("\(names[receivers]) take it all the way back!")
            offense = receivers
            touchdown()
            return
        }
        let r = Int(token) ?? 0
        headline = fairCatch ? "FAIR CATCH" : r == 0 ? "DOWNED" : "\(r)-YARD RETURN"
        say(fairCatch ? "\(names[receivers]) signal a fair catch." : "\(names[receivers]) bring it back \(r).")
        changePossession(at + r)
    }

    private func advance(_ n: Int) {
        let ns = spot + n
        if ns >= 100 { touchdown(); return }
        if ns <= 0 { safety(); return }
        spot = ns
        toGo -= n
        if toGo <= 0 { firstDown() } else { nextDown() }
    }

    private func nextDown() {
        down += 1
        if down > 4 {
            say("\(names[offense]) turn it over on downs.")
            changePossession(100 - spot)
        } else {
            nextSnap()
        }
    }

    private func firstDown() {
        down = 1
        toGo = min(10, 100 - spot)
        nextSnap()
    }

    private func changePossession(_ newSpot: Int) {
        offense = 1 - offense
        spot = min(max(newSpot, 1), 99)
        down = 1
        toGo = min(10, 100 - spot)
        nextSnap()
    }

    private func nextSnap() {
        if secondsLeft <= 0 { endHalf(); return }
        ballAbs = abs(offense, spot)
        showChains = true
        selected = nil
        phase = .call
    }

    private func touchdown() {
        score[offense] += 6
        headline = "TOUCHDOWN!"
        say("TOUCHDOWN, \(names[offense])!")
        spot = 100
        ballAbs = abs(offense, 100)
        showChains = false
        phase = .patChoice
    }

    private func safety() {
        score[defense] += 2
        headline = "SAFETY!"
        say("Trapped in the end zone. Safety, two points to \(names[defense]).")
        setupKickoff(kicker: offense, from: 20)
    }

    // MARK: The Coach (computer opponent)

    private func kickAI() {
        gen += 1
        guard !headless, let o = owner, isAI(o) else { return }
        let g = gen
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 900_000_000)
            guard g == self.gen else { return }
            self.act()
        }
    }

    /// One automatic move for whoever owns the current phase.
    func act(instant: Bool = false) {
        switch phase {
        case .formation: choose(Bool.random() ? .t : .wing)
        case .call: aiCall()
        case .patChoice:
            let behind = score[defense] - score[offense]
            choosePAT(two: behind == 2 || behind == 5)
        case .roll(let k):
            if instant {
                red = Int.random(in: 1...6)
                blue = Int.random(in: 1...6)
                resolve(k)
            } else {
                roll()
            }
        case .halftime: startSecondHalf()
        default: break
        }
    }

    private func aiCall() {
        let toGoal = 100 - spot
        let plays = Playbook.plays(formations[offense] ?? .t)
        func pick(_ kinds: [PlayKind]) -> Play {
            plays.filter { kinds.contains($0.kind) }.randomElement() ?? plays[0]
        }
        if down == 4 {
            let desperate = half == 2 && secondsLeft <= 150 && score[offense] < score[defense]
            if desperate && !(fieldGoalInRange && score[defense] - score[offense] <= 3) {
                call(pick(toGo <= 2 ? [.power, .run] : [.shortPass, .longPass]))
            } else if toGo <= 1 && toGoal <= 3 {
                call(pick([.power]))
            } else if fieldGoalInRange {
                callFieldGoal()
            } else if toGo <= 1 && spot >= 50 {
                call(pick([.power, .run]))
            } else {
                callPunt()
            }
            return
        }
        if toGo <= 2 {
            call(pick([.power, .run]))
        } else if toGo >= 8 || (down == 3 && toGo >= 5) {
            call(pick(Int.random(in: 0..<10) < 6 ? [.shortPass] : [.longPass]))
        } else {
            call(plays.randomElement() ?? plays[0])
        }
    }
}
