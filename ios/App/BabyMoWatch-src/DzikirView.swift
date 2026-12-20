import SwiftUI
import UserNotifications
import WatchKit

/// One part of a dhikr sequence. Most parts repeat one phrase (Subḥānallāh ×33); Āyat al-Kursī
/// is read line by line, one count per line, so it has several `lines`.
struct DhikrStep {
    let titleId: String
    let titleEn: String
    let lines: [String]        // Arabic (exactly as in the phone app)
    let latin: [String]
    let meaningId: [String]
    let meaningEn: [String]
    let goal: Int
    let clips: [String]        // Mo's voice, one per line (or one for the whole part)

    var title: String { L(titleId, titleEn) }
    private func at<T>(_ list: [T], _ count: Int) -> T { list[min(max(count, 0), list.count - 1)] }
    func arabic(_ count: Int) -> String { at(lines, count) }
    func latinLine(_ count: Int) -> String { at(latin, count) }
    func meaning(_ count: Int) -> String { L(at(meaningId, count), at(meaningEn, count)) }
    func clip(_ count: Int) -> String { at(clips, count) }
    func with(goal g: Int) -> DhikrStep {
        DhikrStep(titleId: titleId, titleEn: titleEn, lines: lines, latin: latin,
                  meaningId: meaningId, meaningEn: meaningEn, goal: g, clips: clips)
    }
}

/// A dhikr routine on the watch: the after-prayer dhikr, or bedtime with Mo.
struct DhikrRoutine {
    let id: String
    let titleId: String
    let titleEn: String
    let skyTop: Color
    let skyMid: Color
    let steps: [DhikrStep]
    let stars: Int
    let starsPerDay: Int
    var title: String { L(titleId, titleEn) }
    var isBedtime: Bool { id == "bedtime" }

    static let afterPrayer = DhikrRoutine(
        id: "dzikir", titleId: "Dzikir", titleEn: "Dhikr",
        skyTop: Color(red: 0.20, green: 0.52, blue: 0.60), skyMid: Color(red: 0.08, green: 0.20, blue: 0.36),
        steps: AfterPrayerDzikir.steps, stars: 5, starsPerDay: 5)

    /// Bedtime with Mo: the du'a before sleeping (as in the Doa Harian game: du'a first, then
    /// tasbih), then 33 Subḥānallāh · 33 Alḥamdulillāh · 34 Allāhu akbar, then good night.
    static let bedtime: DhikrRoutine = {
        var steps: [DhikrStep] = []
        if let d = WatchDuas.byId("sleep") {
            steps.append(DhikrStep(titleId: "Doa tidur", titleEn: "Sleep du'a", lines: [d.arabic], latin: [""],
                                   meaningId: [d.meaningId], meaningEn: [d.meaningEn], goal: 1, clips: [d.audio]))
        }
        let a = AfterPrayerDzikir.steps
        steps += [a[1].with(goal: 33), a[2].with(goal: 33), a[3].with(goal: 34)]
        return DhikrRoutine(
            id: "bedtime", titleId: "Tidur bareng Mo", titleEn: "Bedtime with Mo",
            skyTop: Color(red: 0.36, green: 0.37, blue: 0.84), skyMid: Color(red: 0.12, green: 0.12, blue: 0.36),
            steps: steps, stars: 3, starsPerDay: 1)
    }()
}

