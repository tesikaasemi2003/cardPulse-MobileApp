export type DocumentType =
  | "license"
  | "passport"
  | "nic"
  | "insurance"
  | "emission"
  | "membership"
  | "subscription"
  | "other"

export interface DocItem {
  id: string
  userId: string
  title: string
  type: DocumentType
  expiryDate: string // "YYYY-MM-DD"
  notes?: string
  // Compressed photo stored as a data URI ("data:image/jpeg;base64,...")
  photoUri?: string | null
  notificationIds: string[] // saved so we can cancel them on edit/delete
  calendarEventId?: string | null // saved so we can update/remove the event on edit/delete
  createdAt: string
}