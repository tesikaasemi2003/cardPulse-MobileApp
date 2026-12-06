import { formatDate, fromISODate } from "@/utils/dates"
import * as Notifications from "expo-notifications"
import { Platform } from "react-native"

// Days before the expiry date at which we remind the user
const REMINDER_DAYS = [30, 7, 1]
// Reminders are delivered at 9:00 in the morning (device local time)
const REMINDER_HOUR = 9

// Show notifications as a banner even while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false
  })
})

// Asks for permission (the iOS prompt appears the first time). Returns true if allowed.
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("expiry-reminders", {
      name: "Expiry reminders",
      importance: Notifications.AndroidImportance.HIGH
    })
  }
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  if (!current.canAskAgain) return false
  const asked = await Notifications.requestPermissionsAsync()
  return asked.granted
}

// Schedules the 30 / 7 / 1 day reminders and returns their ids.
// Reminders whose time has already passed are skipped.
export async function scheduleExpiryReminders(
  title: string,
  expiryDate: string
): Promise<string[]> {
  const allowed = await ensureNotificationPermission()
  if (!allowed) return []

  const expiry = fromISODate(expiryDate)
  const now = Date.now()
  const ids: string[] = []

  for (const days of REMINDER_DAYS) {
    const when = new Date(expiry)
    when.setDate(when.getDate() - days)
    when.setHours(REMINDER_HOUR, 0, 0, 0)
    if (when.getTime() <= now) continue

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `CardPulse: ${title}`,
        body:
          days === 1
            ? `Expires tomorrow (${formatDate(expiryDate)}). Time to renew!`
            : `Expires in ${days} days (${formatDate(expiryDate)}).`,
        data: { expiryDate }
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
        channelId: "expiry-reminders"
      }
    })
    ids.push(id)
  }
  return ids
}

// Cancels reminders by id (used on edit and delete)
export async function cancelReminders(ids: string[] | undefined) {
  if (!ids || ids.length === 0) return
  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {}))
  )
}

// How many reminders are currently scheduled on this device
export async function countScheduledReminders(): Promise<number> {
  const all = await Notifications.getAllScheduledNotificationsAsync()
  return all.length
}

// For testing: a notification that fires 5 seconds from now
export async function sendTestNotification(): Promise<boolean> {
  const allowed = await ensureNotificationPermission()
  if (!allowed) return false
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "CardPulse",
      body: "Test reminder: notifications are working."
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: "expiry-reminders"
    }
  })
  return true
}