import { fromISODate } from "@/utils/dates"
import * as Calendar from "expo-calendar/legacy"
import { Platform } from "react-native"

async function ensureCalendarPermission(): Promise<boolean> {
  const current = await Calendar.getCalendarPermissionsAsync()
  if (current.granted) return true
  if (!current.canAskAgain) return false
  const asked = await Calendar.requestCalendarPermissionsAsync()
  return asked.granted
}

// Finds a calendar that we are allowed to add events to
async function findWritableCalendarId(): Promise<string | null> {
  if (Platform.OS === "ios") {
    try {
      const def = await Calendar.getDefaultCalendarAsync()
      if (def?.allowsModifications) return def.id
    } catch {
      // fall through to the list below
    }
  }
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)
  const writable = calendars.filter((c) => c.allowsModifications)
  const primary = writable.find((c) => (c as any).isPrimary)
  return (primary ?? writable[0])?.id ?? null
}

function buildEvent(title: string, expiryDate: string, notes: string) {
  const start = fromISODate(expiryDate)
  const end = fromISODate(expiryDate)
  end.setHours(23, 59, 0, 0)
  return {
    title: `Expires: ${title}`,
    notes: notes || "Added by CardPulse",
    startDate: start,
    endDate: end,
    allDay: true,
    // minutes relative to the start: remind one day before
    alarms: [{ relativeOffset: -1440 }]
  }
}

// Creates the event, or updates it when we already have its id. Returns the event id.
// The messages start with "Calendar" so the form can show them to the user.
export async function upsertExpiryEvent(
  existingId: string | null,
  title: string,
  expiryDate: string,
  notes: string
): Promise<string> {
  const allowed = await ensureCalendarPermission()
  if (!allowed) {
    throw new Error(
      "Calendar access is off. Allow it in your phone Settings, or turn off 'Add to calendar'."
    )
  }

  const details = buildEvent(title, expiryDate, notes)

  if (existingId) {
    try {
      await Calendar.updateEventAsync(existingId, details)
      return existingId
    } catch {
      // The event was deleted in the Calendar app, so create a new one below
    }
  }

  const calendarId = await findWritableCalendarId()
  if (!calendarId) throw new Error("Calendar: no writable calendar was found on this phone.")
  return Calendar.createEventAsync(calendarId, details)
}

// Removes the event (used on delete, on switch off, and when rolling back)
export async function removeExpiryEvent(eventId: string | null | undefined) {
  if (!eventId) return
  try {
    const current = await Calendar.getCalendarPermissionsAsync()
    if (!current.granted) return
    await Calendar.deleteEventAsync(eventId)
  } catch {
    // already gone, nothing to do
  }
}