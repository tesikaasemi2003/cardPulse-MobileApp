import { useAuth } from "@/context/AuthContext"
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

interface DocumentsContextValue {
  documents: DocItem[]
  loading: boolean
  error: string | null
  addDocument: (data: DocFormData) => Promise<void>
  updateDocument: (id: string, data: DocFormData) => Promise<void>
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

  // CREATE: schedule reminders, then save the document together with their ids
  const addDocument = useCallback(
    async (data: DocFormData) => {
      const userId = requireUid()
      const ids = await scheduleExpiryReminders(data.title, data.expiryDate)
      try {
        await service.addDocument(userId, data, ids)
      } catch (e) {
        await cancelReminders(ids) // don't leave reminders for a document that was not saved
        throw e
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid]
  )

  // UPDATE: schedule the new reminders, save, then cancel the old ones
  const updateDocument = useCallback(
    async (id: string, data: DocFormData) => {
      const userId = requireUid()
      const old = documentsRef.current.find((d) => d.id === id)
      const ids = await scheduleExpiryReminders(data.title, data.expiryDate)
      try {
        await service.updateDocument(userId, id, data, ids)
      } catch (e) {
        await cancelReminders(ids)
        throw e
      }
      await cancelReminders(old?.notificationIds)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid]
  )

  // DELETE: remove the document, then cancel its reminders
  const removeDocument = useCallback(
    async (id: string) => {
      const userId = requireUid()
      const old = documentsRef.current.find((d) => d.id === id)
      await service.deleteDocument(userId, id)
      await cancelReminders(old?.notificationIds)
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