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
  expiryDate: string // ISO string, e.g. "2027-03-15"
  notes?: string
  photoUri?: string
  notificationIds: string[] // saved so we can cancel them on edit/delete
  calendarEventId?: string // saved so we can remove it on edit/delete
  createdAt: string
}