/// The dhikr after the obligatory prayer, the same order as "Pray with Mo" on the phone:
/// Istighfar ×3, Subḥānallāh ×33, Alḥamdulillāh ×33, Allāhu akbar ×33, Tahlīl, Ḥawqala, Āyat al-Kursī.
enum AfterPrayerDzikir {
    static let steps: [DhikrStep] = [
        DhikrStep(titleId: "Istighfar", titleEn: "Istighfar", lines: ["أَسْتَغْفِرُ ٱللَّٰهَ"], latin: ["Astaghfirullah"],
                  meaningId: ["Aku memohon ampun kepada Allah"], meaningEn: ["I ask Allah for forgiveness"],
                  goal: 3, clips: ["z-istighfar"]),
        DhikrStep(titleId: "Subhanallah", titleEn: "Subhanallah", lines: ["سُبْحَانَ ٱللَّٰهِ"], latin: ["Subhanallah"],
                  meaningId: ["Maha Suci Allah"], meaningEn: ["Glory be to Allah"],
                  goal: 33, clips: ["t-subhanallah"]),
        DhikrStep(titleId: "Alhamdulillah", titleEn: "Alhamdulillah", lines: ["ٱلْحَمْدُ لِلَّٰهِ"], latin: ["Alhamdulillah"],
                  meaningId: ["Segala puji bagi Allah"], meaningEn: ["All praise is for Allah"],
                  goal: 33, clips: ["t-alhamdulillah"]),
        DhikrStep(titleId: "Allahu Akbar", titleEn: "Allahu Akbar", lines: ["ٱللَّٰهُ أَكْبَرُ"], latin: ["Allahu Akbar"],
                  meaningId: ["Allah Maha Besar"], meaningEn: ["Allah is the Greatest"],
                  goal: 33, clips: ["t-allahuakbar"]),
        DhikrStep(titleId: "Tahlil", titleEn: "Tahlil", lines: ["لَا إِلَٰهَ إِلَّا ٱللَّٰهُ"], latin: ["La ilaha illallah"],
                  meaningId: ["Tidak ada Tuhan selain Allah"], meaningEn: ["There is no god but Allah"],
                  goal: 1, clips: ["z-tahlil"]),
        DhikrStep(titleId: "Dzikir Penutup", titleEn: "Closing dhikr", lines: ["لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّٰهِ"], latin: ["La hawla wa la quwwata illa billah"],
                  meaningId: ["Tiada daya dan kekuatan kecuali dengan pertolongan Allah"],
                  meaningEn: ["There is no power and no strength except with Allah's help"],
                  goal: 1, clips: ["z-hawqala"]),
        DhikrStep(titleId: "Ayat Kursi", titleEn: "Ayat al-Kursi",
                  lines: ["اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ",
                           "لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ",
                           "لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ",
                           "مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ",
                           "يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ",
                           "وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ",
                           "وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ",
                           "وَلَا يَئُودُهُ حِفْظُهُمَا",
                           "وَهُوَ الْعَلِيُّ الْعَظِيمُ"],
                  latin: ["Allahu la ilaha illa huwal hayyul qayyum",
                           "La ta'khudzuhu sinatun wa la naum",
                           "Lahu ma fis samawati wa ma fil ardh",
                           "Man dzal ladzi yasyfa'u 'indahu illa bi idznih",
                           "Ya'lamu ma baina aidihim wa ma khalfahum",
                           "Wa la yuhituna bi syai'in min 'ilmihi illa bima sya'",
                           "Wasi'a kursiyyuhus samawati wal ardh",
                           "Wa la ya'uduhu hifdzuhuma",
                           "Wa huwal 'aliyyul 'azhim"],
                  meaningId: ["Allah, tidak ada Tuhan selain Dia, Yang Maha Hidup, terus mengurus makhluk-Nya",
                              "Dia tidak mengantuk dan tidak tidur",
                              "Milik-Nya apa yang di langit dan di bumi",
                              "Tiada yang dapat memberi syafaat tanpa izin-Nya",
                              "Dia mengetahui apa yang di hadapan dan di belakang mereka",
                              "Mereka tidak mengetahui ilmu-Nya kecuali yang Dia kehendaki",
                              "Kursi-Nya meliputi langit dan bumi",
                              "Dia tidak merasa berat menjaga keduanya",
                              "Dan Dia Maha Tinggi, Maha Agung"],
                  meaningEn: ["Allah, there is no god but Him, the Ever-Living, the Sustainer of all",
                              "Neither drowsiness nor sleep overtakes Him",
                              "To Him belongs whatever is in the heavens and the earth",
                              "Who can intercede with Him except by His permission?",
                              "He knows what is before them and what is behind them",
                              "They grasp nothing of His knowledge except what He wills",
                              "His Kursi extends over the heavens and the earth",
                              "Guarding them does not tire Him",
                              "He is the Most High, the Most Great"],
                  goal: 9, clips: (1...9).map { "z-kursi-\($0)" }),
    ]
}

