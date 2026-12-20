import AppIntents

// Siri and the Shortcuts app on the watch: "Start dhikr with Baby Mo", "Bedtime with Baby Mo",
// "Tasbih with Baby Mo", "Sleep du'a with Baby Mo". Each one opens the app on the right screen,
// and dhikr, bedtime and the du'a start reading straight away. Indonesian phrases are in
// AppShortcuts.xcstrings. Everything runs on the watch.

struct StartDhikrIntent: AppIntent {
    static let title: LocalizedStringResource = "Dzikir sesudah sholat · After-prayer dhikr"
    static let description = IntentDescription("Membuka dzikir sesudah sholat dan Mo mulai membaca. · Opens the after-prayer dhikr and Mo starts reading.")
    static let openAppWhenRun: Bool = true

    @MainActor
    func perform() async throws -> some IntentResult {
        AppRouter.shared.path = [.dzikir(autoplay: true)]
        return .result()
    }
}

struct BedtimeIntent: AppIntent {
    static let title: LocalizedStringResource = "Tidur bareng Mo · Bedtime with Mo"
    static let description = IntentDescription("Doa tidur, tasbih, lalu selamat tidur. · Sleep du'a, tasbih, then good night.")
    static let openAppWhenRun: Bool = true

    @MainActor
    func perform() async throws -> some IntentResult {
        AppRouter.shared.path = [.bedtime(autoplay: true)]
        return .result()
    }
}

struct TasbihIntent: AppIntent {
    static let title: LocalizedStringResource = "Tasbih bersama Mo · Tasbih with Mo"
    static let description = IntentDescription("Membuka tasbih Baby Mo. · Opens Baby Mo's tasbih.")
    static let openAppWhenRun: Bool = true

    @MainActor
    func perform() async throws -> some IntentResult {
        AppRouter.shared.path = [.tasbih]
        return .result()
    }
}

struct SleepDuaIntent: AppIntent {
    static let title: LocalizedStringResource = "Doa sebelum tidur · Du'a before sleeping"
    static let description = IntentDescription("Mo membacakan doa sebelum tidur. · Mo reads the du'a before sleeping.")
    static let openAppWhenRun: Bool = true

    @MainActor
    func perform() async throws -> some IntentResult {
        AppRouter.shared.path = [.dua("sleep", autoplay: true)]
        return .result()
    }
}

struct BabyMoWatchShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: StartDhikrIntent(),
                    phrases: ["Start dhikr with \(.applicationName)",
                              "After-prayer dhikr with \(.applicationName)"],
                    shortTitle: "Dhikr",
                    systemImageName: "sparkles")
        AppShortcut(intent: BedtimeIntent(),
                    phrases: ["Bedtime with \(.applicationName)",
                              "Good night \(.applicationName)"],
                    shortTitle: "Bedtime",
                    systemImageName: "moon.stars.fill")
        AppShortcut(intent: TasbihIntent(),
                    phrases: ["Tasbih with \(.applicationName)",
                              "Open \(.applicationName) tasbih"],
                    shortTitle: "Tasbih",
                    systemImageName: "circle.dotted")
        AppShortcut(intent: SleepDuaIntent(),
                    phrases: ["Sleep du'a with \(.applicationName)",
                              "Read the sleep du'a with \(.applicationName)"],
                    shortTitle: "Sleep du'a",
                    systemImageName: "moon.fill")
    }
}
