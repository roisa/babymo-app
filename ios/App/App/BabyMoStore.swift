import Foundation
import UIKit
import Capacitor
import StoreKit

// Baby Mo "Unlock everything": one non-consumable in-app purchase, done with
// Apple's StoreKit 2 only (no third-party SDK, nothing leaves the device but
// Apple's own purchase flow; Kids Category safe).
//
// JS side: www/bm-unlock.js calls this plugin as `BabyMoStore`:
//   status({ paidBefore })  → { owned, purchased, original, appTx, product, price }
//   purchase()              → { owned, cancelled?, pending? }   (only after the parental gate)
//   restore({ paidBefore }) → same as status, after AppStore.sync()
//   event "change"          → a purchase arrived from outside the app (Ask to Buy, Family Sharing, refund)
//
// Families who bought Baby Mo when it was a paid app keep everything: on
// iOS 16+ AppTransaction tells us when this Apple ID first got the app; if that
// was before the day the app became free (`paidBefore`, an ISO date passed in
// from bm-unlock.js, set in www/bm-unlock-config.json), the whole app is theirs.
// While that date is not set yet, every App Store copy counts as bought. Only in the App Store
// (production) environment, so TestFlight and App Review see the free version
// with the lock and the real purchase flow.

@objc(BabyMoStorePlugin)
public class BabyMoStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BabyMoStorePlugin"
    public let jsName = "BabyMoStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]

    static let productId = "id.babymo.app.unlockall"

    private var updatesTask: Task<Void, Never>?
    private var paidBefore: Date?

    override public func load() {
        // Transactions that finish outside a purchase() call: Ask to Buy approved
        // by a parent later, Family Sharing, a refund, a purchase on another device.
        updatesTask = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let t) = result { await t.finish() }
                guard let self = self else { return }
                let s = await self.currentStatus()
                self.notifyListeners("change", data: s)
            }
        }
    }

    deinit { updatesTask?.cancel() }

    // MARK: - JS methods

    @objc func status(_ call: CAPPluginCall) {
        readPaidBefore(call)
        Task {
            let s = await self.currentStatus()
            call.resolve(s)
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        Task {
            do {
                guard let product = try await Product.products(for: [Self.productId]).first else {
                    call.reject("The purchase is not available right now.", "not_found")
                    return
                }
                let result = try await product.purchase()
                switch result {
                case .success(let verification):
                    switch verification {
                    case .verified(let t):
                        await t.finish()
                        var s = await self.currentStatus()
                        s["owned"] = true
                        s["purchased"] = true
                        call.resolve(s)
                    case .unverified:
                        call.reject("The purchase could not be verified.", "unverified")
                    }
                case .userCancelled:
                    call.resolve(["owned": false, "cancelled": true])
                case .pending:
                    // Ask to Buy / Strong Customer Authentication: arrives later via Transaction.updates.
                    call.resolve(["owned": false, "pending": true])
                @unknown default:
                    call.resolve(["owned": false, "cancelled": true])
                }
            } catch {
                call.reject(error.localizedDescription, "failed")
            }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        readPaidBefore(call)
        Task {
            // AppStore.sync may ask for the Apple ID password: only ever called
            // from the "Restore purchase" button, after the parental gate.
            var synced = true
            do { try await AppStore.sync() } catch { synced = false }
            if #available(iOS 16.0, *) {
                _ = try? await AppTransaction.refresh()
            }
            var s = await self.currentStatus()
            s["synced"] = synced
            call.resolve(s)
        }
    }

    // MARK: - Status

    private func readPaidBefore(_ call: CAPPluginCall) {
        guard let raw = call.getString("paidBefore"), !raw.isEmpty else { return }
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime]
        if let d = f.date(from: raw) { paidBefore = d; return }
        f.formatOptions = [.withFullDate]
        if let d = f.date(from: raw) { paidBefore = d }
    }

    private func purchased() async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case .verified(let t) = result, t.productID == Self.productId, t.revocationDate == nil {
                return true
            }
        }
        return false
    }

    /// (owner from the paid-app days?, what AppTransaction said)
    private func originalBuyer() async -> (Bool, String) {
        guard #available(iOS 16.0, *) else { return (false, "unsupported") }
        do {
            let result = try await AppTransaction.shared
            guard case .verified(let at) = result else { return (false, "unverified") }
            if at.environment != .production { return (false, "sandbox") }
            // No "free from" date yet: Baby Mo is still a paid app, so everyone
            // who has it from the App Store bought it.
            guard let cut = paidBefore else { return (true, "nocutoff") }
            return (at.originalPurchaseDate < cut, "ok")
        } catch {
            return (false, "error")
        }
    }

    private func currentStatus() async -> [String: Any] {
        let bought = await purchased()
        let (original, appTx) = await originalBuyer()
        var out: [String: Any] = [
            "owned": bought || original,
            "purchased": bought,
            "original": original,
            "appTx": appTx,
            "productId": Self.productId
        ]
        if let p = try? await Product.products(for: [Self.productId]).first {
            out["product"] = true
            out["price"] = p.displayPrice
            out["familyShareable"] = p.isFamilyShareable
        } else {
            out["product"] = false
        }
        return out
    }
}

/// The app's web view controller: Capacitor's bridge plus Baby Mo's own plugin.
/// (Main.storyboard uses this class.)
class BabyMoViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(BabyMoStorePlugin())
    }
}
