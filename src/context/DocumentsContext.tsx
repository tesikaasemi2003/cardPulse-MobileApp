import { useAuth } from "@/context/AuthContext"
import { removeExpiryEvent, upsertExpiryEvent } from "@/services/calendarService"
import * as service from "@/services/documentService"
import { DocFormData } from "@/services/documentService"
import { cancelReminders, scheduleExpiryReminders } from "@/services/notificationService"
import { DocItem } from "@/types/document"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react"

export interface SaveOptions {
  addToCalendar: boolean
}

interface DocumentsContextValue {
  documents: DocItem[]
  loading: boolean
  error: string | null
  addDocument: (data: DocFormData, options: SaveOptions) => Promise<void>
  updateDocument: (id: string, data: DocFormData, options: SaveOptions) => Promise<void>
  removeDocument: (id: string) => Promise<void>
}

const DocumentsContext = createContext<DocumentsContextValue | undefined>(undefined)

export function DocumentsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const uid = user?.uid
  const [documents, setDocuments] = useState<DocItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Latest list for the callbacks below, without making them change on every update
  const documentsRef = useRef<DocItem[]>([])
  documentsRef.current = documents

  // Start listening when a user logs in, stop (and clear) when they log out
  useEffect(() => {
    if (!uid) {
      setDocuments([])
      setLoading(false)
      setError(null)
      return
    }
    setLoading(true)
    setError(null)
    const unsubscribe = service.subscribeToDocuments(
      uid,
      (docs) => {
        setDocuments(docs)
        setLoading(false)
      },
      (e) => {
        console.warn("Firestore error:", e.message)
        setError("Couldn't load your documents. Check your connection.")
        setLoading(false)
      }
    )
    return unsubscribe
  }, [uid])

  const requireUid = () => {
    if (!uid) throw new Error("Not signed in")
    return uid
  }

  // CREATE: reminders, optional calendar event, then save. Roll back if anything fails.
  const addDocument = useCallback(
    async (data: DocFormData, options: SaveOptions) => {
      const userId = requireUid()
      const ids = await scheduleExpiryReminders(data.title, data.expiryDate)
      let eventId: string | null = null
      try {
        if (options.addToCalendar) {
          eventId = await upsertExpiryEvent(null, data.title, data.expiryDate, data.notes)
        }
        await service.addDocument(userId, data, {
          notificationIds: ids,
          calendarEventId: eventId
        })
      } catch (e) {
        await cancelReminders(ids)
        await removeExpiryEvent(eventId)
        throw e
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid]
  )

  // UPDATE: new reminders and event first, save, and only then remove the old ones
  const updateDocument = useCallback(
    async (id: string, data: DocFormData, options: SaveOptions) => {
      const userId = requireUid()
      const old = documentsRef.current.find((d) => d.id === id)
      const ids = await scheduleExpiryReminders(data.title, data.expiryDate)
      let eventId: string | null = old?.calendarEventId ?? null
      let createdNewEvent = false
      try {
        if (options.addToCalendar) {
          const newId = await upsertExpiryEvent(
            eventId,
            data.title,
            data.expiryDate,
            data.notes
          )
          createdNewEvent = newId !== eventId
          eventId = newId
        } else {
          eventId = null
        }
        await service.updateDocument(userId, id, data, {
          notificationIds: ids,
          calendarEventId: eventId
        })
      } catch (e) {
        await cancelReminders(ids)
        if (createdNewEvent) await removeExpiryEvent(eventId)
        throw e
      }
      await cancelReminders(old?.notificationIds)
      if (old?.calendarEventId && old.calendarEventId !== eventId) {
        await removeExpiryEvent(old.calendarEventId)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid]
  )

  // DELETE: remove the document, then its reminders and calendar event
  const removeDocument = useCallback(
    async (id: string) => {
      const userId = requireUid()
      const old = documentsRef.current.find((d) => d.id === id)
      await service.deleteDocument(userId, id)
      await cancelReminders(old?.notificationIds)
      await removeExpiryEvent(old?.calendarEventId)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid]
  )

  const value = useMemo(
    () => ({ documents, loading, error, addDocument, updateDocument, removeDocument }),
    [documents, loading, error, addDocument, updateDocument, removeDocument]
  )

  return <DocumentsContext.Provider value={value}>{children}</DocumentsContext.Provider>
}

export function useDocuments() {
  const ctx = useContext(DocumentsContext)
  if (!ctx) throw new Error("useDocuments must be used inside <DocumentsProvider>")
  return ctx
}