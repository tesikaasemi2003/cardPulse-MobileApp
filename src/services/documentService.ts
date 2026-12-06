import { db } from "@/services/firebase"
import { DocItem, DocumentType } from "@/types/document"
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc
} from "firebase/firestore"

// What the form collects. The rest of DocItem is filled in by the service.
export interface DocFormData {
  title: string
  type: DocumentType
  expiryDate: string
  notes: string
  photoUri: string | null
}

// Ids of the device-side things created for a document
export interface DocExtras {
  notificationIds: string[]
  calendarEventId: string | null
}

// Each user has their own subcollection: users/{uid}/documents
const documentsRef = (uid: string) => collection(db, "users", uid, "documents")

// READ: real-time listener, soonest expiry first. Returns the unsubscribe function.
export function subscribeToDocuments(
  uid: string,
  onData: (docs: DocItem[]) => void,
  onError: (error: Error) => void
) {
  const q = query(documentsRef(uid), orderBy("expiryDate", "asc"))
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DocItem, "id">)
        }))
      )
    },
    onError
  )
}

// CREATE
export async function addDocument(uid: string, data: DocFormData, extras: DocExtras) {
  await addDoc(documentsRef(uid), {
    ...data,
    ...extras,
    userId: uid,
    createdAt: new Date().toISOString()
  })
}

// UPDATE
export async function updateDocument(
  uid: string,
  id: string,
  data: DocFormData,
  extras: DocExtras
) {
  await updateDoc(doc(db, "users", uid, "documents", id), { ...data, ...extras })
}

// DELETE
export async function deleteDocument(uid: string, id: string) {
  await deleteDoc(doc(db, "users", uid, "documents", id))
}