/// After-prayer dhikr (or bedtime) with Mo. Count it yourself (tap the screen, turn the Digital
/// Crown or move the wrist, using the tasbih settings) or press Play: Mo reads every phrase in his
/// voice and the count moves on by itself, through every part to the end. Tap the screen to pause.
struct DzikirView: View {
    var routine: DhikrRoutine = .afterPrayer
    /// Start reading straight away (from the reminder, a widget or Siri).
    var autoplay: Bool = false

    @AppStorage(TasbihPrefs.motion) private var useMotion = true
    @AppStorage(TasbihPrefs.sens) private var sens = WristShake.Sensitivity.normal.rawValue
    @AppStorage(TasbihPrefs.sound) private var sound = 2
    @AppStorage(TasbihPrefs.haptic) private var haptic = true
    @AppStorage(TasbihPrefs.autoSpeed) private var autoSpeed = 0

    @StateObject private var shake = WristShake()
    @State private var idx = 0
    @State private var count = 0
    @State private var done = false
    @State private var autoPlay = false
    @State private var autoTask: Task<Void, Never>? = nil
    @State private var crown = 0.0
    @State private var lastCrownStep = 0
    @State private var started = false
    @State private var earned = 0

    private var steps: [DhikrStep] { routine.steps }
    private var st: DhikrStep { steps[idx] }
    private var isLong: Bool { st.lines.count > 1 || st.arabic(count).count > 22 }

