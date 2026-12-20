import Foundation
import WidgetKit

/// What was finished today on the watch: after-prayer dhikr (up to 5, one per prayer), the bedtime
/// routine and the tasbih. Kept in the App Group so the Dhikr complication can show it.
/// Target Membership: the watch app and BabyMoWatchWidget.
enum DhikrLog {
    static let widgetKind = "BabyMoDhikr"
    private static var store: UserDefaults { UserDefaults(suiteName: "group.id.babymo.app") ?? .standard }

    static func dayKey(_ d: Date = Date()) -> String {
        let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    private static func count(_ name: String, on d: Date = Date()) -> Int {
        store.string(forKey: "bm_log_\(name)_day") == dayKey(d) ? store.integer(forKey: "bm_log_\(name)_n") : 0
    }

    private static func add(_ name: String) {
        let n = count(name) + 1
        store.set(dayKey(), forKey: "bm_log_\(name)_day")
        store.set(n, forKey: "bm_log_\(name)_n")
        WidgetCenter.shared.reloadTimelines(ofKind: widgetKind)
    }

    /// After-prayer dhikr finished today (0…5).
    static func prayerDhikr(on d: Date = Date()) -> Int { min(5, count("dzikir", on: d)) }
    static func bedtimeDone(on d: Date = Date()) -> Bool { count("bedtime", on: d) > 0 }
    static func tasbih(on d: Date = Date()) -> Int { count("tasbih", on: d) }

    static func finishedPrayerDhikr() { add("dzikir") }
    static func finishedBedtime() { add("bedtime") }
    static func finishedTasbih() { add("tasbih") }
}
