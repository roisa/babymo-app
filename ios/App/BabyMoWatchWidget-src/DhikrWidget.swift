import WidgetKit
import SwiftUI

// Dhikr complication: how many of today's five after-prayer dhikr are done (a ring that fills up),
// and a moon once Bedtime with Mo is done. Tapping it opens the after-prayer dhikr (or Bedtime with
// Mo late in the evening). It rises in the Smart Stack a little after each prayer time.
// Target Membership: also needs DhikrLog.swift, PrayerTimes.swift and WatchTheme.swift.

struct DhikrEntry: TimelineEntry {
    let date: Date
    let done: Int          // after-prayer dhikr finished today, 0…5
    let bedtime: Bool
    let relevance: TimelineEntryRelevance?

    var isNight: Bool {
        let h = Calendar.current.component(.hour, from: date)
        return h >= 20 || h < 3
    }
    var url: URL? { URL(string: isNight ? "babymo://bedtime" : "babymo://dzikir") }
}

struct DhikrProvider: TimelineProvider {
    func placeholder(in context: Context) -> DhikrEntry {
        DhikrEntry(date: Date(), done: 2, bedtime: false, relevance: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (DhikrEntry) -> Void) {
        completion(entry(at: Date(), relevance: nil))
    }

    /// Now, 20 minutes after each of today's prayers (relevant for 40 minutes, so the Smart Stack
    /// offers the dhikr then), 20:00 (switches to bedtime) and just after midnight (new day).
    /// The app reloads the timeline whenever a dhikr is finished.
    func getTimeline(in context: Context, completion: @escaping (Timeline<DhikrEntry>) -> Void) {
        let now = Date()
        let cal = Calendar.current
        var entries = [entry(at: now, relevance: TimelineEntryRelevance(score: 5))]
        for (_, t) in PrayerTimes.times(on: now, city: PrayerSettings.city) {
            let at = t.addingTimeInterval(20 * 60)
            if at > now { entries.append(entry(at: at, relevance: TimelineEntryRelevance(score: 50, duration: 40 * 60))) }
        }
        let start = cal.startOfDay(for: now)
        if let eight = cal.date(byAdding: .hour, value: 20, to: start), eight > now {
            entries.append(entry(at: eight, relevance: TimelineEntryRelevance(score: 30, duration: 3600)))
        }
        let midnight = start.addingTimeInterval(24 * 3600 + 60)
        entries.append(entry(at: midnight, relevance: nil))
        entries.sort { $0.date < $1.date }
        completion(Timeline(entries: entries, policy: .after(midnight)))
    }

    private func entry(at d: Date, relevance: TimelineEntryRelevance?) -> DhikrEntry {
        DhikrEntry(date: d, done: DhikrLog.prayerDhikr(on: d), bedtime: DhikrLog.bedtimeDone(on: d), relevance: relevance)
    }
}

struct DhikrComplicationView: View {
    @Environment(\.widgetFamily) private var family
    let entry: DhikrEntry

    private var symbol: String { entry.isNight ? "moon.stars.fill" : "sparkles" }

    var body: some View {
        switch family {
        case .accessoryCircular:
            Gauge(value: Double(entry.done), in: 0...5) {
                Image(systemName: symbol)
            } currentValueLabel: {
                Text("\(entry.done)/5").font(.system(size: 13, weight: .heavy, design: .rounded))
            }
            .gaugeStyle(.accessoryCircularCapacity)
            .widgetAccentable()
        case .accessoryCorner:
            Image(systemName: symbol)
                .font(.system(size: 20, weight: .bold))
                .widgetAccentable()
                .widgetLabel {
                    Gauge(value: Double(entry.done), in: 0...5) {
                        Text(L("Dzikir", "Dhikr"))
                    } currentValueLabel: {
                        Text("\(entry.done)")
                    } minimumValueLabel: {
                        Text("0")
                    } maximumValueLabel: {
                        Text("5")
                    }
                }
        case .accessoryInline:
            Text(L("Dzikir \(entry.done)/5", "Dhikr \(entry.done)/5") + (entry.bedtime ? " 🌙" : ""))
        default: // .accessoryRectangular (Smart Stack)
            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 4) {
                    Image(systemName: "sparkles")
                    Text(L("Dzikir hari ini", "Today's dhikr")).lineLimit(1)
                }
                .font(.system(size: 12, weight: .bold, design: .rounded))
                .widgetAccentable()
                HStack(spacing: 5) {
                    ForEach(0..<5, id: \.self) { i in
                        Circle()
                            .fill(i < entry.done ? Color.primary : Color.primary.opacity(0.25))
                            .frame(width: 11, height: 11)
                    }
                    Text("\(entry.done)/5")
                        .font(.system(size: 14, weight: .heavy, design: .rounded))
                        .padding(.leading, 2)
                }
                Text(entry.bedtime ? L("🌙 Tidur bareng Mo ✓", "🌙 Bedtime with Mo ✓")
                                   : (entry.isNight ? L("🌙 Waktunya tidur bareng Mo", "🌙 Time for bedtime with Mo")
                                                    : L("Ketuk untuk dzikir bersama Mo", "Tap for dhikr with Mo")))
                    .font(.system(size: 12, weight: .semibold, design: .rounded))
                    .foregroundStyle(.secondary)
                    .lineLimit(1).minimumScaleFactor(0.7)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

struct DhikrWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: DhikrLog.widgetKind, provider: DhikrProvider()) { entry in
            DhikrComplicationView(entry: entry)
                .containerBackground(for: .widget) { Color.clear }
                .widgetURL(entry.url)
        }
        .configurationDisplayName(L("Baby Mo · Dzikir", "Baby Mo · Dhikr"))
        .description(L("Dzikir sesudah sholat hari ini, dan tidur bareng Mo.", "Today's after-prayer dhikr, and bedtime with Mo."))
        .supportedFamilies([.accessoryCircular, .accessoryCorner, .accessoryRectangular, .accessoryInline])
    }
}
