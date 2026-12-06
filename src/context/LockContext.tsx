import { useAuth } from "@/context/AuthContext"
import {
  authenticate,
  isBiometricAvailable,
  readLockPreference,
  saveLockPreference
} from "@/services/biometricService"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react"
import { AppState } from "react-native"

interface LockContextValue {
  ready: boolean // the saved setting has been read
  enabled: boolean // the user turned the lock on
  locked: boolean // currently locked
  unlock: () => Promise<boolean>
  // Returns an error message to show, or null when there is nothing to show
  setLockEnabled: (value: boolean) => Promise<string | null>
}

const LockContext = createContext<LockContextValue | undefined>(undefined)

export function LockProvider({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth()
  const [ready, setReady] = useState(false)
  const [enabled, setEnabled] = useState(false)
  // Starts locked so a cold start of the app always asks first
  const [locked, setLocked] = useState(true)

  useEffect(() => {
    readLockPreference().then((value) => {
      setEnabled(value)
      setReady(true)
    })
  }, [])

  // Nobody is signed in, so there is nothing to lock. A fresh login needs no extra unlock.
  useEffect(() => {
    if (!initializing && !user) setLocked(false)
  }, [initializing, user])

  // Lock again whenever the app goes to the background
  useEffect(() => {
    if (!enabled) return
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") setLocked(true)
    })
    return () => sub.remove()
  }, [enabled])

  const unlock = useCallback(async () => {
    const result = await authenticate()
    if (result.success) setLocked(false)
    return result.success
  }, [])

  const setLockEnabled = useCallback(async (value: boolean) => {
    if (value && !(await isBiometricAvailable())) {
      return "Set up Face ID, Touch ID or a fingerprint on this phone first."
    }
    // Both turning the lock on and off need the user to prove it is them
    const result = await authenticate(
      value ? "Confirm to turn on the lock" : "Confirm to turn off the lock"
    )
    if (!result.success) {
      if (result.error === "user_cancel") return null
      return `Authentication failed${result.error ? ` (${result.error})` : ""}.`
    }
    await saveLockPreference(value)
    setEnabled(value)
    setLocked(false)
    return null
  }, [])

  const value = useMemo(
    () => ({ ready, enabled, locked, unlock, setLockEnabled }),
    [ready, enabled, locked, unlock, setLockEnabled]
  )

  return <LockContext.Provider value={value}>{children}</LockContext.Provider>
}

export function useLock() {
  const ctx = useContext(LockContext)
  if (!ctx) throw new Error("useLock must be used inside <LockProvider>")
  return ctx
}