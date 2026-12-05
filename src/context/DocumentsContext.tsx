import { useAuth } from "@/context/AuthContext"
import * as service from "@/services/documentService"
import { DocFormData } from "@/services/documentService"
import { DocItem } from "@/types/document"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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

  const addDocument = useCallback(
    (data: DocFormData) => service.addDocument(requireUid(), data),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid]
  )
  const updateDocument = useCallback(
    (id: string, data: DocFormData) => service.updateDocument(requireUid(), id, data),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid]
  )
  const removeDocument = useCallback(
    (id: string) => service.deleteDocument(requireUid(), id),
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