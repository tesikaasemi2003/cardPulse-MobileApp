import { auth } from "@/services/firebase"
import { getAuthErrorMessage } from "@/utils/authErrors"
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User
} from "firebase/auth"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react"

interface AuthContextValue {
  user: User | null
  initializing: boolean
  register: (name: string, email: string, password: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [initializing, setInitializing] = useState(true)

  // Firebase tells us whenever the signed-in user changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser)
      setInitializing(false)
    })
    return unsubscribe
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(cred.user, { displayName: name })
        // onAuthStateChanged does not fire for a profile update,
        // so we refresh the local copy ourselves
        setUser({ ...cred.user } as User)
      } catch (e) {
        throw new Error(getAuthErrorMessage(e))
      }
    },
    []
  )

  const login = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (e) {
      throw new Error(getAuthErrorMessage(e))
    }
  }, [])

  const logout = useCallback(async () => {
    await signOut(auth)
  }, [])

  // useMemo: consumers only re-render when one of these values really changes
  const value = useMemo(
    () => ({ user, initializing, register, login, logout }),
    [user, initializing, register, login, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}