import Foundation
import WatchConnectivity

/// Stars earned on the watch go into the same star jar as the phone games (localStorage
/// `bm_star_jar`). The watch hands them to the paired iPhone with WatchConnectivity
/// (`transferUserInfo`, queued by the system until the phone is near); the Baby Mo iPhone app adds
/// them to the jar the next time it is open. Phone ↔ watch only: nothing goes to any server.
///
/// Each reason pays a limited number of times a day, so stars stay special:
/// after-prayer dhikr 5 (up to 5×), bedtime 3, tasbih 3, Mo's pet 2, a du'a 1 (up to 5×).
final class StarSync: NSObject, WCSessionDelegate {
    static let shared = StarSync()
    private var store: UserDefaults { PrayerSettings.store }

    func activate() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    /// Gives `stars` for `reason` if it hasn't paid `perDay` times today. Returns the stars given
    /// (0 when today's limit is reached), so the finish screen can say "+5 ⭐".
    @discardableResult
    func award(_ stars: Int, for reason: String, perDay: Int = 1) -> Int {
        let today = DhikrLog.dayKey()
        let dayKey = "bm_star_\(reason)_day", nKey = "bm_star_\(reason)_n"
        let used = store.string(forKey: dayKey) == today ? store.integer(forKey: nKey) : 0
        guard used < perDay else { return 0 }
        store.set(today, forKey: dayKey)
        store.set(used + 1, forKey: nKey)
        store.set(store.integer(forKey: "bm_star_pending") + stars, forKey: "bm_star_pending")
        flush()
        return stars
    }

    /// Sends the stars still waiting (kept on the watch until the session is ready).
    private func flush() {
        guard WCSession.isSupported(), WCSession.default.activationState == .activated else { return }
        let n = store.integer(forKey: "bm_star_pending")
        guard n > 0 else { return }
        store.set(0, forKey: "bm_star_pending")
        WCSession.default.transferUserInfo(["bmStars": n])
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        if activationState == .activated { DispatchQueue.main.async { self.flush() } }
    }
}