    var body: some View {
        ZStack {
            if done { finished } else { counter }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(BM.sky(done && routine.isBedtime ? Color(red: 0.16, green: 0.16, blue: 0.40) : routine.skyTop,
                           done && routine.isBedtime ? BM.night : routine.skyMid))
        .contentShape(Rectangle())
        .onTapGesture { if autoPlay { stopAuto() } else { step() } }
        .focusable(true)
        .digitalCrownRotation($crown, from: 0, through: 10_000, by: 1, sensitivity: .low, isContinuous: false, isHapticFeedbackEnabled: false)
        .onChange(of: crown) { _, value in
            let s = Int(value)
            if s > lastCrownStep && !autoPlay { step() }
            lastCrownStep = s
        }
        .onAppear {
            startMotion()
            if autoplay && !started { started = true; startAuto() }
        }
        .onDisappear { stopAuto(); stopMotion() }
        .onChange(of: useMotion) { _, _ in stopMotion(); startMotion() }
        .onChange(of: sens) { _, v in shake.sensitivity = WristShake.Sensitivity(rawValue: v) ?? .normal }
        .bmScreen()
        .accessibilityElement(children: .contain)
    }

    private var counter: some View {
        VStack(spacing: 3) {
            BMTitle(text: routine.title, icon: routine.isBedtime ? "icon-doa" : "icon-tasbih", trailing: AnyView(
                NavigationLink { TasbihSettingsView() } label: {
                    Image(systemName: "gearshape.fill")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(.white)
                        .frame(width: 28, height: 28)
                        .background(Circle().fill(.white.opacity(0.18)))
                }
                .buttonStyle(.plain)
                .accessibilityLabel(L("Pengaturan dzikir", "Dhikr settings"))
            ))

            // seven parts: done gold, current green, still to come faint
            HStack(spacing: 3) {
                ForEach(steps.indices, id: \.self) { i in
                    Capsule()
                        .fill(i < idx ? BM.gold : (i == idx ? BM.greenHi : .white.opacity(0.22)))
                        .frame(width: i == idx ? 16 : 7, height: 5)
                }
            }
            .accessibilityHidden(true)

            Text(st.lines.count > 1 ? "\(st.title) · \(min(count + 1, st.goal))/\(st.goal)" : "\(st.title) ×\(st.goal)")
                .font(BM.display(12))
                .foregroundStyle(.white)
                .lineLimit(1).minimumScaleFactor(0.7)

            Text(st.arabic(count))
                .font(BM.arabic(isLong ? 15 : 21))
                .foregroundStyle(BM.gold)
                .multilineTextAlignment(.center)
                .lineLimit(3).minimumScaleFactor(0.6)
                .environment(\.layoutDirection, .rightToLeft)
                .frame(maxWidth: .infinity, minHeight: 38)
                .id("\(idx)-\(st.lines.count > 1 ? count : 0)")
                .transition(.opacity)

            Text(st.meaning(count))
                .font(BM.body(10))
                .foregroundStyle(.white.opacity(0.78))
                .multilineTextAlignment(.center)
                .lineLimit(2).minimumScaleFactor(0.8)
                .padding(.horizontal, 6)

            Spacer(minLength: 0)

            HStack(spacing: 8) {
                ring
                VStack(alignment: .leading, spacing: 4) {
                    Button(action: toggleAuto) {
                        Label(autoPlay ? L("Jeda", "Pause") : L("Putar", "Play"),
                              systemImage: autoPlay ? "pause.fill" : "play.fill")
                            .font(BM.display(12))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 11)
                            .frame(height: 28)
                            .background(Capsule().fill(autoPlay ? AnyShapeStyle(Color.white.opacity(0.22))
                                                                 : AnyShapeStyle(LinearGradient(colors: [BM.greenHi, BM.green], startPoint: .top, endPoint: .bottom))))
                    }
                    .buttonStyle(.plain)
                    .bmPrimaryAction()
                    .accessibilityLabel(autoPlay ? L("Jeda dzikir", "Pause the dhikr") : L("Putar dzikir otomatis", "Play the dhikr for me"))

                    HStack(spacing: 6) {
                        if autoPlay {
                            Text(L("\(remaining) lagi", "\(remaining) to go"))
                                .font(BM.body(10))
                                .foregroundStyle(.white.opacity(0.8))
                        } else {
                            Button(action: skip) {
                                Image(systemName: "forward.end.fill")
                                    .font(.system(size: 11, weight: .bold))
                                    .foregroundStyle(.white)
                                    .frame(width: 26, height: 22)
                                    .background(Capsule().fill(.white.opacity(0.16)))
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel(L("Lewati ke dzikir berikutnya", "Skip to the next dhikr"))
                            if useMotion {
                                Image(systemName: "hand.wave.fill")
                                    .font(.system(size: 11))
                                    .foregroundStyle(.white.opacity(0.7))
                                    .accessibilityLabel(L("Atau gerakkan tanganmu", "Or move your hand"))
                            }
                        }
                    }
                }
            }
            .padding(.bottom, 2)
        }
        .padding(.horizontal, 4)
    }

    /// How many counts are left in the whole sequence.
    private var remaining: Int {
        steps[idx...].reduce(0) { $0 + $1.goal } - count
    }

    private var ring: some View {
        ZStack {
            Circle().stroke(.white.opacity(0.16), lineWidth: 5)
            Circle()
                .trim(from: 0, to: CGFloat(count) / CGFloat(max(st.goal, 1)))
                .stroke(LinearGradient(colors: [BM.gold, BM.greenHi], startPoint: .top, endPoint: .bottom),
                        style: StrokeStyle(lineWidth: 5, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(.spring(response: 0.3, dampingFraction: 0.7), value: count)
            Text("\(count)")
                .font(BM.display(20))
                .foregroundStyle(.white)
                .monospacedDigit()
                .contentTransition(.numericText())
        }
        .frame(width: 54, height: 54)
        .accessibilityLabel("\(st.title) \(count) / \(st.goal)")
    }

    private var finished: some View {
        VStack(spacing: 4) {
            if routine.isBedtime {
                Image(systemName: "moon.stars.fill")
                    .font(.system(size: 20))
                    .foregroundStyle(BM.gold)
                Text(L("Selamat tidur!", "Good night!"))
                    .font(BM.display(19))
                    .foregroundStyle(.white)
                Text(L("Mo juga mau tidur. Sampai besok!", "Mo is off to sleep too. See you tomorrow!"))
                    .font(BM.body(10.5))
                    .foregroundStyle(.white.opacity(0.8))
                    .multilineTextAlignment(.center)
            } else {
                Text(L("Masya Allah!", "Masha Allah!"))
                    .font(BM.display(19))
                    .foregroundStyle(.white)
                Text(L("Dzikir selesai", "Dhikr complete"))
                    .font(BM.display(12))
                    .foregroundStyle(Color(red: 0.23, green: 0.16, blue: 0))
                    .padding(.horizontal, 10).padding(.vertical, 2)
                    .background(Capsule().fill(BM.gold))
            }
            if earned > 0 { StarsEarned(stars: earned) }
            Spacer(minLength: 0)
            Image(routine.isBedtime ? "mo-wave-up" : "mo-happy-up")
                .resizable().scaledToFit()
                .frame(height: routine.isBedtime ? 84 : 98)
                .opacity(routine.isBedtime ? 0.9 : 1)
                .transition(.move(edge: .bottom))
        }
        .padding(.top, 6)
        .ignoresSafeArea(edges: .bottom)
    }

    // MARK: counting

    private func startMotion() {
        guard useMotion else { return }
        shake.sensitivity = WristShake.Sensitivity(rawValue: sens) ?? .normal
        shake.start { if !autoPlay { step() } }
        DhikrSession.shared.begin()
    }

    private func stopMotion() {
        shake.stop()
        DhikrSession.shared.end()
    }

    private func restart() {
        if routine.isBedtime && done { return }       // good night stays on screen
        withAnimation { done = false; idx = 0; count = 0; earned = 0 }
    }

    private func skip() {
        guard !done else { return }
        bmHaptic(.directionUp, enabled: haptic)
        if idx == steps.count - 1 { finish() } else { withAnimation { idx += 1; count = 0 } }
    }

    private func finish() {
        bmHaptic(.success, enabled: haptic)
        if routine.isBedtime { DhikrLog.finishedBedtime() } else { DhikrLog.finishedPrayerDhikr() }
        earned = StarSync.shared.award(routine.stars, for: routine.id, perDay: routine.starsPerDay)
        withAnimation(.spring(response: 0.5, dampingFraction: 0.7)) { done = true }
        // bedtime: stop listening to the wrist so the watch can rest
        if routine.isBedtime { stopMotion() }
    }

    /// One count. `voiced: false` when Play already read the phrase.
    private func step(voiced: Bool = true) {
        if done { restart(); return }
        if voiced {
            switch sound {
            case 1: QuickSounds.shared.play("t-bead")
            case 2: QuickSounds.shared.play(st.clip(count))
            default: break
            }
        }
        withAnimation(.spring(response: 0.25, dampingFraction: 0.6)) { count += 1 }
        if count >= st.goal {
            if idx == steps.count - 1 {
                finish()
            } else {
                bmHaptic(.notification, enabled: haptic)
                withAnimation { idx += 1; count = 0 }
            }
        } else {
            bmHaptic(.click, enabled: haptic)
        }
    }

    // MARK: Play — Mo reads every phrase and the count moves on by itself

    private func toggleAuto() { if autoPlay { stopAuto() } else { startAuto() } }

    private func startAuto() {
        if done { restart() }
        autoTask?.cancel()
        autoPlay = true
        DhikrSession.shared.begin()
        bmHaptic(.start, enabled: haptic)
        autoTask = Task { @MainActor in
            let rate: Float = autoSpeed == 1 ? 0.8 : 1.0
            let pause = autoSpeed == 1 ? 0.45 : 0.2
            while !Task.isCancelled && autoPlay && !done {
                let secs = QuickSounds.shared.play(st.clip(count), rate: rate)
                let wait = max(0.7, secs / Double(rate)) + pause
                try? await Task.sleep(nanoseconds: UInt64(wait * 1_000_000_000))
                if Task.isCancelled || !autoPlay { break }
                step(voiced: false)
            }
            autoPlay = false
            autoTask = nil
            if !useMotion { DhikrSession.shared.end() }
        }
    }

    private func stopAuto() {
        autoTask?.cancel()
        autoTask = nil
        guard autoPlay else { return }
        autoPlay = false
        QuickSounds.shared.stopAll()
        bmHaptic(.stop, enabled: haptic)
        if !useMotion { DhikrSession.shared.end() }
    }
}

/// "Dhikr time with Mo?" a little after each prayer time (20 minutes, once the prayer is
/// usually done), for the next 3 days; it is topped up whenever the app opens. Tapping it opens
/// the after-prayer dhikr and Mo starts reading. Local notifications only.
/// (watchOS keeps at most 64 pending alerts: wudu 35 + dhikr 15 + wake-up 7 stay under that.)
enum DzikirReminders {
    static let prefix = "bm-dzikir-"
    static let delayMinutes = 20

    static var on: Bool {
        get { PrayerSettings.store.bool(forKey: "bm_watch_dzikir_rem") }
        set { PrayerSettings.store.set(newValue, forKey: "bm_watch_dzikir_rem") }
    }

    static func enable(city: PrayerCity, done: @escaping (Bool) -> Void) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { granted, _ in
            DispatchQueue.main.async {
                if granted { schedule(city: city) }
                done(granted)
            }
        }
    }

    static func clear() {
        let c = UNUserNotificationCenter.current()
        c.getPendingNotificationRequests { reqs in
            c.removePendingNotificationRequests(withIdentifiers: reqs.map(\.identifier).filter { $0.hasPrefix(prefix) })
        }
    }

    static func refresh(city: PrayerCity = PrayerSettings.city) { on ? schedule(city: city) : clear() }

    static func schedule(city: PrayerCity) {
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { reqs in
            center.removePendingNotificationRequests(withIdentifiers: reqs.map(\.identifier).filter { $0.hasPrefix(prefix) })
            let cal = Calendar.current
            let now = Date()
            for day in 0..<3 {
                guard let d = cal.date(byAdding: .day, value: day, to: now) else { continue }
                for (p, t) in PrayerTimes.times(on: d, city: city) {
                    let fire = t.addingTimeInterval(Double(delayMinutes) * 60)
                    guard fire > now else { continue }
                    let content = UNMutableNotificationContent()
                    content.title = L("Dzikir bersama Mo", "Dhikr with Mo")
                    content.body = L("Selesai sholat \(p.name)? Yuk dzikir, Mo bacakan untukmu.",
                                     "Finished \(p.name)? Let's do dhikr, Mo will read it with you.")
                    content.sound = .default
                    let comps = cal.dateComponents([.year, .month, .day, .hour, .minute], from: fire)
                    let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
                    let id = "\(prefix)\(comps.year!)-\(comps.month!)-\(comps.day!)-\(p.rawValue)"
                    center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
                }
            }
        }
    }
}

/// "+5 ⭐ on the phone" under a finish screen: the stars go to the star jar in the iPhone app.
struct StarsEarned: View {
    let stars: Int
    var body: some View {
        HStack(spacing: 3) {
            Image(systemName: "star.fill").foregroundStyle(BM.gold)
            Text(L("+\(stars) ke toples bintang", "+\(stars) to the star jar"))
                .font(BM.display(11))
                .foregroundStyle(.white)
        }
        .padding(.horizontal, 9).padding(.vertical, 3)
        .background(Capsule().fill(.white.opacity(0.16)))
        .accessibilityElement(children: .combine)
    }
}
